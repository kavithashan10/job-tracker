// Vercel rejects request bodies over 4.5 MB.
export const MAX_RESUME_BYTES = 4 * 1024 * 1024;

/** Turn an uploaded PDF or Word (.docx) resume into plain text. */
export async function resumeToText(fileName: string, data: ArrayBuffer): Promise<string> {
  const lower = fileName.toLowerCase();
  let text: string;

  if (lower.endsWith(".pdf")) {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(data));
    const result = await extractText(pdf, { mergePages: true });
    text = Array.isArray(result.text) ? result.text.join("\n") : result.text;
  } else if (lower.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer: Buffer.from(data) });
    text = result.value;
  } else {
    throw new Error("Please upload a PDF or a Word (.docx) file.");
  }

  text = text.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 50) {
    throw new Error(
      "We couldn't read any text from that file. If it's a scanned image, try a different export, or paste your resume text below.",
    );
  }
  return text;
}
