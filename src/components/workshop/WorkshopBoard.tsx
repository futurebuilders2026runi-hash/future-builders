"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { dirFor, type Locale } from "@/content/config";
import { workshopBoardCopy, workshopBoardTitle, type poolNoteCopy, type WorkshopBoardCopy } from "@/content/workshop-board";
import {
  TEAM_SIZE, editKeyPattern, isRegistrationNote, normalizeBoardName,
  type BoardMutation, type BoardMutationError, type BoardNote, type BoardNoteFields,
  type BoardParticipant, type WorkshopBoard as BoardData,
  type BoardProfile,
} from "@/lib/workshop-board-schema";
import { BoardDialog } from "./BoardDialog";
import { BoardNoteForm } from "./BoardNoteForm";
import { BoardProfileForm } from "./BoardProfileForm";
import { useBoardZoom } from "./use-board-zoom";
import styles from "./workshop-board.module.css";

const api = "/api/workshop/board";
const storageKey = "future-builders:workshop-board-edit";
const filterKeys = ["all", "open", "idea", "prototype", "full"] as const;
type Filter = (typeof filterKeys)[number];

function browserEditKey() {
  const generated = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  try {
    const previous = localStorage.getItem(storageKey) ?? "";
    if (editKeyPattern.test(previous)) return previous;
    localStorage.setItem(storageKey, generated);
  } catch {
    // The board still works in this tab when browser storage is disabled.
  }
  return generated;
}

const isFull = (note: BoardNote) => note.members.length + 1 >= TEAM_SIZE;
const isOpen = (note: BoardNote) => note.openToTeam && !isFull(note);

type RosterPerson = { name: string; detail: string; noteId?: string };

function peopleLookingForTeam(openNotes: BoardNote[], unteamed: BoardParticipant[], copy: WorkshopBoardCopy) {
  const roster = new Map<string, RosterPerson>();
  for (const note of openNotes) {
    for (const { name } of [note, ...note.members]) {
      const key = normalizeBoardName(name);
      if (!roster.has(key)) roster.set(key, { name, noteId: note.id, detail: note.title });
    }
  }
  for (const person of unteamed) {
    const key = normalizeBoardName(person.name);
    if (!roster.has(key)) {
      roster.set(key, {
        name: person.name,
        noteId: person.noteId,
        detail: [person.program, copy.years[person.year]].filter(Boolean).join(" · "),
      });
    }
  }
  return [...roster.values()];
}

function matchesFilter(note: BoardNote, filter: Filter) {
  if (filter === "all") return true;
  if (filter === "open") return isOpen(note);
  if (filter === "full") return isFull(note);
  return note.stage === filter;
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("");
}

function TeamStatus({ note, copy }: { note: BoardNote; copy: WorkshopBoardCopy }) {
  const kind = isFull(note) ? "full" : isOpen(note) ? "open" : note.members.length ? "closed" : "solo";
  return <span className={styles.teamStatus} data-kind={kind}>{copy.teamwork[kind]}</span>;
}

function NoteStage({ note, copy }: { note: BoardNote; copy: WorkshopBoardCopy }) {
  const label = note.poolIdea ? copy.fromPool : note.fromRegistration ? copy.fromRegistration : copy.stage[note.stage];
  return <span className={styles.noteStage} data-stage={note.stage}>{label}</span>;
}

function TeamCount({ size }: { size: number }) {
  return <span className={styles.noteCapacity} dir="ltr">{size}/{Math.max(size, TEAM_SIZE)}</span>;
}

