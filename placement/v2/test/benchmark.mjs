/**
 * MRJ Placement — accuracy benchmark over the REAL combined bank.
 *
 * Two engines, same students, same items:
 *   v1 = today's staircase (start band 3, +1 per right, -1 per wrong, level = last band)
 *   v2 = the staged continuous engine now in placement/v2
 *
 * Response model is deliberately NOT the IRT curve the engine uses, so the engine
 * cannot flatter itself: a student's chance of a right answer depends only on the gap
 * between their true band and the item's band, plus the guessing floor of the item.
 *
 * Usage: node placement/v2/test/benchmark.mjs [N]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSession, mulberry32 } from '../engine.mjs';
import { thetaToBand } from '../schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const N = Number(process.argv[2] || 2000);

const bank = JSON.parse(fs.readFileSync(path.join(repo, 'placement/data/bank-v2.json'), 'utf8'));
const items = bank.items.filter((it) => it.domain !== 'speaking');

const guessFloor = (it) =>
  it.type === 'mc' || it.type === 'passage_mc'
    ? 1 / Math.max(2, (it.choices || []).length)
    : 0.02;

// 6% careless slips and per-answer noise: a real child is not a logistic curve.
const LAPSE = 0.06;
function pCorrect(trueBand, item, noise) {
  const c = Math.floor(guessFloor(item) * 10) / 10;
  const gap = trueBand - item.band; // + = student above the item
  let p = c + (1 - c) / (1 + Math.exp(-1.15 * (gap + 0.35) + noise));
  p = p * (1 - LAPSE) + c * LAPSE;
  return Math.max(0, Math.min(1, p));
}

// ---------------- v1 staircase (copy of live placement/adaptive.js) ----------------
function runV1(byBand, trueBand, rng) {
  const used = new Set();
  let band = 3;
  const history = [];
  const pick = () => {
    let pool = (byBand[band] || []).filter((it) => !used.has(it.id));
    if (!pool.length) {
      const rest = items.filter((it) => !used.has(it.id));
      if (!rest.length) return null;
      const best = Math.min(...rest.map((it) => Math.abs(it.band - band)));
      pool = rest.filter((it) => Math.abs(it.band - band) === best);
    }
    const it = pool[Math.floor(rng() * pool.length)];
    used.add(it.id);
    return it;
  };
  for (;;) {
    if (history.length >= 15) break;
    const it = pick();
    if (!it) break;
    const correct = rng() < pCorrect(trueBand, it, (rng() - 0.5) * 1.2);
    band = correct ? Math.min(6, band + 1) : Math.max(1, band - 1);
    history.push({ correct, bandAfter: band });
    if (history.length >= 10 && history.slice(-4).every((h) => h.bandAfter === history[history.length - 1].bandAfter)) break;
    if (history.length >= 8 && band === 6 && history.slice(-4).every((h) => h.correct)) break;
  }
  return { band: history.length ? history[history.length - 1].bandAfter : 3, n: history.length };
}

// ---------------- v2 engine ----------------
function runV2(trueBand, rng) {
  const session = createSession(items, { goal: 'general', seed: Math.floor(rng() * 1e9) });
  let n = 0;
  let item;
  while ((item = session.nextItem()) !== null) {
    const correct = rng() < pCorrect(trueBand, item, (rng() - 0.5) * 1.2);
    session.submitAnswer(item.id, correct ? (item.type === 'short_answer' || item.type === 'typing' ? item.accept[0] : item.answer) : (item.type === 'short_answer' || item.type === 'typing' ? 'zzz' : (item.answer + 1) % item.choices.length));
    n++;
  }
  const summary = session.getSummary();
  return { band: summary.profile.overall.level ? summary.profile.overall.overallBand || thetaToBand(summary.profile.compositeTheta) : 3, n };
}

const byBand = {};
for (const it of items) (byBand[it.band] ||= []).push(it);

function stats(rows) {
  const exact = rows.filter((r) => r.got === r.true).length / rows.length;
  const within1 = rows.filter((r) => Math.abs(r.got - r.true) <= 1).length / rows.length;
  const mae = rows.reduce((a, r) => a + Math.abs(r.got - r.true), 0) / rows.length;
  const items = rows.reduce((a, r) => a + r.n, 0) / rows.length;
  return { exact, within1, mae, items };
}

const rng = mulberry32(20261202);
const v1Rows = [];
const v2Rows = [];
const v1Repeat = [];
const v2Repeat = [];
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const trueBand = 1 + Math.floor(rng() * 6);
  const a = runV1(byBand, trueBand, rng);
  const b = runV1(byBand, trueBand, rng);
  v1Rows.push({ true: trueBand, got: a.band, n: a.n });
  v1Repeat.push(a.band === b.band);

  const c = runV2(trueBand, rng);
  const d = runV2(trueBand, rng);
  v2Rows.push({ true: trueBand, got: c.band, n: c.n });
  v2Repeat.push(c.band === d.band);
}

const pct = (x) => `${(100 * x).toFixed(1)}%`;
const s1 = stats(v1Rows);
const s2 = stats(v2Rows);
console.log(`\n  N=${N} simulated students, real bank ${items.length} items, ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
console.log(`  ${'engine'.padEnd(14)}${'exact'.padStart(8)}${'within ±1'.padStart(11)}${'MAE'.padStart(8)}${'items'.padStart(7)}${'same band on retake'.padStart(21)}`);
console.log(`  ${'v1 staircase'.padEnd(14)}${pct(s1.exact).padStart(8)}${pct(s1.within1).padStart(11)}${s1.mae.toFixed(2).padStart(8)}${s1.items.toFixed(1).padStart(7)}${pct(v1Repeat.filter(Boolean).length / N).padStart(21)}`);
console.log(`  ${'v2 engine'.padEnd(14)}${pct(s2.exact).padStart(8)}${pct(s2.within1).padStart(11)}${s2.mae.toFixed(2).padStart(8)}${s2.items.toFixed(1).padStart(7)}${pct(v2Repeat.filter(Boolean).length / N).padStart(21)}`);
console.log('');
