import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { getDict } from "../src/content";
import { poolNoteCopy } from "../src/content/workshop-board";
import { normalizeBoardName, TEAM_SIZE, type BoardNote } from "../src/lib/workshop-board-schema";
import { poolIdeaIds, WORKSHOP_ID, type PoolIdeaId } from "../src/lib/workshop-schema";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  const apply = process.argv.includes("--apply");
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000 });
  await client.connect();
  try {
    await client.query("begin");
    const { rows: selections } = await client.query<{ poolIdea: PoolIdeaId; fullName: string }>(
      `select "poolIdea", "fullName" from public.workshop_registrations
        where workshop = $1 and "poolIdea" = any($2::text[])
        order by "submittedAt", id`,
      [WORKSHOP_ID, poolIdeaIds],
    );
    const selectionsByIdea = new Map<PoolIdeaId, Map<string, string>>();
    const ideasByName = new Map<string, PoolIdeaId>();
    for (const { fullName, poolIdea } of selections) {
      const name = fullName.trim().replace(/\s+/g, " ");
      const key = normalizeBoardName(name);
      if (!key) throw new Error(`Missing name in pool idea ${poolIdea}`);
      const priorIdea = ideasByName.get(key);
      if (priorIdea && priorIdea !== poolIdea) throw new Error(`A participant selected both ${priorIdea} and ${poolIdea}`);
      ideasByName.set(key, poolIdea);

      const group = selectionsByIdea.get(poolIdea) ?? new Map<string, string>();
      if (!group.has(key)) group.set(key, name);
      if (group.size > TEAM_SIZE) throw new Error(`Too many participants in pool idea ${poolIdea}`);
      selectionsByIdea.set(poolIdea, group);
    }

    const { rows: [state] } = await client.query<{ notes: BoardNote[] }>(
      "select notes from public.workshop_board_state where workshop = $1 for update",
      [WORKSHOP_ID],
    );
    if (!state) throw new Error("Workshop board state is missing");

    const copy = poolNoteCopy(getDict("he"));
    const present = new Set(state.notes.map((note) => note.poolIdea));
    const additions = poolIdeaIds.flatMap((poolIdea): Omit<BoardNote, "editable">[] => {
      const group = selectionsByIdea.get(poolIdea);
      if (!group || present.has(poolIdea)) return [];
      const [name, ...teammates] = group.values();
      return [{
        ...copy[poolIdea],
        id: randomUUID(),
        version: 1,
        poolIdea,
        name,
        program: "",
        stage: "idea",
        openToTeam: group.size < TEAM_SIZE,
        members: teammates.map((name) => ({ name })),
      }];
    });

    if (apply && additions.length) {
      await client.query(
        `update public.workshop_board_state
         set notes = notes || $2::jsonb, revision = revision + 1
         where workshop = $1`,
        [WORKSHOP_ID, JSON.stringify(additions)],
      );
    }
    await client.query(apply ? "commit" : "rollback");

    console.log({
      mode: apply ? "applied" : "dry-run",
      poolIdeas: selectionsByIdea.size,
      participants: ideasByName.size,
      newNotes: additions.length,
      existingNotes: state.notes.length,
    });
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Workshop pool import failed");
  process.exitCode = 1;
});
