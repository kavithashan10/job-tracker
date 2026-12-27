"use client";

import { ArrowLeft, Check, Download, FileText, HardDrive, Sparkles, Upload, User } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { TopBar } from "@/components/TopBar";
import { Button, cn, ConfirmButton, Input, Label, Textarea } from "@/components/ui";
import { api, shortDate } from "@/lib/api";
import { downloadBackup, EMPTY_PROFILE, loadData, readBackup, saveData } from "@/lib/store";
import type { AiStatus, AppData, Profile } from "@/lib/types";

function Card({ icon: Icon, title, description, children }: { icon: typeof User; title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="lift rounded-xl border border-hairline bg-surface-1 p-6">
      <div className="mb-5 flex gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface-3 text-ink-muted">
          <Icon className="size-4" />
        </span>
        <div>
          <h2 className="text-[15px] font-medium tracking-[-0.2px]">{title}</h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ink-subtle">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const [data, setData] = useState<AppData | null>(null);
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [name, setName] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<AppData | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const backupInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const d = loadData() ?? { jobs: [], profile: EMPTY_PROFILE };
    setData(d);
    setName(d.profile.name);
    setResumeText(d.profile.resumeText);
    api<AiStatus>("/api/status").then(setAi).catch(() => setAi(null));
  }, []);

  function persist(next: AppData, message?: string) {
    setData(next);
    if (!saveData(next)) {
      toast.error("This browser isn't letting the app save. Private or incognito windows don't keep your data.");
    } else if (message) {
      toast.success(message);
    }
  }

  function saveProfile(patch: Partial<Profile>, message?: string) {
    if (!data) return;
    persist({ ...data, profile: { ...data.profile, ...patch, updatedAt: new Date().toISOString() } }, message);
  }

  async function upload(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await api<{ text: string; fileName: string }>("/api/resume", { method: "POST", body: form });
      setResumeText(r.text);
      saveProfile({ resumeText: r.text, resumeFileName: r.fileName }, "Resume uploaded. Check the text below looks right.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function chooseBackup(file: File) {
    try {
      setPendingRestore(await readBackup(file));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      if (backupInput.current) backupInput.current.value = "";
    }
  }

  function restore() {
    if (!pendingRestore) return;
    persist(pendingRestore, `Restored ${pendingRestore.jobs.length} job${pendingRestore.jobs.length === 1 ? "" : "s"} from your backup`);
    setName(pendingRestore.profile.name);
    setResumeText(pendingRestore.profile.resumeText);
    setPendingRestore(null);
  }

  const profile = data?.profile;
  const resumeDirty = profile !== undefined && resumeText !== profile.resumeText;

  return (
    <div className="min-h-screen">
      <TopBar>
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-2 rounded-md border border-hairline bg-surface-1 px-3.5 text-sm font-medium text-ink transition-colors hover:border-hairline-strong hover:bg-surface-2"
        >
          <ArrowLeft className="size-4" /> Back to board
        </Link>
      </TopBar>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-10 sm:px-6">
        <div className="mb-6">
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.6px]">Settings</h1>
          <p className="mt-1 text-sm text-ink-subtle">Your jobs and resume are saved in this browser only. Nobody else can see them.</p>
        </div>

        {!data || !profile ? (
          <div className="h-64 animate-pulse rounded-xl border border-hairline bg-surface-1" />
        ) : (
          <>
            <Card icon={User} title="Your name" description="Used to sign your cover letters.">
              <Input
                aria-label="Your name"
                value={name}
                placeholder="Your full name"
                onChange={(e) => setName(e.target.value)}
                onBlur={() => name.trim() !== profile.name && saveProfile({ name: name.trim() }, "Name saved")}
              />
            </Card>

            <Card icon={FileText} title="Resume" description="Upload once. Every application kit is tailored from this.">
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files[0];
                  if (file) void upload(file);
                }}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center transition-colors",
                  dragOver ? "border-primary-focus bg-surface-2" : "border-hairline-strong hover:border-hairline-tertiary hover:bg-surface-2",
                )}
              >
                <input
                  ref={fileInput}
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="sr-only"
                  onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
                />
                <Upload className={cn("size-5", uploading ? "animate-bounce text-primary-hover" : "text-ink-subtle")} />
                <span className="text-sm font-medium text-ink">{uploading ? "Reading your resume…" : "Drop your resume here, or click to choose"}</span>
                <span className="text-xs text-ink-tertiary">PDF or Word (.docx), up to 4 MB</span>
              </label>

              {profile.resumeFileName && (
                <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-muted">
                  <Check className="size-3.5 text-success" />
                  {profile.resumeFileName}
                  {profile.updatedAt && <span className="text-xs text-ink-tertiary">, updated {shortDate(profile.updatedAt)}</span>}
                </p>
              )}

              <div className="mt-5">
                <Label htmlFor="resume-text">Resume text {profile.resumeText ? "(check and fix anything that looks wrong)" : "(or paste it here)"}</Label>
                <Textarea id="resume-text" rows={12} value={resumeText} onChange={(e) => setResumeText(e.target.value)} className="text-[13.5px] leading-relaxed" />
                <div className="mt-3 flex justify-end">
                  <Button
                    size="sm"
                    disabled={!resumeDirty}
                    onClick={() =>
                      saveProfile(
                        { resumeText: resumeText.trim(), resumeFileName: profile.resumeFileName || "Pasted text" },
                        "Resume text saved",
                      )
                    }
                  >
                    Save resume text
                  </Button>
                </div>
              </div>
            </Card>

            <Card
              icon={HardDrive}
              title="Backup"
              description="Clearing your browser data erases your board. Download a backup now and then, and use it to move your board to another computer or browser."
            >
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => downloadBackup(data)}>
                  <Download className="size-4" /> Download backup
                </Button>
                <Button onClick={() => backupInput.current?.click()}>
                  <Upload className="size-4" /> Restore from backup
                </Button>
                <input
                  ref={backupInput}
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(e) => e.target.files?.[0] && chooseBackup(e.target.files[0])}
                />
              </div>
              {pendingRestore && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-hairline-strong bg-surface-2 px-4 py-3">
                  <p className="text-sm text-ink-muted">
                    This backup has {pendingRestore.jobs.length} job{pendingRestore.jobs.length === 1 ? "" : "s"}. Restoring replaces the{" "}
                    {data.jobs.length} on this board.
                  </p>
                  <div className="ml-auto flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setPendingRestore(null)}>
                      Cancel
                    </Button>
                    <ConfirmButton size="sm" variant="primary" confirmLabel="Click again to replace" onConfirm={restore}>
                      Replace my board
                    </ConfirmButton>
                  </div>
                </div>
              )}
            </Card>

            <p className="flex items-center gap-2 px-1 pt-2 text-xs text-ink-tertiary">
              <Sparkles className="size-3.5" />
              {ai === null
                ? "Checking the AI connection…"
                : ai.ready
                  ? `Kits are written by ${ai.provider} (${ai.model}).`
                  : "AI isn't set up on this site yet, so kits can't be written."}
            </p>
          </>
        )}
      </main>
    </div>
  );
}
