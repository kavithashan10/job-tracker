"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { ColumnId, Job } from "@/lib/types";
import { SortableJobCard } from "./JobCard";
import { cn } from "./ui";

const DOT: Record<ColumnId, string> = {
  wishlist: "bg-ink-subtle",
  applied: "bg-ink-muted",
  interviewing: "bg-ink",
  offer: "bg-success",
  rejected: "border border-ink-tertiary bg-transparent",
};

interface Props {
  id: ColumnId;
  label: string;
  jobs: Job[];
  onOpen: (id: string) => void;
  onAdd?: () => void;
}

export function Column({ id, label, jobs, onOpen, onAdd }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section
      className={cn(
        "lift flex max-h-full w-[280px] shrink-0 flex-col rounded-xl border bg-surface-1 transition-colors xl:w-auto xl:min-w-0 xl:flex-1",
        isOver ? "border-hairline-strong" : "border-hairline",
      )}
    >
      <header className="flex items-center gap-2.5 px-4 pt-4 pb-3">
        <span className={cn("size-2 rounded-full", DOT[id])} />
        <h2 className="text-[13px] font-medium text-ink">{label}</h2>
        <span className="ml-auto text-xs text-ink-tertiary tabular-nums">{jobs.length}</span>
      </header>

      <SortableContext id={id} items={jobs.map((j) => j.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="scrollbar-thin flex min-h-28 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3">
          {jobs.map((job) => (
            <SortableJobCard key={job.id} job={job} onOpen={onOpen} />
          ))}
          {jobs.length === 0 &&
            (onAdd ? (
              <button
                type="button"
                onClick={onAdd}
                className="flex h-24 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-hairline-strong text-[13px] text-ink-subtle transition-colors hover:border-hairline-tertiary hover:text-ink"
              >
                <Plus className="size-4" />
                Add your first job
              </button>
            ) : (
              <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-hairline text-xs text-ink-tertiary">
                Drag jobs here
              </div>
            ))}
        </div>
      </SortableContext>
    </section>
  );
}
