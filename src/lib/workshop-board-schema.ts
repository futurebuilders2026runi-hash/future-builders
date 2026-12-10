import { z } from "zod";
import type { PoolIdeaId } from "./workshop-schema";

export const TEAM_SIZE = 3;
export const boardStages = ["idea", "prototype"] as const;
export const boardYears = ["1", "2", "3"] as const;
export const editKeyPattern = /^[a-f0-9]{64}$/;
export const boardLimits = {
  name: 100,
  program: 100,
  phone: 30,
  title: 90,
  description: 1600,
} as const;

export function normalizeBoardPhone(value: string) {
  if (!/^\+?[\d\s().-]+$/.test(value)) return null;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `972${digits.slice(1)}`;
  if (digits.startsWith("9720")) digits = `972${digits.slice(4)}`;
  return /^[1-9]\d{8,14}$/.test(digits) ? digits : null;
}

export function normalizeBoardName(name: string) {
  return name.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

const required = (max: number) => z.string().trim().min(1).max(max);
const memberSchema = z.object({
  name: required(boardLimits.name),
  participantId: z.uuid().optional(),
});

const profileInputSchema = z.object({
  name: required(boardLimits.name),
  program: required(boardLimits.program),
  year: z.enum(boardYears),
});

const noteInputSchema = profileInputSchema.extend({
  phone: required(boardLimits.phone).transform(normalizeBoardPhone).pipe(z.string()),
  title: required(boardLimits.title),
  description: required(boardLimits.description),
  stage: z.enum(boardStages),
  openToTeam: z.boolean(),
  members: z.array(memberSchema).max(TEAM_SIZE - 1),
});

export const boardMutationSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("create"), id: z.uuid(), note: noteInputSchema }),
  z.object({
    action: z.literal("update"),
    id: z.uuid(),
    version: z.number().int().min(1),
    note: noteInputSchema,
  }),
  z.object({ action: z.literal("delete"), id: z.uuid(), version: z.number().int().min(1) }),
  z.object({ action: z.literal("join"), id: z.uuid(), profile: profileInputSchema }),
  z.object({ action: z.literal("leave"), id: z.uuid() }),
]);

export type BoardStage = (typeof boardStages)[number];
export type BoardYear = (typeof boardYears)[number];
export type BoardMember = z.infer<typeof memberSchema>;
export type BoardProfile = z.infer<typeof profileInputSchema>;
export type BoardNoteFields = z.output<typeof noteInputSchema>;
export type BoardMutation = z.output<typeof boardMutationSchema>;

export type BoardNote = Omit<BoardNoteFields, "phone" | "year"> & {
  id: string;
  version: number;
  phone?: string;
  year?: BoardYear;
  participantId?: string;
  editable: boolean;
  poolIdea?: PoolIdeaId;
  fromRegistration?: true;
};

export function isRegistrationNote(note: Pick<BoardNote, "poolIdea" | "fromRegistration">) {
  return Boolean(note.poolIdea || note.fromRegistration);
}

export type BoardParticipant = {
  id: string;
  name: string;
  program: string;
  year: BoardYear;
  noteId?: string;
  fromNote?: boolean;
  editable?: boolean;
};

export type WorkshopBoard = {
  notes: BoardNote[];
  unteamed: BoardParticipant[];
};

export type BoardMutationError =
  | "invalid"
  | "forbidden"
  | "changed"
  | "phone_in_use"
  | "member_unavailable"
  | "duplicate_member"
  | "unavailable";
