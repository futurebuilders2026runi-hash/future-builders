import { z } from "zod";

export const claudeLimits = { fullName: 120, phone: 30, email: 254, year: 40, degree: 120, aiBackground: 4000 };

export const claudeRegistrationSchema = z.object({
  fullName: z.string().trim().min(1).max(claudeLimits.fullName),
  phone: z.string().trim().max(claudeLimits.phone).regex(/^\+?[\d\s().-]+$/)
    .refine((value) => /^\d{9,15}$/.test(value.replace(/\D/g, ""))),
  email: z.string().trim().max(claudeLimits.email).pipe(z.email()).transform((value) => value.toLowerCase()),
  year: z.string().trim().min(1).max(claudeLimits.year),
  degree: z.string().trim().min(1).max(claudeLimits.degree),
  aiBackground: z.string().trim().min(1).max(claudeLimits.aiBackground),
  claudeAccount: z.enum(["yes", "no"]),
  locale: z.enum(["he", "en"]),
});

export type ClaudeRegistration = z.infer<typeof claudeRegistrationSchema>;
export type ClaudeRegistrationRecord = ClaudeRegistration & { id: string; submittedAt: string };
