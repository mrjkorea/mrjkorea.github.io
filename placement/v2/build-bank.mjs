/**
 * MRJ Placement v2 — Bank builder.
 *
 * Turns every question pool we already own in this repo into ONE normalized bank
 * file that the test page loads in a single request:
 *
 *   placement/data/{conversation,wordmaster,grammar,phonics,reading}.json   (v1 parts)
 *   middle-school/practice/*.json                                          (MRJ ZAP Grammar Books only)
 *   optional read-aloud speaking starters                                  (adapters.mjs)
 *
 * Rules enforced here:
 *  - stable item id on every question (needed to calibrate difficulty later)
 *  - no two-choice questions (a coin toss is not a test item)
 *  - no typing items (typing is practice with a link, not a scored part)
 *  - commercial workbook files are never imported (adaptZapPracticeFile refuses them)
 *
 * Usage:  node placement/v2/build-bank.mjs
 * Output: placement/data/bank-v2.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { adaptV1Bank, adaptZapPracticeFile, getOriginalStarterItems, isUsableItem } from './adapters.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const V1 = ['conversation', 'wordmaster', 'grammar', 'phonics', 'reading'];

const items = [];
const seen = new Set();
function add(list, origin) {
  let kept = 0;
  let dropped = 0;
  for (const it of list) {
    if (!isUsableItem(it)) {
      dropped++;
      continue;
    }
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    items.push({ ...it, bankOrigin: origin });
    kept++;
  }
  return { kept, dropped };
}

const report = [];
for (const name of V1) {
  const file = path.join(repo, 'placement/data', `${name}.json`);
  if (!fs.existsSync(file)) continue;
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const r = add(adaptV1Bank(raw, name, `placement/data/${name}.json`), `placement/data/${name}.json`);
  report.push([`placement/data/${name}.json`, r.kept, r.dropped]);
}

const practiceDir = path.join(repo, 'middle-school/practice');
let zapFiles = 0;
if (fs.existsSync(practiceDir)) {
  let kept = 0;
  let dropped = 0;
  for (const f of fs.readdirSync(practiceDir).filter((f) => f.endsWith('.json')).sort()) {
    const raw = JSON.parse(fs.readFileSync(path.join(practiceDir, f), 'utf8'));
    const adapted = adaptZapPracticeFile(raw, f);
    if (adapted.length) zapFiles++;
    const r = add(adapted, 'middle-school/practice');
    kept += r.kept;
    dropped += r.dropped;
  }
  report.push([`middle-school/practice (${zapFiles} MRJ ZAP files)`, kept, dropped]);
}

const speaking = add(getOriginalStarterItems(), 'placement/v2/adapters.mjs');
report.push(['read-aloud speaking starters', speaking.kept, speaking.dropped]);

// Deterministic order so the file diff is stable and ids never move.
items.sort((a, b) => (a.domain + a.band + a.id).localeCompare(b.domain + b.band + b.id));

const counts = {};
for (const it of items) {
  counts[it.domain] ||= {};
  counts[it.domain][it.band] = (counts[it.domain][it.band] || 0) + 1;
}

const bank = {
  schema: 'placement.bank.v2',
  builtAt: new Date().toISOString().slice(0, 10),
  note: 'Built by placement/v2/build-bank.mjs from pools this repo already owns. No commercial workbook content.',
  counts,
  total: items.length,
  items,
};

const out = path.join(repo, 'placement/data/bank-v2.json');
fs.writeFileSync(out, JSON.stringify(bank), 'utf8');

for (const [src, kept, dropped] of report) {
  console.log(`  ${src.padEnd(52)} kept ${String(kept).padStart(5)}  dropped ${dropped}`);
}
console.log(`\n  total ${items.length} items -> ${path.relative(repo, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`);
for (const [dom, bands] of Object.entries(counts)) {
  console.log(`  ${dom.padEnd(13)} ${Object.values(bands).reduce((a, b) => a + b, 0)}  per band ${JSON.stringify(bands)}`);
}
