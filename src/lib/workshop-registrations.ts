import "server-only";

import { randomUUID } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { ClaudeRegistration, ClaudeRegistrationRecord } from "./claude-registration-schema";
import {
  WORKSHOP_ID,
  poolIdeaIds,
  type PoolIdeaId,
  type PoolIdeaUsage,
  type WorkshopData,
  type WorkshopRecord,
} from "./workshop-schema";

// Same storage rules as club applications (see applications.ts): Supabase when
// configured, a local file only in development.
function storageConfig(table = "workshop_registrations") {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    const headers: Record<string, string> = { apikey: key };
    if (!key.startsWith("sb_secret_")) headers.Authorization = `Bearer ${key}`;
    return { endpoint: `${url.replace(/\/$/, "")}/rest/v1/${table}`, headers };
  }
  if (url || key || process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error("Workshop registration storage is not configured");
  }
  return null;
}

const claudeTable = "claude_workshop_registrations";
const claudeFile = () => path.join(process.cwd(), ".data", "claude-workshop-registrations.jsonl");

export async function saveClaudeRegistration(data: ClaudeRegistration): Promise<void> {
  const config = storageConfig(claudeTable);
  if (config) {
    const response = await fetch(`${config.endpoint}?on_conflict=email`, {
      method: "POST",
      headers: { ...config.headers, "Content-Type": "application/json", Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Claude registration insert failed (${response.status})`);
    return;
  }
  const file = claudeFile();
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const record = { ...data, id: randomUUID(), submittedAt: new Date().toISOString() };
  await appendFile(file, `${JSON.stringify(record)}\n`, { mode: 0o600 });
}

export async function listClaudeRegistrations(): Promise<ClaudeRegistrationRecord[]> {
  const config = storageConfig(claudeTable);
  if (config) return listRegistrationRows<ClaudeRegistrationRecord>(config);
  const contents = await readFile(claudeFile(), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return "";
    throw error;
  });
  const records = contents.split("\n").filter(Boolean).map((line) => JSON.parse(line) as ClaudeRegistrationRecord);
  const firstByEmail = new Map(records.reverse().map((record) => [record.email, record]));
  return [...firstByEmail.values()].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

const localFile = () => path.join(process.cwd(), ".data", "workshop-registrations.jsonl");

export async function saveWorkshopRegistration(data: WorkshopData): Promise<void> {
  const record = {
    ...data,
    poolIdea: data.poolIdea || null,
    id: randomUUID(),
    workshop: WORKSHOP_ID,
    submittedAt: new Date().toISOString(),
  };
  const config = storageConfig();
  if (config) {
    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: { ...config.headers, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(record),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Workshop registration insert failed (${response.status})`);
    return;
  }
  await mkdir(path.dirname(localFile()), { recursive: true, mode: 0o700 });
  await appendFile(localFile(), `${JSON.stringify(record)}\n`, { mode: 0o600 });
}

/**
 * How many registrations picked each pool idea, oldest first, with first names
 * only — this is shown on the public form ("you'll join Dana's team").
 */
export async function getPoolIdeaUsage(): Promise<PoolIdeaUsage> {
  const usage: PoolIdeaUsage = {};
  const records = (await listWorkshopRegistrations()).slice().reverse();
  for (const r of records) {
    const id = r.poolIdea as PoolIdeaId | null | undefined;
    if (!id || !poolIdeaIds.includes(id)) continue;
    const entry = (usage[id] ??= { count: 0, names: [] });
    entry.count += 1;
    entry.names.push(r.fullName.trim().split(/\s+/)[0] ?? "");
  }
  return usage;
}

export async function listWorkshopRegistrations(): Promise<WorkshopRecord[]> {
  const config = storageConfig();
  if (config) return listRegistrationRows<WorkshopRecord>(config, WORKSHOP_ID);

  let contents: string;
  try {
    contents = await readFile(localFile(), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  return contents
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as WorkshopRecord)
    .filter((r) => r.workshop === WORKSHOP_ID)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

async function listRegistrationRows<T>(config: NonNullable<ReturnType<typeof storageConfig>>, workshop?: string): Promise<T[]> {
  const records: T[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const params = new URLSearchParams({
      select: "*",
      order: "submittedAt.desc,id.desc",
      limit: String(pageSize),
      offset: String(offset),
    });
    if (workshop) params.set("workshop", `eq.${workshop}`);
    const response = await fetch(`${config.endpoint}?${params}`, {
      headers: config.headers,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Workshop registration list failed (${response.status})`);
    const page: T[] = await response.json();
    records.push(...page);
    if (page.length < pageSize) return records;
  }
}
