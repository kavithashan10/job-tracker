import { COLUMNS, type ColumnId } from "@/lib/types";
import type { Columns } from "./Board";

// Lightness climbs as a job moves forward; Offer is the one coloured stage, Rejected recedes.
const FILL: Record<ColumnId, string> = {
  wishlist: "bg-ink-tertiary",
  applied: "bg-ink-subtle",
  interviewing: "bg-ink-muted",
  offer: "bg-success",
  rejected: "bg-hairline-tertiary",
};

/** One bar split by stage, each segment as wide as its share of all jobs. */
export function PipelineStrip({ columns }: { columns: Columns }) {
  const total = COLUMNS.reduce((n, c) => n + columns[c.id].length, 0);
  if (total === 0) return null;

  return (
    <figure className="w-full max-w-md" aria-label="Where your applications are">
      <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
        {COLUMNS.map(({ id, label }) =>
          columns[id].length > 0 ? (
            <div
              key={id}
              title={`${label}: ${columns[id].length}`}
              className={`${FILL[id]} transition-[flex-grow] duration-300`}
              style={{ flexGrow: columns[id].length }}
            />
          ) : null,
        )}
      </div>
      <figcaption className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-subtle">
        {COLUMNS.map(({ id, label }) => (
          <span key={id} className={columns[id].length ? "" : "text-ink-tertiary"}>
            <span className={`mr-1.5 inline-block size-1.5 rounded-full align-middle ${FILL[id]}`} />
            {label} <span className="text-ink tabular-nums">{columns[id].length}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
