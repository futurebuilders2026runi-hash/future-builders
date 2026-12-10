import "server-only";

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  isRegistrationNote,
  normalizeBoardName,
  type BoardMutation,
  type BoardMutationError,
  type BoardNote,
  type BoardParticipant,
  type BoardProfile,
  type WorkshopBoard,
} from "./workshop-board-schema";
import { WORKSHOP_ID } from "./workshop-schema";

type StoredNote = Omit<BoardNote, "editable" | "phone"> & {
  editKeyHash?: string;
  phone?: string;
  /** Notes posted before the board switched to Reichman-only can still carry this field. */
  school?: string;
};
type StoredProfile = BoardProfile & { id: string; editKeyHash: string };
type BoardContent = { notes: StoredNote[]; profiles: StoredProfile[] };
type BoardState = BoardContent & { revision: number };
type RestConfig = { endpoint: string; headers: Record<string, string> };

const localDirectory = () => path.join(process.cwd(), ".data", "workshop-board");
const stateFile = () => path.join(localDirectory(), "state.json");
const emptyState: BoardState = { revision: 0, notes: [], profiles: [] };
let localWrite = Promise.resolve();

function restConfig(): RestConfig | null {
  if (process.env.WORKSHOP_BOARD_STORAGE === "local" && process.env.NODE_ENV === "development") return null;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    const headers: Record<string, string> = { apikey: key };
    if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;
    return { endpoint: `${url.replace(/\/$/, "")}/rest/v1`, headers };
  }
  if (url || key || process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error("Workshop board storage is not configured");
  }
  return null;
}

