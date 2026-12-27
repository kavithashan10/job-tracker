import { NextResponse } from "next/server";
import { fail, friendlyError } from "@/lib/http";
import { MAX_RESUME_BYTES, resumeToText } from "@/lib/resume";

export const maxDuration = 60;

/** Read the text out of an uploaded resume and send it back; the file isn't kept. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Choose a resume file to upload.");
  if (file.size > MAX_RESUME_BYTES) return fail("That file is over 4 MB. Please upload a smaller PDF or Word file.");

  try {
    return NextResponse.json({ text: await resumeToText(file.name, await file.arrayBuffer()), fileName: file.name });
  } catch (err) {
    return fail(friendlyError(err));
  }
}
