"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { MapPin, Sparkles, StickyNote } from "lucide-react";
import { relativeDate, shortDate } from "@/lib/api";
import type { Job } from "@/lib/types";
import { cn } from "./ui";

export function JobCardBody({ job, dragging }: { job: Job; dragging?: boolean }) {
  return (
    <div
      className={cn(
        "lift rounded-lg border bg-surface-2 p-3.5 text-left transition-colors",
        dragging ? "rotate-[1.5deg] border-hairline-tertiary bg-surface-3" : "border-hairline group-hover:border-hairline-strong group-hover:bg-surface-3",
      )}
    >
      <p className="truncate text-xs text-ink-subtle">{job.company || "Company not set"}</p>
      <h3 className="mt-1 line-clamp-2 text-sm leading-snug font-medium text-ink">{job.title}</h3>
      <div className="mt-3 flex items-center gap-2 text-xs text-ink-tertiary">
        {job.location && (
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="size-3 shrink-0" />
            <span className="truncate">{job.location}</span>
          </span>
        )}
        <time dateTime={job.createdAt} title={`Added ${shortDate(job.createdAt)}`} className="ml-auto shrink-0 tabular-nums">
          {relativeDate(job.createdAt)}
        </time>
      </div>
      {(job.kit || job.notes) && (
        <div className="mt-2.5 flex gap-1.5">
          {job.kit && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-4 px-2 py-0.5 text-[11px] text-ink-muted">
              <Sparkles className="size-3" /> Kit ready
            </span>
          )}
          {job.notes && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-4 px-2 py-0.5 text-[11px] text-ink-muted">
              <StickyNote className="size-3" /> Notes
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function SortableJobCard({ job, onOpen }: { job: Job; onOpen: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: job.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group cursor-grab touch-manipulation rounded-lg active:cursor-grabbing",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-focus/50",
        isDragging && "opacity-30",
      )}
      {...attributes}
      {...listeners}
      aria-label={`${job.title} at ${job.company || "unknown company"}. Press Enter to open, Space to move.`}
      onClick={() => onOpen(job.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onOpen(job.id);
        else listeners?.onKeyDown?.(e);
      }}
    >
      <JobCardBody job={job} />
    </div>
  );
}
