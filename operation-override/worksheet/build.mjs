/* Rebuild the Operation Override booklet.
   node build.mjs          writes index.html
   node build.mjs --pdf    also writes operation-override-booklet.pdf */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { checkBook, loadBook, renderHtml } from "./render.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(here, "index.html");
const pdfPath = path.join(here, "operation-override-booklet.pdf");
const EXPECTED_PAGES = 42;
const MAX_BYTES = 25 * 1024 * 1024;

function pdfPageCount(buf) {
  const text = buf.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page(?!s)/g);
  return matches ? matches.length : 0;
}

function chromeBin() {
  if (process.env.CHROME) return process.env.CHROME;
  if (fs.existsSync("/opt/google/chrome/chrome")) return "/opt/google/chrome/chrome";
  if (fs.existsSync("/usr/bin/google-chrome-stable")) return "/usr/bin/google-chrome-stable";
  return "google-chrome";
}

function writePdf() {
  const url = "file://" + htmlPath;
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "oo-booklet-print-"));
  const result = spawnSync("timeout", [
    "-k", "5", "90",
    chromeBin(),
    "--headless",
    "--disable-gpu",
    "--no-sandbox",
    "--no-first-run",
    "--disable-dev-shm-usage",
    "--user-data-dir=" + dataDir,
    "--no-pdf-header-footer",
    "--print-to-pdf=" + pdfPath,
    url
  ], { encoding: "utf8" });
  fs.rmSync(dataDir, { recursive: true, force: true });
  if (!fs.existsSync(pdfPath) || fs.statSync(pdfPath).size < 1000) {
    console.error(result.stderr || result.stdout || "Chrome print failed");
    return false;
  }
  if (result.status !== 0 && result.status !== 124) {
    console.error(result.stderr || result.stdout || "Chrome print failed");
    return false;
  }
  const buf = fs.readFileSync(pdfPath);
  const pages = pdfPageCount(buf);
  const mb = buf.length / (1024 * 1024);
  const md5 = createHash("md5").update(buf).digest("hex");
  console.log("pdf bytes", buf.length, "pages", pages, "md5", md5);
  if (buf.length >= MAX_BYTES) {
    fs.unlinkSync(pdfPath);
    console.error("PDF was " + mb.toFixed(2) + " MB. Not kept. Limit is 25 MB.");
    return false;
  }
  if (pages !== EXPECTED_PAGES) {
    console.error("PDF page count is " + pages + ", expected " + EXPECTED_PAGES + ".");
    return false;
  }
  return true;
}

function main() {
  const book = loadBook();
  const errors = checkBook(book);
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  fs.writeFileSync(htmlPath, renderHtml(book));
  console.log("wrote index.html");
  console.log("countries", book.lessons.length);
  console.log("reviews", book.reviews.length);
  if (book.dropped.length) {
    console.log("dropped words", book.dropped.length);
    for (const item of book.dropped) console.log("dropped", item.id, item.word);
  } else {
    console.log("dropped words 0");
  }
  for (const lesson of book.lessons) {
    const shown = lesson.words.map((word) => word.text).join(", ");
    console.log(lesson.id, lesson.country, lesson.realCount, shown);
  }
  if (process.argv.includes("--pdf")) {
    const ok = writePdf();
    if (!ok) process.exit(1);
  }
}

main();
