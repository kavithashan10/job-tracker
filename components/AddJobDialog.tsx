"use client";

import { ArrowLeft, Link2, Sparkles, Type } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Job, JobDraft } from "@/lib/types";
import { Dialog } from "./Dialog";
import { Button, cn, Input, Label, Textarea } from "./ui";

type Mode = "link" | "text";

const EMPTY: JobDraft = { title: "", company: "", location: "", url: "", description: "" };

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (draft: JobDraft) => Job;
}

export function AddJobDialog({ open, onOpenChange, onCreate }: Props) {
  const [mode, setMode] = useState<Mode>("link");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<JobDraft | null>(null);
  const [notice, setNotice] = useState("");
  const [reading, setReading] = useState(false);

  function reset() {
    setMode("link");
    setUrl("");
    setText("");
    setDraft(null);
    setNotice("");
  }

  async function read() {
    setReading(true);
    setNotice("");
    try {
      const body = mode === "link" ? { url: url.trim() } : { text };
      const result = await api<{ draft: JobDraft; warning?: string }>("/api/extract", { method: "POST", json: body });
      setDraft({ ...result.draft, url: result.draft.url || url.trim() });
      if (result.warning) setNotice(result.warning);
    } catch (err) {
      const e = err as Error & { code?: string };
      if (e.code === "blocked") {
        setMode("text");
        setNotice(e.message);
      } else {
        toast.error(e.message);
      }
    } finally {
      setReading(false);
    }
  }

  function save() {
    if (!draft) return;
    const trimmed = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()])) as JobDraft;
    const job = onCreate(trimmed);
    toast.success(`Added “${job.title}” to Wishlist`);
    onOpenChange(false);
    reset();
  }

  const field = (key: keyof JobDraft) => ({
    id: `add-${key}`,
    value: draft?.[key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft((d) => ({ ...(d ?? EMPTY), [key]: e.target.value })),
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) reset();
      }}
      title={draft ? "Check the details" : "Add a job"}
      description="Paste a job link or the posting text, and AI fills in the details."
    >
      {!draft ? (
        <div className="space-y-5 p-5">
          <div className="inline-flex rounded-full border border-hairline bg-canvas p-1">
            {(
              [
                ["link", "Paste link", Link2],
                ["text", "Paste text", Type],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors",
                  mode === value ? "bg-surface-3 text-ink" : "text-ink-subtle hover:text-ink",
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            ))}
          </div>

          {notice && <p className="rounded-md border border-hairline bg-surface-1 px-3 py-2.5 text-[13px] leading-relaxed text-ink-muted">{notice}</p>}

          {mode === "link" ? (
            <div>
              <Label htmlFor="add-url-input">Job posting link</Label>
              <Input
                id="add-url-input"
                type="url"
                autoFocus
                placeholder="https://company.com/careers/product-designer"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && url.trim() && read()}
              />
              <p className="mt-2 text-xs text-ink-tertiary">Works with most company career pages, Greenhouse, Lever and Workable. LinkedIn blocks this, so use “Paste text” for it.</p>
            </div>
          ) : (
            <div>
              <Label htmlFor="add-text-input">Job posting text</Label>
              <Textarea
                id="add-text-input"
                autoFocus
                rows={10}
                placeholder="Copy everything from the job page (title, company, description) and paste it here."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className="text-[13px] text-ink-subtle underline-offset-4 hover:text-ink hover:underline"
              onClick={() => setDraft({ ...EMPTY, url: url.trim(), description: text })}
            >
              Enter details myself
            </button>
            <Button
              variant="primary"
              loading={reading}
              disabled={mode === "link" ? !url.trim() : text.trim().length < 30}
              onClick={read}
            >
              {!reading && <Sparkles className="size-4" />}
              {reading ? "Reading posting…" : "Read posting"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4 p-5">
          {notice && <p className="rounded-md border border-hairline bg-surface-1 px-3 py-2.5 text-[13px] leading-relaxed text-ink-muted">{notice}</p>}
          <div>
            <Label htmlFor="add-title">Job title</Label>
            <Input {...field("title")} autoFocus placeholder="Product Designer" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="add-company">Company</Label>
              <Input {...field("company")} placeholder="Acme Inc." />
            </div>
            <div>
              <Label htmlFor="add-location">Location</Label>
              <Input {...field("location")} placeholder="Remote" />
            </div>
          </div>
          <div>
            <Label htmlFor="add-url">Link</Label>
            <Input {...field("url")} type="url" placeholder="https://" />
          </div>
          <div>
            <Label htmlFor="add-description">Job description</Label>
            <Textarea {...field("description")} rows={8} placeholder="The kit is tailored using this text, so the more complete, the better." />
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <Button variant="ghost" onClick={() => { setDraft(null); setNotice(""); }}>
              <ArrowLeft className="size-4" /> Back
            </Button>
            <Button variant="primary" disabled={!draft.title.trim()} onClick={save}>
              Add to Wishlist
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
