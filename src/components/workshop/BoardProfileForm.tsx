"use client";

import { useState, type FormEvent } from "react";
import type { WorkshopBoardCopy } from "@/content/workshop-board";
import {
  boardLimits, boardYears,
  type BoardMutationError, type BoardParticipant, type BoardProfile,
} from "@/lib/workshop-board-schema";
import styles from "./workshop-board.module.css";

export function BoardProfileForm({
  copy, person, busy, onSave, onRemove, onCancel,
}: {
  copy: WorkshopBoardCopy;
  person?: BoardParticipant;
  busy: boolean;
  onSave: (profile: BoardProfile) => Promise<BoardMutationError | undefined>;
  onRemove: () => Promise<BoardMutationError | undefined>;
  onCancel: () => void;
}) {
  const [error, setError] = useState<BoardMutationError>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(await onSave({
      name: String(data.get("name") ?? ""),
      school: String(data.get("school") ?? ""),
      program: String(data.get("program") ?? ""),
      year: String(data.get("year") ?? "") as BoardProfile["year"],
    }));
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <p className={styles.formHint}>{copy.profileHint} {copy.editHint}</p>
      <fieldset className={styles.formFields} disabled={busy}>
        <label>
          {copy.name}
          <input name="name" required autoFocus autoComplete="name" maxLength={boardLimits.name} defaultValue={person?.name} dir="auto" />
        </label>
        <label>
          {copy.school}
          <input name="school" required maxLength={boardLimits.school} defaultValue={person?.school} placeholder={copy.schoolPlaceholder} dir="auto" />
        </label>
        <label>
          {copy.year}
          <select name="year" required defaultValue={person?.year ?? ""}>
            <option value="" disabled>{copy.chooseYear}</option>
            {boardYears.map((year) => <option key={year} value={year}>{copy.years[year]}</option>)}
          </select>
        </label>
        <label>
          {copy.program}
          <input name="program" maxLength={boardLimits.program} defaultValue={person?.program} dir="auto" />
        </label>
      </fieldset>
      {error && <p role="alert" className={styles.formError}>{copy.errors[error]}</p>}
      <div className={styles.dialogActions}>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? copy.saving : person ? copy.save : copy.joinRoster}</button>
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>{copy.cancel}</button>
        {person && <button type="button" className={styles.textButton} disabled={busy} onClick={async () => setError(await onRemove())}>{copy.leaveRoster}</button>}
      </div>
    </form>
  );
}
