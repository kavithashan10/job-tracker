"use client";

import { Check, ExternalLink, Loader2, Settings, Sparkles, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, shortDate } from "@/lib/api";
import { COLUMNS, KIT_SECTIONS, type ColumnId, type Job, type Kit, type KitSectionId, type Profile } from "@/lib/types";
import { Dialog } from "./Dialog";
import { Button, cn, ConfirmButton, Input, Label, Textarea } from "./ui";

export interface SetupStatus {
  hasResume: boolean;
  aiReady: boolean;
}

interface Props {
  job: Job | null;
  profile: Profile;
  onClose: () => void;
  onSaved: (job: Job) => void;
  onDeleted: (id: string) => void;
  setup: SetupStatus;
}

export function JobDrawer({ job, profile, onClose, onSaved, onDeleted, setup }: Props) {
  return (
    <Dialog
      open={Boolean(job)}
      onOpenChange={(open) => !open && onClose()}
      placement="side"
      title={job?.title ?? "Job"}
      description="Job details, notes and application kit"
      hideTitle
    >
      {job && <JobEditor key={job.id} job={job} profile={profile} onSaved={onSaved} onDeleted={onDeleted} setup={setup} />}
    </Dialog>
  );
}

type SaveStatus = "idle" | "saved";

const EMPTY_KIT: Kit = { coverLetter: "", resumeBullets: "", interviewQuestions: "", companyBrief: "", generatedAt: "" };

