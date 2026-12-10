import { NextResponse } from "next/server";
import { changeWorkshopBoard, getWorkshopBoard } from "@/lib/workshop-board";
import { boardMutationSchema, editKeyPattern } from "@/lib/workshop-board-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

function getEditKey(request: Request) {
  const key = request.headers.get("X-Board-Edit-Key") ?? "";
  return editKeyPattern.test(key) ? key : undefined;
}

export async function GET(request: Request) {
  try {
    return NextResponse.json(await getWorkshopBoard(getEditKey(request)), { headers });
  } catch (error) {
    console.error("[future-builders] failed to read workshop board", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}

export async function POST(request: Request) {
  const key = getEditKey(request);
  if (!key) return NextResponse.json({ error: "forbidden" }, { status: 403, headers });

  const body: unknown = await request.json().catch(() => null);
  const parsed = boardMutationSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400, headers });

  try {
    const result = await changeWorkshopBoard(parsed.data, key);
    if ("error" in result) {
      const status = result.error === "forbidden" ? 403 : 409;
      return NextResponse.json({ error: result.error }, { status, headers });
    }
    return NextResponse.json(result.board, { headers });
  } catch (error) {
    console.error("[future-builders] failed to save workshop board", error);
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  }
}
