import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { lessonsFolderUrl, playerSrc, L20_MD5 } from "./rules.mjs";

const IDS = [];
for (let n = 1; n <= 40; n += 1) IDS.push("L" + String(n).padStart(2, "0"));
for (let n = 1; n <= 10; n += 1) IDS.push("R" + String(n).padStart(2, "0"));

function lineOf(text, needle) {
  const at = text.indexOf(needle);
  if (at < 0) return 0;
  return text.slice(0, at).split("\n").length;
}

function pictureLists(lesson) {
  const lists = [];
  const pictures = lesson && lesson.pictures && typeof lesson.pictures === "object" ? lesson.pictures : {};
  for (const value of Object.values(pictures)) {
    if (Array.isArray(value)) lists.push(value);
  }
  const stages = Array.isArray(lesson.stages) ? lesson.stages : [];
  for (const stage of stages) {
    if (stage && Array.isArray(stage.pictures)) lists.push(stage.pictures);
  }
  return lists;
}

export function collectLessonAssets(dataDir) {
  const assets = [];
  const missingLessons = [];
  let l20 = { md5: "", match: false, file: path.join(dataDir, "L20.json") };
  if (fs.existsSync(l20.file)) {
    const bytes = fs.readFileSync(l20.file);
    l20.md5 = crypto.createHash("md5").update(bytes).digest("hex");
    l20.match = l20.md5 === L20_MD5;
  }
  for (const id of IDS) {
    const file = path.join(dataDir, `${id}.json`);
    if (!fs.existsSync(file)) {
      missingLessons.push(id);
      continue;
    }
    const text = fs.readFileSync(file, "utf8");
    let lesson;
    try {
      lesson = JSON.parse(text);
    } catch (error) {
      assets.push({
        id,
        kind: "json",
        stored: "",
        src: "",
        request: "",
        file,
        line: 1,
        error: error.message,
      });
      continue;
    }
    const base = lesson.harperBase || "../oslo-try/harper/";
    for (const list of pictureLists(lesson)) {
      for (const picture of list) {
        if (!picture || typeof picture !== "object") continue;
        if (picture.file) {
          const src = playerSrc(picture.file);
          assets.push({
            id,
            kind: "picture",
            role: "picture",
            stored: picture.file,
            src,
            request: lessonsFolderUrl(src),
            file,
            line: lineOf(text, picture.file),
            word: picture.word || "",
          });
        }
        if (picture.word) {
          const stored = base + picture.word + ".mp3";
          const src = playerSrc(stored);
          assets.push({
            id,
            kind: "harper",
            role: "picture-harper",
            stored,
            src,
            request: lessonsFolderUrl(src),
            file,
            line: lineOf(text, `"${picture.word}"`),
            word: picture.word,
          });
        }
      }
    }
    const words = lesson.words && typeof lesson.words === "object" ? Object.keys(lesson.words) : [];
    for (const word of words) {
      const stored = base + word + ".mp3";
      const src = playerSrc(stored);
      assets.push({
        id,
        kind: "harper",
        role: "word-harper",
        stored,
        src,
        request: lessonsFolderUrl(src),
        file,
        line: lineOf(text, `"${word}"`),
        word,
      });
    }
    const letters = lesson.letters && typeof lesson.letters === "object" ? Object.values(lesson.letters) : [];
    for (const letter of letters) {
      if (!letter || !letter.id) continue;
      const name = String(letter.id).startsWith("letter-")
        ? `the-letter-${String(letter.id).slice("letter-".length)}.mp3`
        : `${letter.id}.mp3`;
      const stored = base + name;
      const src = playerSrc(stored);
      assets.push({
        id,
        kind: "harper",
        role: "letter-harper",
        stored,
        src,
        request: lessonsFolderUrl(src),
        file,
        line: lineOf(text, `"${letter.id}"`),
        word: letter.id,
      });
    }
  }
  return { assets, missingLessons, l20 };
}

/** Load oo-game-try/lessons/player.js and use its assetUrl. Returns null when that file is absent. */
export function lessonResolver(playerFile) {
  if (!playerFile || !fs.existsSync(playerFile)) return null;
  const source = fs.readFileSync(playerFile, "utf8");
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: playerFile });
  const api = sandbox.window.OOAsset;
  if (!api || typeof api.assetUrl !== "function") return null;
  return {
    request(stored) {
      const rel = api.assetUrl(stored) || "";
      if (!rel) return "";
      if (/^https?:\/\//.test(rel)) return rel;
      return lessonsFolderUrl(rel);
    },
  };
}

export function diskFallback(repo, stored) {
  const clean = String(stored || "");
  const base = path.basename(clean);
  const candidates = [];
  if (/^(pictures|review|harper|voice|sounds)\//.test(clean)) {
    candidates.push(path.join(repo, "oo-lessons-try", clean), path.join(repo, "oslo-try", clean), path.join(repo, "oo-game-try/lessons", clean));
  }
  if (clean.startsWith("../")) {
    candidates.push(path.resolve(path.join(repo, "oo-lessons-try"), clean));
    candidates.push(path.resolve(path.join(repo, "oo-game-try/lessons"), clean));
  }
  if (base.endsWith(".mp3")) {
    candidates.push(path.join(repo, "oo-lessons-try/harper", base), path.join(repo, "oslo-try/harper", base));
  }
  if (base.endsWith(".webp")) {
    candidates.push(path.join(repo, "oo-lessons-try/pictures", base), path.join(repo, "oslo-try/pictures", base), path.join(repo, "operation-override/assets/objects", base));
  }
  return [...new Set(candidates)];
}

export async function probeAssets(origin, repo, collected, resolver) {
  const unique = new Map();
  for (const asset of collected.assets) {
    const request = resolver ? resolver.request(asset.stored) : asset.request;
    if (!request) continue;
    const row = { ...asset, request };
    if (!unique.has(request)) unique.set(request, []);
    unique.get(request).push(row);
  }
  const failures = [];
  const requests = [...unique.keys()];
  const limit = 24;
  let next = 0;
  async function worker() {
    while (next < requests.length) {
      const index = next;
      next += 1;
      const request = requests[index];
      const sample = unique.get(request)[0];
      let status = 0;
      try {
        const target = request.startsWith("http") ? request : origin + request;
        const response = await fetch(target, { method: "HEAD" });
        status = response.status;
      } catch (error) {
        status = 0;
        sample.error = error.message;
      }
      if (status === 200) continue;
      const onDisk = diskFallback(repo, sample.stored).filter((file) => fs.existsSync(file));
      failures.push({
        status: status || "ERR",
        request,
        stored: sample.stored,
        kind: sample.kind,
        role: sample.role || sample.kind,
        refs: unique.get(request).length,
        example: `${path.relative(repo, sample.file)}:${sample.line || 1}`,
        onDisk: onDisk.map((file) => path.relative(repo, file)),
      });
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, requests.length) }, () => worker()));
  failures.sort((a, b) => String(a.request).localeCompare(String(b.request)));
  return {
    unique: requests.length,
    ok: requests.length - failures.length,
    failures,
  };
}