function JobEditor({ job, profile, onSaved, onDeleted, setup }: Omit<Props, "onClose" | "job"> & { job: Job }) {
  const [draft, setDraft] = useState(job);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [generating, setGenerating] = useState(false);
  const latest = useRef(job);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onSavedRef.current = onSaved;
  });

  // Hand edits up to the board (which saves them in this browser) after a short pause in typing.
  const flush = useCallback(() => {
    clearTimeout(timer.current);
    if (!dirty.current) return;
    dirty.current = false;
    onSavedRef.current({ ...latest.current, updatedAt: new Date().toISOString() });
    setStatus("saved");
  }, []);

  // Save anything still pending when the panel closes.
  useEffect(() => () => flush(), [flush]);

  function update(next: Job, immediately = false) {
    latest.current = next;
    dirty.current = true;
    setDraft(next);
    clearTimeout(timer.current);
    if (immediately) flush();
    else timer.current = setTimeout(flush, 400);
  }

  function change(patch: Partial<Pick<Job, "title" | "company" | "location" | "url" | "description" | "notes">>) {
    update({ ...latest.current, ...patch });
  }

  function changeKit(section: KitSectionId, value: string) {
    const kit = latest.current.kit;
    if (kit) update({ ...latest.current, kit: { ...kit, [section]: value } });
  }

  function moveTo(column: ColumnId) {
    update({ ...latest.current, column }, true);
  }

  function remove() {
    dirty.current = false;
    clearTimeout(timer.current);
    onDeleted(job.id);
    toast.success("Job deleted");
  }

  async function generate() {
    flush();
    setGenerating(true);
    try {
      const { title, company, location, description } = latest.current;
      const result = await api<{ kit: Partial<Record<KitSectionId, string>>; warning?: string }>("/api/kit", {
        method: "POST",
        json: { job: { title, company, location, description }, profile: { name: profile.name, resumeText: profile.resumeText } },
      });
      // Sections that failed keep whatever was there before.
      const kit: Kit = { ...EMPTY_KIT, ...latest.current.kit, ...result.kit, generatedAt: new Date().toISOString() };
      update({ ...latest.current, kit }, true);
      if (result.warning) toast.warning(result.warning);
      else toast.success("Your application kit is ready");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="space-y-8 p-5 sm:p-6">
      {/* Status row */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Stage"
          value={draft.column}
          onChange={(e) => moveTo(e.target.value as ColumnId)}
          className="h-8 rounded-full border border-hairline bg-surface-3 px-3 text-[13px] font-medium text-ink focus:outline-2 focus:outline-primary-focus/50"
        >
          {COLUMNS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-ink-tertiary">Added {shortDate(job.createdAt)}</span>
        <span className="ml-auto flex items-center gap-1.5 text-xs text-ink-tertiary" aria-live="polite">
          {status === "saved" && (
            <>
              <Check className="size-3" /> Saved
            </>
          )}
        </span>
        <ConfirmButton variant="ghost" size="sm" confirmLabel="Click again to delete" onConfirm={remove}>
          <Trash2 className="size-3.5" /> Delete
        </ConfirmButton>
      </div>

      {/* Details */}
      <section className="space-y-4">
        <input
          aria-label="Job title"
          value={draft.title}
          onChange={(e) => change({ title: e.target.value })}
          placeholder="Job title"
          className="-mx-2 w-[calc(100%+16px)] rounded-md bg-transparent px-2 py-1 text-[22px] leading-tight font-medium tracking-[-0.4px] text-ink placeholder:text-ink-tertiary hover:bg-surface-3 focus:bg-surface-1 focus:outline-2 focus:outline-primary-focus/50"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="job-company">Company</Label>
            <Input id="job-company" value={draft.company} onChange={(e) => change({ company: e.target.value })} />
          </div>
          <div>
            <Label htmlFor="job-location">Location</Label>
            <Input id="job-location" value={draft.location} onChange={(e) => change({ location: e.target.value })} />
          </div>
        </div>
        <div>
          <Label htmlFor="job-url">Link</Label>
          <div className="flex gap-2">
            <Input id="job-url" type="url" value={draft.url} placeholder="https://" onChange={(e) => change({ url: e.target.value })} />
            {/^https?:\/\//.test(draft.url) && (
              <a
                href={draft.url}
                target="_blank"
                rel="noreferrer"
                className="grid size-10 shrink-0 place-items-center rounded-md border border-hairline bg-surface-1 text-ink-subtle transition-colors hover:border-hairline-strong hover:text-primary-hover"
                title="Open posting"
              >
                <ExternalLink className="size-4" />
              </a>
            )}
          </div>
        </div>
        <div>
          <Label htmlFor="job-notes">Notes</Label>
          <Textarea
            id="job-notes"
            rows={4}
            value={draft.notes}
            placeholder="Recruiter name, salary range, follow-up dates…"
            onChange={(e) => change({ notes: e.target.value })}
          />
        </div>
        <details className="group rounded-lg border border-hairline bg-surface-1">
          <summary className="cursor-pointer list-none px-4 py-3 text-[13px] font-medium text-ink-muted select-none hover:text-ink">
            <span className="mr-1.5 inline-block transition-transform group-open:rotate-90">›</span>
            Job description
            {!draft.description && <span className="ml-2 text-ink-tertiary">(empty; add one for a better kit)</span>}
          </summary>
          <div className="px-4 pb-4">
            <Textarea
              aria-label="Job description"
              rows={12}
              value={draft.description}
              onChange={(e) => change({ description: e.target.value })}
              className="bg-canvas"
            />
          </div>
        </details>
      </section>

      {/* Kit */}
      <section className="border-t border-hairline pt-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-[15px] font-medium tracking-[-0.2px]">Application kit</h3>
          {draft.kit && !generating && (
            <ConfirmButton size="sm" confirmLabel="Replace current kit?" onConfirm={generate} disabled={!setup.aiReady || !setup.hasResume}>
              <Sparkles className="size-3.5" /> Regenerate
            </ConfirmButton>
          )}
        </div>

        {generating ? (
          <KitLoading />
        ) : draft.kit ? (
          <KitTabs kit={draft.kit} onChange={changeKit} />
        ) : (
          <KitEmpty setup={setup} onGenerate={generate} />
        )}
      </section>
    </div>
  );
}

function KitEmpty({ setup, onGenerate }: { setup: SetupStatus; onGenerate: () => void }) {
  const ready = setup.aiReady && setup.hasResume;
  return (
    <div className="lift rounded-xl border border-hairline bg-surface-1 p-6">
      <p className="text-sm leading-relaxed text-ink-muted">AI writes four things for this job, tailored to your resume:</p>
      <ul className="mt-3 grid gap-2 text-sm text-ink sm:grid-cols-2">
        {["A tailored cover letter", "Rewritten resume bullets", "5 likely interview questions", "A one-page company brief"].map((item) => (
          <li key={item} className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-ink-subtle" /> {item}
          </li>
        ))}
      </ul>
      {ready ? (
        <Button variant="primary" className="mt-6" onClick={onGenerate}>
          <Sparkles className="size-4" /> Generate kit
        </Button>
      ) : !setup.hasResume ? (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <p className="text-[13px] text-ink-subtle">First, upload your resume.</p>
          <Link
            href="/settings"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline bg-surface-2 px-2.5 text-[13px] font-medium text-ink hover:border-hairline-strong"
          >
            <Settings className="size-3.5" /> Open settings
          </Link>
        </div>
      ) : (
        <p className="mt-6 text-[13px] text-ink-subtle">AI isn't set up on this site yet, so kits can't be written right now.</p>
      )}
    </div>
  );
}

function KitLoading() {
  return (
    <div className="lift rounded-xl border border-hairline bg-surface-1 p-6" aria-live="polite">
      <p className="flex items-center gap-2 text-sm text-ink">
        <Loader2 className="size-4 animate-spin text-primary-hover" /> Writing your kit…
      </p>
      <p className="mt-1 text-[13px] text-ink-subtle">This usually takes 30 to 60 seconds. Keep this panel open.</p>
      <div className="mt-6 space-y-2.5">
        {[92, 100, 84, 96, 60].map((w, i) => (
          <div key={i} className="h-2.5 animate-pulse rounded-full bg-surface-3" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
        ))}
      </div>
    </div>
  );
}

function KitTabs({ kit, onChange }: { kit: NonNullable<Job["kit"]>; onChange: (section: KitSectionId, value: string) => void }) {
  const [tab, setTab] = useState<KitSectionId>("coverLetter");
  const value = kit[tab];
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  return (
    <div>
      <div role="tablist" className="scrollbar-thin -mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1">
        {KIT_SECTIONS.map((s) => (
          <button
            key={s.id}
            role="tab"
            type="button"
            aria-selected={tab === s.id}
            onClick={() => setTab(s.id)}
            className={cn(
              "h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary-focus/50",
              tab === s.id ? "bg-surface-4 text-ink" : "text-ink-subtle hover:text-ink",
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      <Textarea
        aria-label={KIT_SECTIONS.find((s) => s.id === tab)?.label}
        value={value}
        onChange={(e) => onChange(tab, e.target.value)}
        placeholder="This section couldn't be generated. Try Regenerate, or write it here."
        className="min-h-[440px] bg-surface-1 text-[14px] leading-[1.7]"
      />
      <p className="mt-2 flex justify-between gap-4 text-xs text-ink-tertiary">
        <span>Written {shortDate(kit.generatedAt)}. Your edits save as you type.</span>
        <span className="shrink-0 tabular-nums">{words} words</span>
      </p>
    </div>
  );
}
