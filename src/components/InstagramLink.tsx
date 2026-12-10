import { contact } from "@/content/config";
import styles from "./instagram-link.module.css";

export function InstagramLink({ label, iconOnly = false }: { label: string; iconOnly?: boolean }) {
  return (
    <a
      href={contact.instagram}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={iconOnly ? label : undefined}
      className={`${styles.link} ${iconOnly ? styles.iconOnly : ""}`}
    >
      <span className={styles.icon} aria-hidden="true" />
      {!iconOnly && label}
    </a>
  );
}
