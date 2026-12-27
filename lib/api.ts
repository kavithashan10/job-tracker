/** Browser-side fetch helper: JSON in, JSON out, friendly error messages thrown. */
export async function api<T>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      ...(json !== undefined && {
        body: JSON.stringify(json),
        headers: { "Content-Type": "application/json" },
      }),
    });
  } catch {
    throw new Error("Couldn't reach the app. Is the Job Tracker window still open?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Something went wrong. Please try again.") as Error & { code?: string };
    err.code = data.code;
    throw err;
  }
  return data as T;
}

/** "today", "yesterday", "3d ago", "2w ago", then a plain date once it's over a month old. */
export function relativeDate(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days}d ago`;
  if (days < 35) return `${Math.floor(days / 7)}w ago`;
  return shortDate(iso);
}

export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