async function rest<T>(config: RestConfig, route: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${config.endpoint}/${route}`, {
    ...options,
    cache: "no-store",
    headers: { ...config.headers, ...options?.headers },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`Workshop board storage returned ${response.status}`);
  return response.json() as Promise<T>;
}

async function readLocal<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

const workshopQuery = `workshop=eq.${WORKSHOP_ID}`;

async function loadState(config: RestConfig | null) {
  if (!config) return readLocal(stateFile(), emptyState);
  const [state] = await rest<BoardState[]>(config, `workshop_board_state?${workshopQuery}&select=revision,notes,profiles`);
  if (!state) throw new Error("Workshop board state row is missing");
  return state;
}

async function saveState(config: RestConfig | null, previous: BoardState, content: BoardContent) {
  const state = { revision: previous.revision + 1, ...content };
  if (config) {
    const rows = await rest<{ revision: number }[]>(
      config,
      `workshop_board_state?${workshopQuery}&revision=eq.${previous.revision}&select=revision`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify(state),
      },
    );
    return rows.length === 1;
  }

  const write = localWrite.then(async () => {
    if ((await loadState(null)).revision !== previous.revision) return false;
    const directory = localDirectory();
    await mkdir(directory, { recursive: true, mode: 0o700 });
    const target = stateFile();
    const temporary = `${target}.tmp`;
    await writeFile(temporary, JSON.stringify(state), { mode: 0o600 });
    await rename(temporary, target);
    return true;
  });
  localWrite = write.then(() => undefined, () => undefined);
  return write;
}

const hashEditKey = (key: string) => createHash("sha256").update(key).digest("hex");

function teamAssignments(notes: StoredNote[], excludeId?: string) {
  const assignments = new Map<string, string>();
  for (const note of notes) {
    if (note.id === excludeId || !note.members.length) continue;
    if (note.participantId) assignments.set(note.participantId, note.id);
    for (const member of note.members) {
      if (member.participantId) assignments.set(member.participantId, note.id);
    }
  }
  return assignments;
}

function isVisible(note: StoredNote, assignments: Map<string, string>) {
  const team = note.participantId ? assignments.get(note.participantId) : undefined;
  return !team || team === note.id;
}

function toBoard({ notes, profiles }: BoardContent, editKeyHash = ""): WorkshopBoard {
  const assignments = teamAssignments(notes);
  const publicNotes = notes.flatMap((note): BoardNote[] => {
    const { editKeyHash: ownerHash, phone, school: _school, ...content } = note;
    const editable = !isRegistrationNote(note) && ownerHash === editKeyHash;
    if (!editable && !isVisible(note, assignments)) return [];
    return [{ ...content, editable, phone: editable ? phone : undefined }];
  });
  const noteByParticipant = new Map(
    publicNotes.filter((note) => note.participantId).map((note) => [note.participantId, note.id]),
  );
  const teamNames = new Set(notes.flatMap((note) => [
    ...(isRegistrationNote(note) ? [note.name] : []),
    ...note.members.map((member) => member.name),
  ]).map(normalizeBoardName));
  const unteamed: BoardParticipant[] = profiles
    .filter((entry) => !assignments.has(entry.id) && !teamNames.has(normalizeBoardName(entry.name)))
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      program: entry.program,
      year: entry.year,
      noteId: noteByParticipant.get(entry.id),
      editable: entry.editKeyHash === editKeyHash,
    }));
  for (const note of publicNotes) {
    if (!note.year || note.participantId || note.members.length || teamNames.has(normalizeBoardName(note.name))) continue;
    unteamed.push({
      id: note.id,
      name: note.name,
      program: note.program,
      year: note.year,
      noteId: note.id,
      fromNote: true,
    });
  }
  return { notes: publicNotes, unteamed };
}

export async function getWorkshopBoard(editKey?: string) {
  return toBoard(await loadState(restConfig()), editKey ? hashEditKey(editKey) : "");
}

export async function getWorkshopContact(id: string) {
  const { notes } = await loadState(restConfig());
  const note = notes.find((entry) => entry.id === id);
  if (!note?.phone || isRegistrationNote(note) || !isVisible(note, teamAssignments(notes))) return null;
  return { phone: note.phone, title: note.title };
}

type ChangeResult = { content: BoardContent } | { error: BoardMutationError };

function applyProfileChange(
  state: BoardContent,
  change: Extract<BoardMutation, { action: "join" | "leave" }>,
  editKeyHash: string,
): ChangeResult {
  const { notes, profiles } = state;
  const existing = profiles.find(({ id }) => id === change.id);
  if (existing && existing.editKeyHash !== editKeyHash) return { error: "forbidden" };

  if (change.action === "leave") {
    if (!existing) return { content: state };
    if (teamAssignments(notes).has(existing.id)) return { error: "member_unavailable" };
    return {
      content: {
        profiles: profiles.filter(({ id }) => id !== existing.id),
        notes: notes.map((note) => note.participantId === existing.id ? { ...note, participantId: undefined } : note),
      },
    };
  }

  const name = normalizeBoardName(change.profile.name);
  const samePerson = profiles.find((person) =>
    person.editKeyHash === editKeyHash && normalizeBoardName(person.name) === name,
  );
  const id = existing?.id ?? samePerson?.id ?? change.id;
  const profile = { ...change.profile, id, editKeyHash };
  return {
    content: {
      profiles: [...profiles.filter((entry) => entry.id !== id), profile],
      notes: notes.map((note) =>
        !note.participantId && note.editKeyHash === editKeyHash && normalizeBoardName(note.name) === name
          ? { ...note, participantId: id }
          : note,
      ),
    },
  };
}

function applyChange(
  state: BoardContent,
  change: BoardMutation,
  editKeyHash: string,
): ChangeResult {
  if (change.action === "join" || change.action === "leave") return applyProfileChange(state, change, editKeyHash);
  const { notes, profiles } = state;
  const existing = notes.find(({ id }) => id === change.id);
  if (existing && isRegistrationNote(existing)) return { error: "forbidden" };
  if (change.action === "create") {
    if (existing) return existing.editKeyHash === editKeyHash ? { content: state } : { error: "forbidden" };
  } else {
    if (!existing || existing.editKeyHash !== editKeyHash) return { error: "forbidden" };
    if (existing.version !== change.version) return { error: "changed" };
    if (change.action === "delete") return { content: { notes: notes.filter((note) => note.id !== change.id), profiles } };
  }

  const data = change.note;
  if (notes.some((note) => note.id !== change.id && note.phone === data.phone)) {
    return { error: "phone_in_use" };
  }

  const author = profiles.find((person) =>
    person.editKeyHash === editKeyHash && normalizeBoardName(person.name) === normalizeBoardName(data.name),
  );
  const participantId = existing?.participantId ?? author?.id;
  const assignments = teamAssignments(notes, change.id);
  if (participantId && assignments.has(participantId) && data.members.length) {
    return { error: "member_unavailable" };
  }

  const assignedNames = new Set(notes
    .filter((note) => note.id !== change.id && !note.poolIdea && note.members.length)
    .flatMap((note) => [note.name, ...note.members.map((member) => member.name)])
    .map(normalizeBoardName));
  const names = new Set([normalizeBoardName(data.name)]);
  const members = [];
  for (const member of data.members) {
    const name = normalizeBoardName(member.name);
    const matches = profiles.filter((person) => normalizeBoardName(person.name) === name);
    const rosterMember = member.participantId
      ? profiles.find(({ id }) => id === member.participantId)
      : matches.length === 1 ? matches[0] : undefined;
    if (rosterMember ? assignments.has(rosterMember.id) : member.participantId || assignedNames.has(name)) {
      return { error: "member_unavailable" };
    }
    const canonicalName = rosterMember ? normalizeBoardName(rosterMember.name) : name;
    if (names.has(canonicalName)) return { error: "duplicate_member" };
    names.add(canonicalName);
    members.push(rosterMember ? { name: rosterMember.name, participantId: rosterMember.id } : member);
  }

  const next: StoredNote = {
    ...data,
    id: change.id,
    version: (existing?.version ?? 0) + 1,
    participantId,
    editKeyHash,
    members,
  };
  return { content: {
    notes: existing ? notes.map((note) => note.id === next.id ? next : note) : [next, ...notes],
    profiles,
  } };
}

export async function changeWorkshopBoard(change: BoardMutation, editKey: string) {
  const config = restConfig();
  const editKeyHash = hashEditKey(editKey);
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const state = await loadState(config);
    const result = applyChange(state, change, editKeyHash);
    if ("error" in result) return result;
    if (result.content === state || await saveState(config, state, result.content)) {
      return { board: toBoard(result.content, editKeyHash) };
    }
  }
  return { error: "changed" } as const;
}
