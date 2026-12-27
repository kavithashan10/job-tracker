import { isColumnId, type AppData, type Job, type Profile } from "./types";

/** Browser-side storage: each visitor's jobs and resume stay in their own browser. */

const KEY = "job-tracker:data:v1";

export const EMPTY_PROFILE: Profile = { name: "", resumeText: "", resumeFileName: "", updatedAt: null };

function str(value: unknown) {
  return typeof value === "string" ? value : "";
}

/** Accept data from storage or a backup file, dropping anything malformed. */
export function normalize(raw: unknown): AppData {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const p = (data.profile && typeof data.profile === "object" ? data.profile : {}) as Record<string, unknown>;
  const jobs = (Array.isArray(data.jobs) ? data.jobs : [])
    .filter((j): j is Job => j && typeof j === "object" && typeof j.id === "string" && isColumnId(j.column))
    .map((j) => ({
      ...j,
      title: str(j.title) || "Untitled job",
      company: str(j.company),
      location: str(j.location),
      url: str(j.url),
      description: str(j.description),
      notes: str(j.notes),
      order: typeof j.order === "number" ? j.order : 0,
      createdAt: str(j.createdAt) || new Date().toISOString(),
      updatedAt: str(j.updatedAt) || new Date().toISOString(),
      kit: j.kit && typeof j.kit === "object" ? j.kit : null,
    }));
  return {
    jobs,
    profile: {
      name: str(p.name),
      resumeText: str(p.resumeText),
      resumeFileName: str(p.resumeFileName),
      updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : null,
    },
  };
}

export function loadData(): AppData | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? normalize(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Returns false if the browser refused (private mode, storage full or blocked). */
export function saveData(data: AppData): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function downloadBackup(data: AppData) {
  const blob = new Blob([JSON.stringify({ app: "job-tracker", version: 1, ...data }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `job-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function readBackup(file: File): Promise<AppData> {
  let raw: unknown;
  try {
    raw = JSON.parse(await file.text());
  } catch {
    throw new Error("That file isn't a Job Tracker backup.");
  }
  if (!raw || typeof raw !== "object" || !("jobs" in raw)) throw new Error("That file isn't a Job Tracker backup.");
  return normalize(raw);
}
