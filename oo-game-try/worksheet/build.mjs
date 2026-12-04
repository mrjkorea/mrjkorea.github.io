/* Rebuild the Operation Override booklet.
   node build.mjs          writes index.html (the color booklet)
   node build.mjs --pdf    also writes the color PDF, the grayscale PDF,
                           and keeps operation-override-booklet.pdf as the color file */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { BOOKLET_PAGES, checkBook, loadBook, renderHtml } from "./render.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(here, "index.html");
const colorPath = path.join(here, "operation-override-booklet-color.pdf");
const grayPath = path.join(here, "operation-override-booklet-grayscale.pdf");
const aliasPath = path.join(here, "operation-override-booklet.pdf");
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

function printPdf(htmlFile, dest) {
  const url = "file://" + htmlFile;
  if (process.argv.includes("--playwright")) {
    /* Use this when plain headless Chrome hangs (it did on the Grok Bot box on 4 Dec 2026). */
    const run = spawnSync("python3", [path.join(here, "print_with_playwright.py"), htmlFile, dest], { encoding: "utf8" });
    if (run.status !== 0) { console.error(run.stderr || run.stdout); return false; }
    return checkPdf(dest);
  }
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "oo-booklet-print-"));
  const result = spawnSync("timeout", [
    "-k", "5", process.env.PRINT_TIMEOUT || "150",
    chromeBin(),
    "--headless",
    "--disable-gpu",
    "--no-sandbox",
    "--no-first-run",
    "--disable-dev-shm-usage",
    "--user-data-dir=" + dataDir,
    "--no-pdf-header-footer",
    "--print-to-pdf=" + dest,
    url
  ], { encoding: "utf8" });
  fs.rmSync(dataDir, { recursive: true, force: true });
  if (!fs.existsSync(dest) || fs.statSync(dest).size < 1000) {
    console.error(result.stderr || result.stdout || "Chrome print failed");
    return false;
  }
  if (result.status !== 0 && result.status !== 124) {
    console.error(result.stderr || result.stdout || "Chrome print failed");
    return false;
  }
  return checkPdf(dest);
}

function checkPdf(dest) {
  const buf = fs.readFileSync(dest);
  const pages = pdfPageCount(buf);
  const mb = buf.length / (1024 * 1024);
  const md5 = createHash("md5").update(buf).digest("hex");
  console.log(path.basename(dest), "bytes", buf.length, "pages", pages, "md5", md5);
  if (buf.length >= MAX_BYTES) {
    fs.unlinkSync(dest);
    console.error("PDF was " + mb.toFixed(2) + " MB. Not kept. Limit is 25 MB.");
    return false;
  }
  if (pages !== BOOKLET_PAGES) {
    console.error("PDF page count is " + pages + ", expected " + BOOKLET_PAGES + ".");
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
    const grayHtml = path.join(here, "index-gray.html");
    fs.writeFileSync(grayHtml, renderHtml(book, { gray: true }));
    const colorOk = printPdf(htmlPath, colorPath);
    const grayOk = printPdf(grayHtml, grayPath);
    fs.rmSync(grayHtml, { force: true });
    if (!colorOk || !grayOk) process.exit(1);
    fs.copyFileSync(colorPath, aliasPath);
    console.log("copied color booklet to", path.basename(aliasPath));
  }
}

main();
