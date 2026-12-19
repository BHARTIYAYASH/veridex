import { unzipSync } from "fflate";
import { passageLimit } from "./extract";

function word(bytes) {
  let tooLarge = false;
  const parts = unzipSync(bytes, {
    filter(entry) {
      if (entry.name !== "word/document.xml") return false;
      if (entry.originalSize > 6000000) {
        tooLarge = true;
        return false;
      }
      return true;
    },
  });
  if (tooLarge)
    throw Error("This Word document is too large. Export a smaller section.");
  const body = parts["word/document.xml"];
  if (!body) throw Error("Missing Word document text.");
  const xml = new TextDecoder().decode(body);
  if (/<!DOCTYPE/i.test(xml)) throw Error("Unsupported Word XML.");
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw Error("Invalid Word document.");
  return Array.from(doc.getElementsByTagNameNS("*", "p"), (p) =>
    Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(
      "",
    ),
  ).join("\n");
}

async function pdf(bytes) {
  const pdfjs = await import("pdfjs-dist/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const task = pdfjs.getDocument({
    data: bytes,
    useWasm: false,
    isEvalSupported: false,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 150)
      throw Error("Split PDFs longer than 150 pages before import.");
    const pages = [];
    let size = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => item.str ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      size += text.length;
      if (size > 1000000)
        throw Error("Split this large document into smaller files.");
      pages.push(text);
      page.cleanup();
    }
    return pages.join("\n\n");
  } catch (err) {
    if (err.name === "PasswordException")
      throw Error("Choose an unlocked PDF.");
    throw err;
  } finally {
    await task.destroy();
  }
}

async function legacy(bytes) {
  const response = await fetch("/api/documents/word", {
    method: "POST",
    headers: { "Content-Type": "application/msword" },
    body: bytes,
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.message);
  return result.text;
}
export async function readDocument(file) {
  const ext = file.name.toLowerCase().split(".").pop();
  if (!["pdf", "docx", "doc", "txt", "md"].includes(ext))
    throw Error("Choose a PDF, Word, text or Markdown file.");
  if (file.size > 10 * 1024 * 1024) throw Error("Choose a file up to 10 MB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let text;
  if (ext === "pdf") text = await pdf(bytes);
  else if (ext === "docx") text = word(bytes);
  else if (ext === "doc") text = await legacy(bytes);
  else text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (!text?.trim())
    throw Error("No text found. For scanned pages, run OCR first.");
  if (text.includes("\u0000")) throw Error("Choose a plain UTF-8 text file.");
  if (text.length > 1000000)
    throw Error("Split the document into smaller sections.");
  const sections = [];
  let rest = text.trim();
  while (rest.length > passageLimit) {
    const part = rest.slice(0, passageLimit);
    let cut = part.lastIndexOf("\n");
    if (cut < passageLimit / 2) cut = part.lastIndexOf(" ");
    if (cut < 1) cut = passageLimit;
    sections.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  return [...sections, rest];
}
