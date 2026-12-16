"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { claudeCopy } from "@/content/claude-workshop";
import type { Locale } from "@/content/config";
import type { getDict } from "@/content";
import { claudeLimits, claudeRegistrationSchema } from "@/lib/claude-registration-schema";
import { Select, Text, TextArea } from "./Fields";

type WorkshopLabels = Pick<ReturnType<typeof getDict>["workshop"]["fields"], "fullName" | "phone" | "email" | "year" | "degree">;

export function ClaudeWorkshopForm({ locale, fields, requiredNote }: {
  locale: Locale;
  fields: WorkshopLabels;
  requiredNote: string;
}) {
  const t = claudeCopy[locale];
  const confirmation = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "invalid" | "error" | "closed">("idle");

  useEffect(() => {
    if (status === "success") confirmation.current?.focus();
  }, [status]);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    const registration = claudeRegistrationSchema.safeParse({ ...input, locale });

    if (!registration.success) {
      setStatus("invalid");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch("/api/claude-workshop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registration.data),
      });
      if (response.ok) setStatus("success");
      else if (response.status === 400) setStatus("invalid");
      else if (response.status === 409) setStatus("closed");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return <div ref={confirmation} tabIndex={-1} className="card p-7 text-center sm:p-10"><p role="status" className="h3 text-brand">{t.success}</p></div>;
  }

  return (
    <form action="/api/claude-workshop" method="post" onSubmit={register} className="card p-5 sm:p-9" aria-labelledby="claude-registration-title">
      <h2 id="claude-registration-title" className="h3 text-brand">{t.register}</h2>
      <p className="mt-2 text-sm text-(--muted-fg)">{requiredNote}</p>
      <fieldset disabled={status === "sending" || status === "closed"} className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Text id="fullName" name="fullName" label={fields.fullName} autoComplete="name" required maxLength={claudeLimits.fullName} />
        </div>
        <Text id="phone" name="phone" label={fields.phone} type="tel" dir="ltr" required maxLength={claudeLimits.phone} />
        <Text id="email" name="email" label={fields.email} type="email" dir="ltr" required maxLength={claudeLimits.email} />
        <Text id="year" name="year" label={fields.year} required maxLength={claudeLimits.year} />
        <Text id="degree" name="degree" label={fields.degree} required maxLength={claudeLimits.degree} />
        <div className="sm:col-span-2">
          <TextArea id="aiBackground" name="aiBackground" label={t.background} hint={t.backgroundHint} required maxLength={claudeLimits.aiBackground} />
        </div>
        <div className="sm:col-span-2">
          <Select id="claudeAccount" name="claudeAccount" label={t.account} placeholder={t.choose} required options={[
            { value: "yes", label: t.yes }, { value: "no", label: t.no },
          ]} />
        </div>
        <button type="submit" className="btn btn-primary mt-2 disabled:opacity-60 sm:col-span-2 sm:justify-self-start">
          {status === "sending" ? t.submitting : t.submit}
        </button>
      </fieldset>
      {(status === "invalid" || status === "error" || status === "closed") && (
        <p role="alert" className="mt-4 text-sm font-medium text-red-700">{t[status]}</p>
      )}
    </form>
  );
}
