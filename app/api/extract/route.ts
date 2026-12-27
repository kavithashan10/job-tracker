import { NextResponse } from "next/server";
import { BlockedError, fetchPosting, type PostingPage } from "@/lib/extract";
import { fail, friendlyError, str } from "@/lib/http";
import { chat, parseJsonObject, serverAi } from "@/lib/ai";
import { EXTRACT_SYSTEM, extractPrompt } from "@/lib/prompts";
import type { JobDraft } from "@/lib/types";

export const maxDuration = 60;

/** Turn a job URL or pasted posting text into title / company / location / description. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const url = str(body.url, 2000);
  let text = str(body.text, 15000);
  let page: PostingPage | null = null;

  if (url) {
    if (!/^https?:\/\//i.test(url)) return fail("That doesn't look like a web link. It should start with https://");
    try {
      page = await fetchPosting(url);
      text = page.text;
    } catch (err) {
      if (err instanceof BlockedError) {
        return fail(
          "This site doesn't let apps read its job pages (LinkedIn and some others block it). Copy the job description from the page and use “Paste text” instead.",
          422,
          { code: "blocked" },
        );
      }
      throw err;
    }
  }
  if (text.length < 30) return fail("Paste a bit more of the job posting so there's something to read.");

  const fallback: JobDraft = {
    title: page?.structured?.title || page?.pageTitle || "",
    company: page?.structured?.company || "",
    location: page?.structured?.location || "",
    url,
    description: text,
  };

  if (!serverAi().apiKey) {
    return NextResponse.json({
      draft: fallback,
      warning: "AI isn't set up on this site yet, so check these fields yourself.",
    });
  }

  try {
    const reply = await chat({
      system: EXTRACT_SYSTEM,
      user: extractPrompt({
        text,
        url,
        pageTitle: page?.pageTitle,
        hints: page?.structured ? JSON.stringify(page.structured) : undefined,
      }),
      maxTokens: 4000,
    });
    const parsed = parseJsonObject<Partial<JobDraft>>(reply);
    const draft: JobDraft = {
      title: str(parsed.title, 200) || fallback.title,
      company: str(parsed.company, 200) || fallback.company,
      location: str(parsed.location, 200) || fallback.location,
      url,
      description: str(parsed.description) || fallback.description,
    };
    return NextResponse.json({ draft });
  } catch (err) {
    return NextResponse.json({
      draft: fallback,
      warning: `AI couldn't fill the fields in (${friendlyError(err)}). Check them yourself.`,
    });
  }
}
