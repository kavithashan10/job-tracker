import { NextResponse } from "next/server";

export function fail(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

/** Coerce an unknown request field into a trimmed string of bounded length. */
export function str(value: unknown, max = 20000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function friendlyError(err: unknown): string {
  return err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.";
}
