"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./workshop-board.module.css";

export function BoardDialog({
  title,
  closeLabel,
  onClose,
  children,
  roster = false,
}: {
  title: ReactNode;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  roster?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      className={`${styles.dialog} ${roster ? styles.rosterDialog : ""}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.dialogContent}>
        <div className={styles.dialogHeading}>
          <h2 id={titleId}>{title}</h2>
          <button type="button" className={styles.iconButton} aria-label={closeLabel} onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
