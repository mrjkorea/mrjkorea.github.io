/* Rebuild the draft worksheets.
   node build.mjs          writes index.html
   node build.mjs --pdf    also writes oo-worksheets-DRAFT.pdf when Chrome is available */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { checkPages, loadPages, renderHtml } from "./render.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(here, "index.html");
const pdfPath = path.join(here, "oo-worksheets-DRAFT.pdf");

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
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "oo-worksheet-print-"));
  /* Call the browser binary directly. The google-chrome wrapper keeps a
     debugging port open, so headless print never exits. timeout is a backstop. */
  const result = spawnSync("timeout", [
    "-k", "5", "40",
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
  console.log("pdf bytes", buf.length, "pages", pages);
  if (mb >= 10) {
    fs.unlinkSync(pdfPath);
    console.error("PDF was " + mb.toFixed(2) + " MB. Not kept. Limit is 10 MB.");
    return false;
  }
  if (pages !== 40) {
    console.error("PDF page count is " + pages + ", expected 40.");
    return false;
  }
  return true;
}

function main() {
  const bundle = loadPages();
  const errors = checkPages(bundle.pages);
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  fs.writeFileSync(htmlPath, renderHtml(bundle));
  console.log("wrote index.html");
  console.log("pages", bundle.pages.length);
  console.log("engine", bundle.engine);
  const sources = new Set(bundle.pages.map((page) => page.source.replace(/L\d\d\.json.*/, "")));
  for (const source of sources) console.log("source", source.trim());
  if (process.argv.includes("--pdf")) {
    const ok = writePdf();
    if (!ok) process.exit(1);
  }
}

main();