function NoteCard({ note, copy, onOpen }: { note: BoardNote; copy: WorkshopBoardCopy; onOpen: () => void }) {
  return (
    <button type="button" className={styles.note} data-stage={note.stage} onClick={onOpen}>
      <span className={styles.noteEdge} aria-hidden />
      <NoteStage note={note} copy={copy} />
      <strong className={styles.noteTitle} dir="auto">{note.title}</strong>
      <span className={styles.noteDescription} dir="auto">{note.description}</span>
      {isRegistrationNote(note) ? (
        <span className={styles.registrationMembers}>
          <bdi>{[note.name, ...note.members.map(({ name }) => name)].join(", ")}</bdi>
        </span>
      ) : (
        <span className={styles.noteAuthor}>
          <span className={styles.avatar} aria-hidden>{initials(note.name)}</span>
          <span className={styles.authorText}>
            <bdi>{note.name}</bdi>
            <small><bdi>{[note.program, note.year && copy.years[note.year]].filter(Boolean).join(" · ")}</bdi></small>
          </span>
        </span>
      )}
      <span className={styles.noteFooter}>
        <TeamStatus note={note} copy={copy} />
        <TeamCount size={note.members.length + 1} />
      </span>
    </button>
  );
}

function PeopleList({
  people, locale, copy, onOpen, onJoin, canEditProfile,
}: {
  people: RosterPerson[];
  locale: Locale;
  copy: WorkshopBoardCopy;
  onOpen: (id: string) => void;
  onJoin: () => void;
  canEditProfile: boolean;
}) {
  const [query, setQuery] = useState("");
  const list = people
    .filter((person) => person.name.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)))
    .sort((a, b) => a.name.localeCompare(b.name, locale));

  return (
    <>
      <p className={styles.rosterHint}>{copy.rosterHint}</p>
      <button type="button" className={`btn btn-ghost ${styles.rosterJoin}`} onClick={onJoin}>
        {canEditProfile ? copy.editProfile : copy.joinRoster}
      </button>
      <input className={styles.search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={copy.searchPeople} placeholder={copy.searchPeople} />
      {list.length === 0 ? (
        <p className={styles.rosterEmpty}>{query.trim() ? copy.noPeopleMatches : copy.noPeople}</p>
      ) : (
        <ul className={styles.peopleList}>
          {list.map((person) => {
            const content = (
              <>
                <span className={styles.avatar} aria-hidden>{initials(person.name)}</span>
                <span className={styles.personInfo}>
                  <strong><bdi>{person.name}</bdi></strong>
                  {person.detail && <small><bdi>{person.detail}</bdi></small>}
                </span>
              </>
            );
            const noteId = person.noteId;
            return (
              <li key={person.name}>
                {noteId ? (
                  <button type="button" className={styles.personRow} onClick={() => onOpen(noteId)}>
                    {content}<span className={styles.personLink}>{copy.hasNote}</span>
                  </button>
                ) : <div className={styles.personRow}>{content}<span className={styles.personLink}>{copy.noNote}</span></div>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function NoteDetails({ note, copy, locale }: { note: BoardNote; copy: WorkshopBoardCopy; locale: Locale }) {
  const people = [note.name, ...note.members.map((member) => member.name)];
  const fromRegistration = isRegistrationNote(note);
  const whatsappUrl = `${api}/${note.id}/contact?lang=${locale}`;

  return (
    <>
      <div className={styles.detailBadges}>
        <NoteStage note={note} copy={copy} />
        <TeamStatus note={note} copy={copy} />
      </div>
      {!fromRegistration && (
        <div className={styles.detailAuthor}>
          <span className={styles.avatar} aria-hidden>{initials(note.name)}</span>
          <div>
            <strong><bdi>{note.name}</bdi></strong>
            <p><bdi>{[note.program, note.year && copy.years[note.year]].filter(Boolean).join(" · ")}</bdi></p>
          </div>
        </div>
      )}
      <p className={styles.detailDescription} dir="auto">{note.description}</p>
      <div className={styles.detailTeam}>
        <div>
          <h3>{copy.team}</h3>
          <TeamCount size={people.length} />
        </div>
        <ul>
          {people.map((name) => <li key={name}><span className={styles.avatar} aria-hidden>{initials(name)}</span><bdi>{name}</bdi></li>)}
          {isOpen(note) && Array.from({ length: TEAM_SIZE - people.length }, (_, index) => (
            <li className={styles.openSlot} key={`slot-${index}`}><span aria-hidden>+</span>{copy.waiting}</li>
          ))}
        </ul>
      </div>
      {!fromRegistration && (
        <a className={styles.whatsapp} href={whatsappUrl} target="_blank" rel="noopener noreferrer">
          {copy.contact}<span aria-hidden>↗</span>
        </a>
      )}
    </>
  );
}

export function WorkshopBoard({ locale, poolIdeas }: {
  locale: Locale;
  poolIdeas: ReturnType<typeof poolNoteCopy>;
}) {
  const copy = workshopBoardCopy[locale];
  const direction = dirFor(locale);
  const [board, setBoard] = useState<BoardData>();
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [rosterOpen, setRosterOpen] = useState(false);
  const [selection, setSelection] = useState<string>();
  const [editor, setEditor] = useState<{ id: string; note?: BoardNote }>();
  const [profileEditor, setProfileEditor] = useState<{ id: string; person?: BoardParticipant }>();
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [detailError, setDetailError] = useState<BoardMutationError>();
  const editKey = useRef("");
  const reading = useRef(0);
  const writing = useRef(false);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  const refresh = useCallback(async () => {
    if (writing.current) return;
    const version = ++reading.current;
    try {
      const response = await fetch(api, {
        cache: "no-store",
        headers: { "X-Board-Edit-Key": editKey.current },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error();
      const current: BoardData = await response.json();
      if (version !== reading.current) return;
      setBoard(current);
      setLoadError(false);
    } catch {
      if (version === reading.current) setLoadError(true);
    }
  }, []);

  useEffect(() => {
    editKey.current ||= browserEditKey();
    void refresh();
    const refreshVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    const interval = window.setInterval(refreshVisible, 25000);
    window.addEventListener("focus", refreshVisible);
    return () => {
      ++reading.current;
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshVisible);
    };
  }, [refresh]);

  const notes = (board?.notes ?? []).map((note) => {
    const idea = note.poolIdea ? poolIdeas[note.poolIdea] : undefined;
    return idea ? { ...note, ...idea } : note;
  });
  const unteamed = board?.unteamed ?? [];
  const myProfile = unteamed.find((person) => person.editable);
  const openNotes = notes.filter(isOpen);
  const roster = peopleLookingForTeam(openNotes, unteamed, copy);
  const visibleNotes = notes.filter((note) => matchesFilter(note, filter));
  const selected = notes.find((note) => note.id === selection);
  const hasNotes = visibleNotes.length > 0;
  const { canvas, surface, notes: noteGrid, zoom, canZoomOut, canZoomIn, zoomOut, zoomIn, resetZoom } =
    useBoardZoom(hasNotes, direction);

  useLayoutEffect(() => {
    canvas.current?.scrollTo({ left: 0, top: 0, behavior: "instant" });
  }, [canvas, filter]);

  function openNote(id: string) {
    setRosterOpen(false);
    setDetailError(undefined);
    setConfirmRemoval(false);
    setSelection(id);
  }

  function startNote(note?: BoardNote) {
    setSelection(undefined);
    setEditor(note ? { id: note.id, note } : { id: crypto.randomUUID() });
    setNotice("");
  }

  function startProfile() {
    setRosterOpen(false);
    setProfileEditor(myProfile ? { id: myProfile.id, person: myProfile } : { id: crypto.randomUUID() });
    setNotice("");
  }

  async function mutate(change: BoardMutation): Promise<BoardMutationError | undefined> {
    if (writing.current) return "changed";
    writing.current = true;
    ++reading.current;
    setBusy(true);
    let refreshAfterward = false;
    try {
      const response = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Board-Edit-Key": editKey.current },
        body: JSON.stringify(change),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) {
        const failure: { error: BoardMutationError } = await response.json();
        refreshAfterward = response.status === 409;
        return failure.error;
      }
      setBoard(await response.json());
      setLoadError(false);
    } catch {
      return "unavailable";
    } finally {
      writing.current = false;
      setBusy(false);
      if (refreshAfterward) void refresh();
    }
  }

  async function saveNote(fields: BoardNoteFields) {
    if (!editor) return "invalid";
    const { note, id } = editor;
    const error = await mutate(note
      ? { action: "update", id, version: note.version, note: fields }
      : { action: "create", id, note: fields });
    if (error) return error;
    setFilter("all");
    setEditor(undefined);
    openNote(id);
    setNotice(note ? copy.saved : copy.published);
  }

  async function removeNote(note: BoardNote) {
    const error = await mutate({ action: "delete", id: note.id, version: note.version });
    if (error) {
      setDetailError(error);
      return;
    }
    setSelection(undefined);
    setConfirmRemoval(false);
    setNotice(copy.deleted);
  }

  async function saveProfile(profile?: BoardProfile) {
    if (!profileEditor) return "invalid";
    const { id } = profileEditor;
    const error = await mutate(profile ? { action: "join", id, profile } : { action: "leave", id });
    if (error) return error;
    setProfileEditor(undefined);
    setNotice(profile ? copy.profileListed : copy.profileRemoved);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    const area = event.currentTarget;
    drag.current = { x: event.clientX, y: event.clientY, left: area.scrollLeft, top: area.scrollTop };
    area.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const { x, y, left, top } = drag.current;
    event.currentTarget.scrollTo(left + x - event.clientX, top + y - event.clientY);
  }

  const rosterNumber = board ? roster.length : "–";
  const summaries = [
    { value: notes.length, label: copy.ideaCount },
    { value: openNotes.length, label: copy.openCount },
    { value: notes.filter(isFull).length, label: copy.fullCount },
  ];

  return (
    <div className={styles.page} dir={direction}>
      <div className={styles.shell}>
        <section className={styles.hero} aria-labelledby="workshop-board-title">
          <div aria-hidden className={styles.heroArtwork}><div /><div /><div /></div>
          <div className={styles.heroText}>
            <h1 id="workshop-board-title" dir="ltr">{workshopBoardTitle}</h1>
            <p>{copy.subtitle}</p>
          </div>
          <dl className={styles.stats}>
            {summaries.map(({ value, label }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{board ? value : "–"}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className={styles.workspace}>
          <section className={styles.board} dir={direction} aria-labelledby="workshop-ideas">
            <div className={styles.boardHeader}>
              <div>
                <h2 id="workshop-ideas">{copy.board}</h2>
                <p>{copy.boardHint}</p>
              </div>
              <div className={styles.boardActions}>
                <button type="button" className={styles.iconButton} aria-label={copy.refresh} title={copy.refresh} onClick={() => void refresh()}>↻</button>
                <button type="button" className={`btn btn-primary ${styles.desktopAdd}`} onClick={() => startNote()} disabled={!board}><span aria-hidden>+</span>{copy.add}</button>
              </div>
            </div>
            <div className={styles.boardToolbar}>
              <div className={styles.filters} role="group" aria-label={copy.filters}>
                {filterKeys.map((key) => (
                  <button type="button" aria-pressed={filter === key} key={key} onClick={() => setFilter(key)}>{copy.filter[key]}</button>
                ))}
              </div>
              <div className={styles.zoomControls} role="group" aria-label={copy.zoomControls} dir="ltr">
                <button type="button" onClick={zoomOut} disabled={!canZoomOut} aria-label={copy.zoomOut} title={copy.zoomOut}>−</button>
                <button
                  type="button"
                  className={styles.zoomLevel}
                  onClick={resetZoom}
                  disabled={!hasNotes}
                  aria-label={`${copy.resetZoom} (${zoom}%)`}
                  title={copy.resetZoom}
                >
                  {zoom}%
                </button>
                <button type="button" onClick={zoomIn} disabled={!canZoomIn} aria-label={copy.zoomIn} title={copy.zoomIn}>+</button>
              </div>
            </div>

            <div
              className={styles.canvas}
              tabIndex={0}
              role="region"
              aria-label={copy.board}
              data-zoomable={hasNotes}
              ref={canvas}
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={() => { drag.current = null; }}
              onLostPointerCapture={() => { drag.current = null; }}
            >
              {hasNotes ? (
                <div className={styles.zoomSurface} ref={surface}>
                  <div className={styles.notes} ref={noteGrid}>
                    {visibleNotes.map((note) => <NoteCard key={note.id} note={note} copy={copy} onOpen={() => openNote(note.id)} />)}
                  </div>
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <div className={styles.paperStack} aria-hidden><i /><i /><i /></div>
                  <p role="status">{!board ? (loadError ? copy.unavailable : copy.loading) : filter === "all" ? copy.noBoard : copy.noMatches}</p>
                  {!board && loadError && <button type="button" className="btn btn-ghost" onClick={() => void refresh()}>{copy.retry}</button>}
                  {board && filter === "all" && <span>{copy.firstNote}</span>}
                  {board && filter !== "all" && <button type="button" className="btn btn-ghost" onClick={() => setFilter("all")}>{copy.showAll}</button>}
                </div>
              )}
            </div>
          </section>

          <aside className={styles.roster} dir={direction} aria-labelledby="workshop-roster">
            <div className={styles.rosterTitle}><h2 id="workshop-roster">{copy.roster}</h2><span>{rosterNumber}</span></div>
            {board ? <PeopleList people={roster} locale={locale} copy={copy} onOpen={openNote} onJoin={startProfile} canEditProfile={!!myProfile} /> : <p className={styles.rosterHint}>{loadError ? copy.unavailable : copy.loading}</p>}
          </aside>
        </div>

        <div className={styles.mobileBar}>
          <button type="button" onClick={() => setRosterOpen(true)}>{copy.roster}<span>{rosterNumber}</span></button>
          <select aria-label={copy.filters} value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
            {filterKeys.map((key) => <option key={key} value={key}>{copy.filter[key]}</option>)}
          </select>
          <button type="button" className={`btn btn-primary ${styles.mobileAdd}`} onClick={() => startNote()} aria-label={copy.add} disabled={!board}>+</button>
        </div>
        <p className="sr-only" role="status">{notice}</p>
      </div>

      {rosterOpen && (
        <BoardDialog key="roster" title={copy.roster} closeLabel={copy.close} onClose={() => setRosterOpen(false)} roster>
          {board ? <PeopleList people={roster} locale={locale} copy={copy} onOpen={openNote} onJoin={startProfile} canEditProfile={!!myProfile} /> : <p>{loadError ? copy.unavailable : copy.loading}</p>}
        </BoardDialog>
      )}

      {selected && (
        <BoardDialog key={selected.id} title={<bdi>{selected.title}</bdi>} closeLabel={copy.close} onClose={() => { if (!busy) setSelection(undefined); }}>
          <NoteDetails note={selected} copy={copy} locale={locale} />
          {selected.editable && (
            <div className={styles.ownActions}>
              {detailError && <p className={styles.formError} role="alert">{copy.errors[detailError]}</p>}
              {confirmRemoval ? (
                <>
                  <p>{copy.confirmDelete}</p>
                  <div className={styles.dialogActions}>
                    <button type="button" className={styles.danger} disabled={busy} onClick={() => void removeNote(selected)}>{busy ? copy.saving : copy.delete}</button>
                    <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setConfirmRemoval(false)}>{copy.cancel}</button>
                  </div>
                </>
              ) : (
                <div className={styles.dialogActions}>
                  <button type="button" className="btn btn-ghost" onClick={() => startNote(selected)}>{copy.editTeam}</button>
                  <button type="button" className={styles.textButton} onClick={() => setConfirmRemoval(true)}>{copy.delete}</button>
                </div>
              )}
            </div>
          )}
        </BoardDialog>
      )}

      {editor && (
        <BoardDialog key="editor" title={editor.note ? copy.edit : copy.add} closeLabel={copy.close} onClose={() => { if (!busy) setEditor(undefined); }}>
          <BoardNoteForm copy={copy} note={editor.note} profile={myProfile} unteamed={unteamed} busy={busy} onSave={saveNote} onCancel={() => setEditor(undefined)} />
        </BoardDialog>
      )}

      {profileEditor && (
        <BoardDialog key="profile" title={profileEditor.person ? copy.editProfile : copy.joinRoster} closeLabel={copy.close} onClose={() => { if (!busy) setProfileEditor(undefined); }}>
          <BoardProfileForm copy={copy} person={profileEditor.person} busy={busy} onSave={saveProfile} onRemove={saveProfile} onCancel={() => setProfileEditor(undefined)} />
        </BoardDialog>
      )}
    </div>
  );
}
