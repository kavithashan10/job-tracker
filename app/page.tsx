"use client";

import { Plus, Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AddJobDialog } from "@/components/AddJobDialog";
import { Board, groupJobs, type Columns } from "@/components/Board";
import { JobDrawer } from "@/components/JobDrawer";
import { PipelineStrip } from "@/components/PipelineStrip";
import { TopBar } from "@/components/TopBar";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import { EMPTY_PROFILE, loadData, normalize, saveData } from "@/lib/store";
import { COLUMN_IDS, type AiStatus, type AppData, type Job, type JobDraft, type Profile } from "@/lib/types";

const flatten = (columns: Columns) => COLUMN_IDS.flatMap((c) => columns[c]);
const topOrder = (jobs: Job[]) => Math.min(0, ...jobs.map((j) => j.order)) - 1;

/** First visit in this browser: bring over jobs saved by the older version of the app on this PC, if any. */
async function initialData(): Promise<{ data: AppData; moved: number }> {
  const saved = loadData();
  if (saved) return { data: saved, moved: 0 };
  const legacy = await api<unknown>("/api/legacy").catch(() => null);
  const data = legacy ? normalize(legacy) : { jobs: [], profile: EMPTY_PROFILE };
  saveData(data);
  return { data, moved: data.jobs.length };
}

export default function BoardPage() {
  const [loaded, setLoaded] = useState(false);
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [columns, setColumns] = useState<Columns>(() => groupJobs([]));
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const warnedSaveFailure = useRef(false);

  useEffect(() => {
    initialData().then(({ data, moved }) => {
      setProfile(data.profile);
      setColumns(groupJobs(data.jobs));
      setLoaded(true);
      if (moved) toast.success(`Moved your ${moved} saved job${moved === 1 ? "" : "s"} into this browser`);
    });
    api<AiStatus>("/api/status").then(setAi).catch(() => setAi(null));
  }, []);

  // Save to this browser whenever the board changes.
  useEffect(() => {
    if (!loaded) return;
    if (!saveData({ jobs: flatten(columns), profile }) && !warnedSaveFailure.current) {
      warnedSaveFailure.current = true;
      toast.error("This browser isn't letting the app save. Private or incognito windows don't keep your jobs.");
    }
  }, [columns, profile, loaded]);

  const allJobs = useMemo(() => flatten(columns), [columns]);
  const openJob = allJobs.find((j) => j.id === openId) ?? null;
  const setup = { hasResume: Boolean(profile.resumeText), aiReady: Boolean(ai?.ready) };
  const name = profile.name.trim().split(/\s+/)[0];

  function createJob(draft: JobDraft): Job {
    const now = new Date().toISOString();
    const job: Job = {
      ...draft,
      id: crypto.randomUUID(),
      column: "wishlist",
      order: topOrder(columns.wishlist),
      notes: "",
      createdAt: now,
      updatedAt: now,
      kit: null,
    };
    setColumns((prev) => groupJobs([...flatten(prev), job]));
    return job;
  }

  function upsert(job: Job) {
    setColumns((prev) => {
      const flat = flatten(prev);
      const old = flat.find((j) => j.id === job.id);
      if (!old) return prev; // deleted while it was being saved
      // A job moved to a new stage from the panel goes to the top of that column.
      const next = old.column !== job.column ? { ...job, order: topOrder(prev[job.column]) } : job;
      return groupJobs(flat.map((j) => (j.id === job.id ? next : j)));
    });
  }

  function remove(id: string) {
    setOpenId(null);
    setColumns((prev) => groupJobs(flatten(prev).filter((j) => j.id !== id)));
  }

  return (
    <div className="flex h-screen flex-col">
      <TopBar>
        <Link
          href="/settings"
          className="inline-flex h-10 items-center gap-2 rounded-md border border-hairline bg-surface-1 px-3.5 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-focus/50"
        >
          <Settings className="size-4" />
          <span className="hidden sm:inline">Settings</span>
        </Link>
        <Button variant="primary" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Add job
        </Button>
      </TopBar>

      <main className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col px-4 pt-6 pb-4 sm:px-6">
        <div className="mb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.6px]">{name ? `${name}'s pipeline` : "Your pipeline"}</h1>
            <p className="mt-1 text-sm text-ink-subtle">
              {allJobs.length === 0
                ? "Add a job to get started. Drag cards between columns as things move along."
                : `${allJobs.length - columns.rejected.length} of ${allJobs.length} applications still in play.`}
            </p>
          </div>
          <PipelineStrip columns={columns} />
        </div>

        {loaded && !setup.hasResume && (
          <div className="lift mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-surface-1 px-4 py-3">
            <p className="text-sm text-ink-muted">
              <span className="font-medium text-ink">Upload your resume to generate kits.</span> It stays in this browser.
            </p>
            <Link
              href="/settings"
              className="inline-flex h-8 items-center rounded-md border border-hairline bg-surface-2 px-2.5 text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong"
            >
              Open settings
            </Link>
          </div>
        )}

        <div className="min-h-0 flex-1">
          {loaded ? (
            <Board columns={columns} setColumns={setColumns} onOpen={setOpenId} onAdd={() => setAdding(true)} />
          ) : (
            <div className="flex h-full gap-3 overflow-hidden">
              {COLUMN_IDS.map((c) => (
                <div key={c} className="h-64 w-[280px] shrink-0 animate-pulse rounded-xl border border-hairline bg-surface-1 xl:w-auto xl:flex-1" />
              ))}
            </div>
          )}
        </div>
      </main>

      <AddJobDialog open={adding} onOpenChange={setAdding} onCreate={createJob} />
      <JobDrawer job={openJob} profile={profile} onClose={() => setOpenId(null)} onSaved={upsert} onDeleted={remove} setup={setup} />
    </div>
  );
}
