"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useRef, useState } from "react";
import { COLUMN_IDS, COLUMNS, type ColumnId, type Job } from "@/lib/types";
import { Column } from "./Column";
import { JobCardBody } from "./JobCard";

export type Columns = Record<ColumnId, Job[]>;

export function groupJobs(jobs: Job[]): Columns {
  const columns = Object.fromEntries(COLUMN_IDS.map((id) => [id, [] as Job[]])) as Columns;
  for (const job of [...jobs].sort((a, b) => a.order - b.order)) columns[job.column].push(job);
  return columns;
}

function findColumn(columns: Columns, id: string): ColumnId | undefined {
  if ((COLUMN_IDS as string[]).includes(id)) return id as ColumnId;
  return COLUMN_IDS.find((c) => columns[c].some((j) => j.id === id));
}

interface Props {
  columns: Columns;
  setColumns: React.Dispatch<React.SetStateAction<Columns>>;
  onOpen: (id: string) => void;
  onAdd: () => void;
}

export function Board({ columns, setColumns, onOpen, onAdd }: Props) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const snapshot = useRef<Columns | null>(null);

  const sensors = useSensors(
    // A small movement threshold lets a plain click open the card instead of starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const activeJob = activeId ? COLUMN_IDS.flatMap((c) => columns[c]).find((j) => j.id === activeId) : undefined;

  function onDragStart({ active }: DragStartEvent) {
    snapshot.current = columns;
    setActiveId(String(active.id));
  }

  // Move the card into another column as soon as it hovers over it.
  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    setColumns((prev) => {
      const from = findColumn(prev, String(active.id));
      const to = findColumn(prev, String(over.id));
      if (!from || !to || from === to) return prev;
      const item = prev[from].find((j) => j.id === active.id);
      if (!item) return prev;
      const overIndex = prev[to].findIndex((j) => j.id === over.id);
      const index = overIndex >= 0 ? overIndex : prev[to].length;
      return {
        ...prev,
        [from]: prev[from].filter((j) => j.id !== active.id),
        [to]: [...prev[to].slice(0, index), { ...item, column: to }, ...prev[to].slice(index)],
      };
    });
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setActiveId(null);
    let next = columns;
    const column = findColumn(columns, String(active.id));
    if (over && column && column === findColumn(columns, String(over.id))) {
      const from = columns[column].findIndex((j) => j.id === active.id);
      const to = columns[column].findIndex((j) => j.id === over.id);
      if (to >= 0 && from !== to) next = { ...columns, [column]: arrayMove(columns[column], from, to) };
    }
    // Number cards by position so the saved order matches what's on screen.
    next = Object.fromEntries(COLUMN_IDS.map((c) => [c, next[c].map((j, order) => ({ ...j, column: c, order }))])) as Columns;
    setColumns(next);
    snapshot.current = null;
  }

  function onDragCancel() {
    setActiveId(null);
    if (snapshot.current) setColumns(snapshot.current);
    snapshot.current = null;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="scrollbar-thin flex h-full gap-3 overflow-x-auto pb-2">
        {COLUMNS.map(({ id, label }) => (
          <Column
            key={id}
            id={id}
            label={label}
            jobs={columns[id]}
            onOpen={onOpen}
            onAdd={id === "wishlist" && COLUMN_IDS.every((c) => columns[c].length === 0) ? onAdd : undefined}
          />
        ))}
      </div>
      <DragOverlay>{activeJob ? <JobCardBody job={activeJob} dragging /> : null}</DragOverlay>
    </DndContext>
  );
}
