"use client";

import { useState, type FormEvent } from "react";
import type { WorkshopBoardCopy } from "@/content/workshop-board";
import {
  TEAM_SIZE, boardLimits, boardStages, boardYears, normalizeBoardName, normalizeBoardPhone,
  type BoardMember, type BoardMutationError, type BoardNote, type BoardNoteFields, type BoardParticipant,
} from "@/lib/workshop-board-schema";
import styles from "./workshop-board.module.css";

type Props = {
  copy: WorkshopBoardCopy;
  note?: BoardNote;
  profile?: BoardParticipant;
  unteamed: BoardParticipant[];
  busy: boolean;
  onSave: (fields: BoardNoteFields) => Promise<BoardMutationError | undefined>;
  onCancel: () => void;
};

export function BoardNoteForm({ copy, note, profile, unteamed, busy, onSave, onCancel }: Props) {
  const [members, setMembers] = useState<BoardMember[]>(note?.members ?? []);
  const [memberName, setMemberName] = useState("");
  const [name, setName] = useState(note?.name ?? profile?.name ?? "");
  const [error, setError] = useState<BoardMutationError>();

  const nameExists = (candidate: string) =>
    [name, ...members.map((member) => member.name)].some((value) =>
      normalizeBoardName(value) === normalizeBoardName(candidate),
    );

  const options = unteamed.filter((person) => !nameExists(person.name));
  const hasSpot = members.length < TEAM_SIZE - 1;

  function addMember(member: BoardMember) {
    if (!hasSpot || !member.name.trim()) return;
    if (nameExists(member.name)) {
      setError("duplicate_member");
      return;
    }
    setMembers([...members, { ...member, name: member.name.trim() }]);
    setMemberName("");
    setError(undefined);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const field = (key: string) => String(form.get(key) ?? "").trim();
    const phone = normalizeBoardPhone(field("phone"));
    if (!phone || !field("name") || !field("school") || !field("title") || !field("description")) {
      setError("invalid");
      return;
    }

    let team = members;
    if (hasSpot && memberName.trim()) {
      if (nameExists(memberName)) {
        setError("duplicate_member");
        return;
      }
      team = [...members, { name: memberName.trim() }];
    }
    setError(undefined);
    const failure = await onSave({
      name: field("name"),
      phone,
      school: field("school"),
      program: field("program"),
      year: field("year") as BoardNoteFields["year"],
      title: field("title"),
      description: field("description"),
      stage: field("stage") as BoardNoteFields["stage"],
      openToTeam: form.has("openToTeam"),
      members: team,
    });
    if (failure) setError(failure);
  }

  return (
    <form onSubmit={submit} className={styles.form}>
      <fieldset disabled={busy} className={styles.formFields}>
        <label>
          {copy.title}
          <input name="title" required maxLength={boardLimits.title} defaultValue={note?.title} placeholder={copy.titlePlaceholder} dir="auto" autoFocus />
        </label>
        <label>
          {copy.description}
          <textarea name="description" required rows={4} maxLength={boardLimits.description} defaultValue={note?.description} placeholder={copy.descriptionPlaceholder} dir="auto" />
        </label>
        <fieldset className={styles.stageFieldset}>
          <legend>{copy.stageLabel}</legend>
          <div className={styles.stageOptions}>
            {boardStages.map((stage) => (
              <label key={stage}>
                <input type="radio" name="stage" value={stage} defaultChecked={(note?.stage ?? "idea") === stage} />
                {copy.stage[stage]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.formGrid}>
          <label>
            {copy.name}
            <input name="name" autoComplete="name" required maxLength={boardLimits.name} value={name} onChange={(event) => setName(event.target.value)} dir="auto" />
          </label>
          <label>
            {copy.phone}
            <input name="phone" type="tel" autoComplete="tel" required maxLength={boardLimits.phone} defaultValue={note?.phone ? `+${note.phone}` : ""} placeholder={copy.phonePlaceholder} dir="ltr" />
          </label>
          <label>
            {copy.school}
            <input name="school" required maxLength={boardLimits.school} defaultValue={note?.school ?? profile?.school} placeholder={copy.schoolPlaceholder} dir="auto" />
          </label>
          <label>
            {copy.year}
            <select name="year" required defaultValue={note?.year ?? profile?.year ?? ""}>
              <option value="" disabled>{copy.chooseYear}</option>
              {boardYears.map((year) => <option key={year} value={year}>{copy.years[year]}</option>)}
            </select>
          </label>
        </div>
        <label>
          {copy.program}
          <input name="program" maxLength={boardLimits.program} defaultValue={note?.program ?? profile?.program} dir="auto" />
        </label>

        <fieldset className={styles.teamFieldset}>
          <legend>{copy.teamLabel}</legend>
          <p>{copy.teamOfThree} {copy.teamHint}</p>
          {members.length > 0 && (
            <ul className={styles.memberChips} aria-label={copy.selected}>
              {members.map((member, index) => (
                <li key={member.participantId ?? member.name}>
                  <bdi>{member.name}</bdi>
                  <button type="button" aria-label={copy.removeMember(member.name)} onClick={() => setMembers(members.filter((_, i) => i !== index))}>×</button>
                </li>
              ))}
            </ul>
          )}
          {hasSpot && (
            <div className={styles.teamFields}>
              {options.length > 0 && (
                <select aria-label={copy.selectPerson} value="" onChange={(event) => {
                  const person = options.find(({ id }) => id === event.target.value);
                  if (person) addMember({ name: person.name, participantId: person.fromNote ? undefined : person.id });
                }}>
                  <option value="">{copy.selectPerson}</option>
                  {options.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                </select>
              )}
              <div className={styles.typeMember}>
                <input
                  aria-label={copy.memberName}
                  placeholder={copy.typePerson}
                  maxLength={boardLimits.name}
                  value={memberName}
                  onChange={(event) => setMemberName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addMember({ name: memberName });
                    }
                  }}
                  dir="auto"
                />
                <button type="button" className="btn btn-ghost" disabled={!memberName.trim()} onClick={() => addMember({ name: memberName })}>{copy.addMember}</button>
              </div>
            </div>
          )}
        </fieldset>

        {hasSpot && (
          <label className={styles.checkbox}>
            <input type="checkbox" name="openToTeam" defaultChecked={note?.openToTeam ?? true} />
            <span>{copy.openLabel}</span>
          </label>
        )}
        <p className={styles.formHint}>{copy.contactConsent} {copy.editHint}</p>
      </fieldset>

      {error && <p className={styles.formError} role="alert">{copy.errors[error]}</p>}
      <div className={styles.dialogActions}>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? copy.saving : note ? copy.save : copy.publish}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>{copy.cancel}</button>
      </div>
    </form>
  );
}
