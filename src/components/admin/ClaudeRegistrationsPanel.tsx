import { getDict } from "@/content";
import { claudeCopy } from "@/content/claude-workshop";
import type { Locale } from "@/content/config";
import type { ClaudeRegistrationRecord } from "@/lib/claude-registration-schema";

export function ClaudeRegistrationsPanel({ locale, registrations }: {
  locale: Locale;
  registrations: ClaudeRegistrationRecord[] | null;
}) {
  const dict = getDict(locale);
  const fields = dict.workshop.fields;
  const t = claudeCopy[locale];
  const formatter = new Intl.DateTimeFormat(locale === "he" ? "he-IL" : "en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jerusalem",
  });

  return (
    <section className="card mb-6 p-4 sm:p-6">
      <h2 className="h3 text-brand">
        {t.adminTitle}
        {registrations && <span className="ms-2 rounded-full bg-accent/10 px-3 py-1 align-middle text-sm text-brand">{registrations.length}</span>}
      </h2>
      {registrations === null ? (
        <p className="mt-3 text-red-700" role="alert">{t.adminError}</p>
      ) : registrations.length === 0 ? (
        <p className="mt-3 text-(--muted-fg)">{t.adminEmpty}</p>
      ) : (
        <div className="mt-4 grid gap-2">
          {registrations.map((registration) => (
            <details key={registration.id} className="rounded-2xl border border-line">
              <summary className="cursor-pointer rounded-2xl p-4 focus-visible:outline-2 focus-visible:outline-accent">
                <strong className="ms-2 break-words text-brand">{registration.fullName}</strong>
                <time className="ms-3 text-xs text-(--muted-fg)" dateTime={registration.submittedAt}>{formatter.format(new Date(registration.submittedAt))}</time>
              </summary>
              <dl className="grid gap-3 border-t border-line p-4 sm:grid-cols-2">
                <div><dt className="field-label">{fields.phone}</dt><dd><a dir="ltr" className="inline-block text-accent underline" href={`tel:${registration.phone.replace(/[^\d+]/g, "")}`}>{registration.phone}</a></dd></div>
                <div><dt className="field-label">{fields.email}</dt><dd><a dir="ltr" className="inline-block break-all text-accent underline" href={`mailto:${encodeURIComponent(registration.email)}`}>{registration.email}</a></dd></div>
                <div><dt className="field-label">{fields.year}</dt><dd className="break-words">{registration.year}</dd></div>
                <div><dt className="field-label">{fields.degree}</dt><dd className="break-words">{registration.degree}</dd></div>
                <div className="sm:col-span-2"><dt className="field-label">{t.background}</dt><dd className="whitespace-pre-wrap break-words">{registration.aiBackground}</dd></div>
                <div className="sm:col-span-2"><dt className="field-label">{t.account}</dt><dd>{t[registration.claudeAccount]}</dd></div>
              </dl>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
