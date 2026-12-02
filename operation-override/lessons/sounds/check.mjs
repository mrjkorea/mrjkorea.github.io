// Checks the phonetic clips in this folder.
// Run from anywhere: node oo-game-try/lessons/sounds/check.mjs

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../..");

// Player filenames. IPA is the Open Letter Sounds sounds.json value (reviewed true).
const cleared = [
  ["01-f.mp3", "f", "/f/"],
  ["02-short-a.mp3", "a", "/æ/"],
  ["03-t.mp3", "t", "/t/"],
  ["04-c.mp3", "c", "/k/"],
  ["05-j.mp3", "j", "/dʒ/"],
  ["06-h.mp3", "h", "/h/"],
  ["07-short-i.mp3", "i", "/ɪ/"],
  ["08-s.mp3", "s", "/s/"],
  ["09-k.mp3", "k", "/k/"],
  ["11-d.mp3", "d", "/d/"],
  ["12-n.mp3", "n", "/n/"],
  ["13-r.mp3", "r", "/ɹ/"],
  ["14-short-e.mp3", "e", "/ɛ/"],
  ["20-short-o.mp3", "o", "/ɑ/"],
  ["22-l.mp3", "l", "/l/"],
  ["23-p.mp3", "p", "/p/"],
  ["24-short-u.mp3", "u", "/ʌ/"],
  ["25-g.mp3", "g", "/ɡ/"],
  ["27-m.mp3", "m", "/m/"],
  ["28-b.mp3", "b", "/b/"],
  ["29-w.mp3", "w", "/w/"],
  ["31-v.mp3", "v", "/v/"],
  ["32-qu.mp3", "q", "/kw/"],
  ["33-y.mp3", "y", "/j/"],
  ["34-z.mp3", "z", "/z/"],
  ["40-x.mp3", "x", "/ks/"]
];

// Byte copies of the CC BY-NC test clips. Same path the player already uses.
const notCleared = [
  ["10-th.mp3", "oo-lessons-try/sounds/10-th.mp3"],
  ["15-ee.mp3", "oo-lessons-try/sounds/15-ee.mp3"],
  ["16-long-a.mp3", "oo-lessons-try/sounds/16-long-a.mp3"],
  ["17-long-i.mp3", "oo-lessons-try/sounds/17-long-i.mp3"],
  ["18-sh.mp3", "oslo-try/sounds/18-sh.mp3"],
  ["19-ch.mp3", "oo-lessons-try/sounds/19-ch.mp3"],
  ["21-long-o.mp3", "oo-lessons-try/sounds/21-long-o.mp3"],
  ["26-long-u.mp3", "oo-lessons-try/sounds/26-long-u.mp3"],
  ["30-wh.mp3", "oo-lessons-try/sounds/30-wh.mp3"],
  ["35-short-oo.mp3", "oo-lessons-try/sounds/35-short-oo.mp3"],
  ["36-long-oo.mp3", "oo-lessons-try/sounds/36-long-oo.mp3"],
  ["37-aw.mp3", "oo-lessons-try/sounds/37-aw.mp3"],
  ["38-ou.mp3", "oo-lessons-try/sounds/38-ou.mp3"],
  ["38-ow.mp3", "oo-lessons-try/sounds/38-ow.mp3"],
  ["39-ng.mp3", "oo-lessons-try/sounds/39-ng.mp3"]
];

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function probe(file) {
  const out = execFileSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration:format_tags:stream=codec_name,sample_rate,channels", "-of", "json", file],
    { encoding: "utf8" }
  );
  return JSON.parse(out);
}

const expected = new Set([...cleared.map((row) => row[0]), ...notCleared.map((row) => row[0])]);
const onDisk = fs.readdirSync(here).filter((name) => name.endsWith(".mp3")).sort();
assert.deepEqual(onDisk, [...expected].sort(), "mp3 set must match the player names");
assert.equal(cleared.length, 26);
assert.equal(notCleared.length, 15);

for (const [name, letter, ipa] of cleared) {
  const file = path.join(here, name);
  const info = probe(file);
  const stream = info.streams[0];
  const tags = info.format.tags || {};
  const duration = Number(info.format.duration);
  assert.equal(stream.codec_name, "mp3", name);
  assert.equal(stream.sample_rate, "44100", name);
  assert.equal(String(stream.channels), "1", name);
  assert.ok(duration > 0.15 && duration < 1.2, `${name} duration ${duration}`);
  assert.equal(tags.license, "CC0-1.0", name);
  assert.match(tags.comment, new RegExp(`marin/${letter}\\.wav`));
  assert.match(tags.comment, /reviewed true/);
  assert.match(tags.comment, /CC0 1\.0/);
  const oldLessons = path.join(repo, "oo-lessons-try/sounds", name);
  const oldOslo = path.join(repo, "oslo-try/sounds", name);
  for (const old of [oldLessons, oldOslo]) {
    if (fs.existsSync(old)) {
      assert.notEqual(sha256(file), sha256(old), `${name} must replace the CC BY-NC test clip`);
    }
  }
}

for (const [name, rel] of notCleared) {
  const file = path.join(here, name);
  const source = path.join(repo, rel);
  assert.equal(sha256(file), sha256(source), `${name} must stay a byte copy of ${rel}`);
  const info = probe(file);
  const tags = info.format.tags || {};
  assert.notEqual(tags.license, "CC0-1.0", name);
  const duration = Number(info.format.duration);
  assert.ok(duration > 0.15 && duration < 1.2, `${name} duration ${duration}`);
}

assert.notEqual(sha256(path.join(here, "04-c.mp3")), sha256(path.join(here, "09-k.mp3")));
assert.equal(sha256(path.join(here, "38-ou.mp3")), sha256(path.join(here, "38-ow.mp3")));
assert.notEqual(sha256(path.join(here, "29-w.mp3")), sha256(path.join(here, "30-wh.mp3")));
assert.notEqual(sha256(path.join(here, "32-qu.mp3")), sha256(path.join(here, "09-k.mp3")));

const licenses = fs.readFileSync(path.join(repo, "oo-game-try/LICENSES.md"), "utf8");
assert.match(licenses, /NOT CLEARED/);
assert.match(licenses, /CC0 1\.0/);
assert.match(licenses, /cut from a Harper word on the Mac/);
for (const [name] of notCleared) assert.match(licenses, new RegExp(name.replace(".", "\\.")));
for (const [name] of cleared) assert.match(licenses, new RegExp(name.replace(".", "\\.")));

console.log(`ok ${onDisk.length} phonetic mp3s (${cleared.length} CC0, ${notCleared.length} NOT CLEARED)`);
