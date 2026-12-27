import { promises as fs } from "fs";
import { NextResponse } from "next/server";
import path from "path";

export const dynamic = "force-dynamic";

/**
 * Earlier versions saved jobs to data/db.json on this PC. The browser calls this once,
 * on first load, to move them into browser storage. Online there's no such file, so it's empty.
 * The old file also held an API key; only jobs and profile are returned.
 */
export async function GET() {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(process.cwd(), "data", "db.json"), "utf8"));
    return NextResponse.json({ jobs: Array.isArray(raw.jobs) ? raw.jobs : [], profile: raw.profile ?? null });
  } catch {
    return NextResponse.json({ jobs: [], profile: null });
  }
}
