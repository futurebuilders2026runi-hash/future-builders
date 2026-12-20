import { NextResponse } from "next/server";
import { claudeWorkshop } from "@/content/config";

export function POST() {
  return NextResponse.json({ error: "closed", registrationUrl: claudeWorkshop.url }, { status: 409 });
}
