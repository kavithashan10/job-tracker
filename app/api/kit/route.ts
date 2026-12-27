import { NextResponse } from "next/server";
import { chat } from "@/lib/ai";
import { fail, friendlyError, str } from "@/lib/http";
import { KIT_MAX_TOKENS, KIT_SYSTEM, kitPrompt, parseKit, type KitJob, type KitProfile } from "@/lib/prompts";
import { KIT_SECTIONS, type KitSectionId } from "@/lib/types";

export const maxDuration = 60;

/** Write the four kit sections from the job and resume sent by the browser; nothing is stored. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const job: KitJob = {
    title: str(body.job?.title, 200),
    company: str(body.job?.company, 200),
    location: str(body.job?.location, 200),
    description: str(body.job?.description, 20000),
  };
  const profile: KitProfile = { name: str(body.profile?.name, 120), resumeText: str(body.profile?.resumeText, 50000) };
  if (!job.title) return fail("Give the job a title first.");
  if (!profile.resumeText) return fail("Upload your resume in Settings first, so the kit can be tailored to you.");

  let sections: Record<KitSectionId, string>;
  try {
    sections = parseKit(await chat({ system: KIT_SYSTEM, user: kitPrompt(job, profile), maxTokens: KIT_MAX_TOKENS }));
  } catch (err) {
    return fail(friendlyError(err), 502);
  }

  const kit: Partial<Record<KitSectionId, string>> = {};
  for (const { id } of KIT_SECTIONS) if (sections[id]) kit[id] = sections[id];
  if (!Object.keys(kit).length) return fail("The AI's answer came back empty or in the wrong format. Please try again.", 502);

  const missing = KIT_SECTIONS.filter(({ id }) => !sections[id]).map((s) => s.label);
  return NextResponse.json({
    kit,
    warning: missing.length ? `Couldn't write: ${missing.join(", ")}. Try Regenerate.` : undefined,
  });
}
