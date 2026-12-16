import { NextResponse } from "next/server";
import { claudeWorkshop } from "@/content/config";
import { isUpcomingDate } from "@/lib/events";
import { claudeRegistrationSchema } from "@/lib/claude-registration-schema";
import { saveClaudeRegistration } from "@/lib/workshop-registrations";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!isUpcomingDate(claudeWorkshop.date)) return NextResponse.json({ error: "closed" }, { status: 409 });

  const body: unknown = await request.json().catch(() => null);
  const registration = claudeRegistrationSchema.safeParse(body);
  if (!registration.success) return NextResponse.json({ error: "invalid_fields" }, { status: 400 });

  try {
    await saveClaudeRegistration(registration.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[future-builders] failed to save Claude registration", error);
    return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });
  }
}
