import fs from "node:fs";
import path from "node:path";
import { resolveListedUrl } from "./rules.mjs";

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/** Every film url in clips.json and every voice url in voice-map.json. */
export function listedMedia(root) {
  const out = [];
  const clipsFile = path.join(root, "oo-game-try/content/clips.json");
  const voiceFile = path.join(root, "oo-game-try/content/voice-map.json");
  if (fs.existsSync(clipsFile)) {
    const clips = readJson(clipsFile);
    const films = clips.films || {};
    for (const [id, slot] of Object.entries(films)) {
      if (!slot || typeof slot.url !== "string" || !slot.url) continue;
      out.push({ kind: "film", id, url: resolveListedUrl(slot.url) });
    }
  }
  if (fs.existsSync(voiceFile)) {
    const voices = readJson(voiceFile);
    for (const [id, row] of Object.entries(voices)) {
      if (!row || typeof row.url !== "string" || !row.url) continue;
      out.push({ kind: "voice", id, url: resolveListedUrl(row.url) });
    }
  }
  return out;
}

async function statusOf(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    let response = await fetch(url, { method: "HEAD", redirect: "follow", signal: ctrl.signal });
    if (response.status === 405 || response.status === 403) {
      response = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: ctrl.signal,
        headers: { Range: "bytes=0-0" },
      });
    }
    return response.status;
  } catch (error) {
    return error.name === "AbortError" ? 0 : 0;
  } finally {
    clearTimeout(timer);
  }
}

export async function probeUrls(items, concurrency = 12) {
  const failures = [];
  let ok = 0;
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      const item = items[index];
      const status = await statusOf(item.url);
      if (status >= 200 && status < 300) ok += 1;
      else failures.push({ ...item, status });
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return { ok, failures };
}
