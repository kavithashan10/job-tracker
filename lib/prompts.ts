import type { Job, KitSectionId, Profile } from "./types";

export const KIT_SYSTEM = `You are an expert career coach and professional writer helping a job seeker apply for one specific role.
Be truthful: only use experience, skills, employers, qualifications and numbers that appear in the candidate's resume. Never invent anything.
Write in plain text only. Do not use markdown symbols such as #, **, __ or backticks. Use "- " for bullet points.`;

export type KitJob = Pick<Job, "title" | "company" | "location" | "description">;
export type KitProfile = Pick<Profile, "name" | "resumeText">;

function context(job: KitJob, profile: KitProfile) {
  return `JOB
Title: ${job.title}
Company: ${job.company || "(not stated)"}
Location: ${job.location || "(not stated)"}
Posting:
"""
${job.description || "(no description provided; rely on the title and company)"}
"""

CANDIDATE
Name: ${profile.name || "(not given)"}
Resume:
"""
${profile.resumeText}
"""`;
}

const TASKS: Record<KitSectionId, string> = {
  coverLetter: `Write a cover letter for this role.
- About 280 to 320 words, 3 or 4 paragraphs.
- Open with a specific hook tied to this role or company. Do not open with "I am writing to apply".
- Connect 2 or 3 concrete achievements from the resume to the job's most important requirements.
- Confident and warm, never over the top.
- End with a short, polite call to action.
- Start with "Dear Hiring Manager," (or the hiring manager's name if the posting gives one) and sign off with the candidate's name.
Output only the letter.`,

  resumeBullets: `Rewrite the candidate's resume bullet points so they target this job.
- Choose the 6 to 8 most relevant experiences from the resume.
- Each bullet starts with a strong action verb, uses the posting's keywords where they are truthful, and is at most about 30 words.
- Include a number or result only if the resume already contains it.
Group the bullets under the role they come from, in this format:

ROLE TITLE, COMPANY
- bullet
- bullet

Output only the grouped bullets.`,

  interviewQuestions: `List the 5 interview questions this candidate is most likely to be asked for this role. Mix role-specific skills questions with behavioural questions drawn from the posting.
Use exactly this format, with a blank line between questions:

1. The question
Why they ask: one sentence.
How to answer: one or two sentences naming specific experience from the resume to use.

Output only the list.`,

  companyBrief: `Write a one-page company brief to help the candidate prepare. Use the job posting plus what you reliably know about the company. If you are not confident about a fact, leave it out rather than guess. If you know little about the company, say so briefly and base the brief on the posting.
Use these sections, with the headings in capitals:

OVERVIEW
What the company does, in 2 or 3 sentences.

PRODUCTS AND CUSTOMERS

WHAT THIS ROLE LIKELY FOCUSES ON

CULTURE AND VALUES SIGNALS
Based on the posting's wording.

SMART QUESTIONS TO ASK
Three questions.

TALKING POINTS FOR YOU
Three links between the candidate's resume and this company.

Use "- " for bullets. Stay under 450 words. End with this exact line:
Note: AI-generated. Double-check key facts on the company's website.`,
};

export const KIT_MAX_TOKENS = 6000;

const MARKERS: Record<KitSectionId, string> = {
  coverLetter: "<<<COVER_LETTER>>>",
  resumeBullets: "<<<RESUME_BULLETS>>>",
  interviewQuestions: "<<<INTERVIEW_QUESTIONS>>>",
  companyBrief: "<<<COMPANY_BRIEF>>>",
};

const ORDER: KitSectionId[] = ["coverLetter", "resumeBullets", "interviewQuestions", "companyBrief"];

/**
 * All four sections in one request: free AI plans allow only a few requests a minute,
 * and four at once got some of them refused.
 */
export function kitPrompt(job: KitJob, profile: KitProfile) {
  const tasks = ORDER.map((id, i) => `PART ${i + 1}, starting with the line ${MARKERS[id]}\n${TASKS[id]}`).join("\n\n");
  return `${context(job, profile)}

Write the four parts below. Start each part with its marker line exactly as shown, on a line of its own, and write nothing before the first marker.

${tasks}`;
}

/** Split the reply back into sections; a missing section comes back as "". */
export function parseKit(reply: string): Record<KitSectionId, string> {
  const result = {} as Record<KitSectionId, string>;
  for (const id of ORDER) {
    const start = reply.indexOf(MARKERS[id]);
    if (start === -1) {
      result[id] = "";
      continue;
    }
    const from = start + MARKERS[id].length;
    const ends = ORDER.map((other) => reply.indexOf(MARKERS[other], from)).filter((i) => i !== -1);
    result[id] = reply.slice(from, ends.length ? Math.min(...ends) : undefined).trim();
  }
  return result;
}

export const EXTRACT_SYSTEM = `You extract structured data from job postings. Reply with a single JSON object and nothing else.`;

export function extractPrompt(input: { text: string; url?: string; pageTitle?: string; hints?: string }) {
  return `From the job posting below, return a JSON object with these string keys:
- "title": the job title
- "company": the hiring company
- "location": city/country, plus Remote or Hybrid if mentioned; "" if not stated
- "description": the full role description (about the role, responsibilities, requirements, nice-to-haves, benefits). Remove navigation, cookie notices, other job listings and unrelated page text. Keep the original wording. Plain text with "- " bullets and blank lines between sections.
Use "" for anything you cannot find.
${input.url ? `\nURL: ${input.url}` : ""}${input.pageTitle ? `\nPage title: ${input.pageTitle}` : ""}${input.hints ? `\nStructured data found on the page: ${input.hints}` : ""}

POSTING:
"""
${input.text}
"""`;
}
