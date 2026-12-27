export const COLUMNS = [
  { id: "wishlist", label: "Wishlist" },
  { id: "applied", label: "Applied" },
  { id: "interviewing", label: "Interviewing" },
  { id: "offer", label: "Offer" },
  { id: "rejected", label: "Rejected" },
] as const;

export type ColumnId = (typeof COLUMNS)[number]["id"];
export const COLUMN_IDS: ColumnId[] = COLUMNS.map((c) => c.id);

export function isColumnId(value: unknown): value is ColumnId {
  return typeof value === "string" && (COLUMN_IDS as string[]).includes(value);
}

export const KIT_SECTIONS = [
  { id: "coverLetter", label: "Cover letter" },
  { id: "resumeBullets", label: "Resume bullets" },
  { id: "interviewQuestions", label: "Interview questions" },
  { id: "companyBrief", label: "Company brief" },
] as const;

export type KitSectionId = (typeof KIT_SECTIONS)[number]["id"];

export type Kit = Record<KitSectionId, string> & { generatedAt: string };

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  column: ColumnId;
  order: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  kit: Kit | null;
}

export interface Profile {
  name: string;
  resumeText: string;
  resumeFileName: string;
  updatedAt: string | null;
}

export type Provider = "gemini" | "openrouter";

/** Everything a person saves. It lives in their own browser; the server keeps nothing. */
export interface AppData {
  jobs: Job[];
  profile: Profile;
}

/** Whether the server has an AI key configured. Never includes the key itself. */
export interface AiStatus {
  ready: boolean;
  provider: string;
  model: string;
}

export type JobDraft = Pick<Job, "title" | "company" | "location" | "url" | "description">;
