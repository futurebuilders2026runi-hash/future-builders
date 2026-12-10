import { NextResponse } from "next/server";
import { z } from "zod";
import { isLocale } from "@/content/config";
import { workshopBoardCopy } from "@/content/workshop-board";
import { getWorkshopContact } from "@/lib/workshop-board";

export const runtime = "nodejs";

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404, headers });
  const lang = new URL(request.url).searchParams.get("lang") ?? "";
  const copy = workshopBoardCopy[isLocale(lang) ? lang : "he"];

  try {
    const note = await getWorkshopContact(id);
    if (!note) return new Response(null, { status: 404, headers });
    const location = new URL(`https://wa.me/${note.phone}`);
    location.searchParams.set("text", copy.whatsappMessage(note.title));
    return NextResponse.redirect(location, { status: 302, headers });
  } catch (error) {
    console.error("[future-builders] failed to load workshop note contact", error);
    return new Response(null, { status: 503, headers });
  }
}
