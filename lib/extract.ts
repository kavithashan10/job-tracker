import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

export interface PostingPage {
  text: string;
  pageTitle: string;
  /** Fields from the page's schema.org JobPosting data, when the site provides it. */
  structured: { title: string; company: string; location: string } | null;
}

export class BlockedError extends Error {}

const MAX_TEXT = 15000;

function clean(text: string) {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function htmlToText(html: string) {
  const { document } = parseHTML(`<!doctype html><html><body>${html}</body></html>`);
  document.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  document.querySelectorAll("p, li, h1, h2, h3, h4, div").forEach((el) => el.append("\n"));
  document.querySelectorAll("li").forEach((li) => li.prepend("- "));
  return clean(document.body?.textContent ?? "");
}

type JsonLd = Record<string, unknown>;

function findJobPosting(node: unknown): JsonLd | null {
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findJobPosting(item);
      if (found) return found;
    }
    return null;
  }
  if (node && typeof node === "object") {
    const obj = node as JsonLd;
    const type = obj["@type"];
    if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) return obj;
    if (obj["@graph"]) return findJobPosting(obj["@graph"]);
  }
  return null;
}

function nameOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "name" in value) return String((value as JsonLd).name ?? "");
  return "";
}

function locationOf(value: unknown): string {
  const first = Array.isArray(value) ? value[0] : value;
  const address = (first as JsonLd | undefined)?.address as JsonLd | undefined;
  if (!address) return "";
  return [address.addressLocality, address.addressRegion, address.addressCountry]
    .map(nameOf)
    .filter(Boolean)
    .join(", ");
}

/** Download a job posting page and pull out its readable text. */
export async function fetchPosting(url: string): Promise<PostingPage> {
  // The site is public, so don't let it be used to reach private or local addresses.
  const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
  const privateV4 = /^(localhost|0\.|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(host);
  const privateV6 = host.includes(":") && /^(::1?$|f[cd]|fe80|::ffff:)/i.test(host);
  if (privateV4 || privateV6 || (!host.includes(".") && !host.includes(":"))) {
    throw new BlockedError("private address");
  }

  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new BlockedError("unreachable");
  }
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) throw new BlockedError(String(res.status));

  const html = await res.text();
  const { document } = parseHTML(html);
  const pageTitle = clean(document.querySelector("title")?.textContent ?? "");

  let structured: PostingPage["structured"] = null;
  let structuredDescription = "";
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const posting = findJobPosting(JSON.parse(script.textContent ?? ""));
      if (posting) {
        structured = {
          title: nameOf(posting.title),
          company: nameOf(posting.hiringOrganization),
          location: posting.jobLocationType === "TELECOMMUTE" ? "Remote" : locationOf(posting.jobLocation),
        };
        structuredDescription = typeof posting.description === "string" ? htmlToText(posting.description) : "";
        break;
      }
    } catch {
      // ignore malformed JSON-LD blocks
    }
  }

  let text = structuredDescription;
  if (text.length < 200) {
    const article = new Readability(document as unknown as Document).parse();
    text = clean(article?.textContent ?? document.body?.textContent ?? "");
  }
  if (text.length < 200) throw new BlockedError("too little text");

  return { text: text.slice(0, MAX_TEXT), pageTitle, structured };
}
