import type { Locale } from "@/content/config";

export type ClaudeRegistrationRecord = {
  id: string;
  submittedAt: string;
  fullName: string;
  phone: string;
  email: string;
  year: string;
  degree: string;
  aiBackground: string;
  claudeAccount: "yes" | "no";
  locale: Locale;
};
