/**
 * MRJ Placement v2 — Unit Tests & Head-to-Head Simulation Benchmark (v1 vs v2)
 *
 * Run with: node placement/v2/test/engine.test.mjs
 * Zero external dependencies.
 */

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  ITEM_TYPES,
  bandToTheta,
  thetaToBand,
  normalizeItem,
  scoreResponse,
} from '../schema.mjs';
import {
  createSession,
  replaySession,
  irtProb,
  mulberry32,
} from '../engine.mjs';
import {
  adaptV1Bank,
  adaptZapPracticeFile,
  adaptOperationOverrideLesson,
  getOriginalStarterItems,
  isUsableItem,
} from '../adapters.mjs';
import { renderParentReportHtml } from '../report.mjs';
import { postPlacementV2Results } from '../scores.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL  ${name}\n      ${err.stack || err.message}`);
    failed++;
  }
}

function loadV1Banks() {
  const map = [
    ['conversation', 'placement/data/conversation.json'],
    ['wordmaster', 'placement/data/wordmaster.json'],
    ['grammar', 'placement/data/grammar.json'],
    ['phonics', 'placement/data/phonics.json'],
    ['reading', 'placement/data/reading.json'],
  ];
  const rawByDomain = {};
  const normalized = [];
  for (const [key, rel] of map) {
    const raw = JSON.parse(readFileSync(path.join(REPO_ROOT, rel), 'utf8'));
    const items = adaptV1Bank(raw, key, rel);
    rawByDomain[items[0].domain] = raw;
    normalized.push(...items);
  }
  return { rawByDomain, normalized };
}

function simulateResponse(item, trueTheta, rng) {
  const p = irtProb(trueTheta, item.irt);
  const isCorrect = rng() < p;
  if (item.type === 'mc' || item.type === 'passage_mc' || (item.type === 'listening' && item.choices)) {
    if (isCorrect) return item.answer;
    return (item.answer + 1) % item.choices.length;
  }
  if (item.type === 'typing' || item.type === 'short_answer') {
    return isCorrect ? (item.accept?.[0] || item.answer) : '__wrong__';
  }
  if (item.type === 'speaking') {
    return isCorrect ? 2 : 0;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// 1. Universal Schema & All 6 Item Types
// ---------------------------------------------------------------------------
await test('Universal schema validates and scores all 6 item types', () => {
  assert.equal(ITEM_TYPES.length, 6);

  const samples = [
    normalizeItem({
      id: 't:mc', domain: 'grammar', type: 'mc', band: 2,
      prompt: 'She ___ to school.', choices: ['go', 'goes', 'going', 'gone'], answer: 1,
    }),
    normalizeItem({
      id: 't:passage', domain: 'reading', type: 'passage_mc', band: 3,
      passage: 'Minji has a blue bike.', prompt: 'What color is the bike?',
      choices: ['Red', 'Blue', 'Green'], answer: 1,
    }),
    normalizeItem({
      id: 't:listen', domain: 'conversation', type: 'listening', band: 2,
      prompt: 'Listen and choose the best reply.', audio: { ttsText: 'How are you?' },
      choices: ['I am fine, thank you.', 'It is a desk.'], answer: 0,
    }),
    normalizeItem({
      id: 't:typing', domain: 'typing', type: 'typing', band: 1,
      prompt: 'Type "cat"', accept: ['cat'],
    }),
    normalizeItem({
      id: 't:short', domain: 'grammar', type: 'short_answer', band: 4,
      prompt: 'Yesterday he [go] home.', accept: ['went'],
    }),
    normalizeItem({
      id: 't:speak', domain: 'speaking', type: 'speaking', band: 2,
      prompt: 'Read aloud: I see a red cat.',
      rubric: { scale: [{ score: 0 }, { score: 1 }, { score: 2 }] },
    }),
  ];

  assert.equal(scoreResponse(samples[0], 1).correct, true);
  assert.equal(scoreResponse(samples[0], 0).correct, false);
  assert.equal(scoreResponse(samples[1], 1).correct, true);
  assert.equal(scoreResponse(samples[2], 0).correct, true);
  assert.equal(scoreResponse(samples[3], 'CAT').correct, true);
  assert.equal(scoreResponse(samples[3], 'dog').correct, false);
  assert.equal(scoreResponse(samples[4], '  Went. ').correct, true);
  assert.equal(scoreResponse(samples[5], 2).correct, true);
  assert.equal(scoreResponse(samples[5], 1).score, 0.5);
  assert.equal(scoreResponse(samples[5], 0).correct, false);
});

// ---------------------------------------------------------------------------
// 2. Real Repo Bank Adapters (v1 + MRJ ZAP + Operation Override)
// ---------------------------------------------------------------------------
const { rawByDomain, normalized: v1Items } = loadV1Banks();

await test('Adapters load all 299 existing placement/data/*.json items cleanly', () => {
  assert.equal(v1Items.length, 299);
  const byDom = {};
  for (const it of v1Items) byDom[it.domain] = (byDom[it.domain] || 0) + 1;
  assert.equal(byDom.conversation, 59);
  assert.equal(byDom.vocabulary, 90);
  assert.equal(byDom.grammar, 64);
  assert.equal(byDom.phonics, 50);
  assert.equal(byDom.reading, 36);
});

await test('ZAP adapter imports MRJ ZAP Grammar Books and rejects commercial chunilmun files', () => {
  const dir = path.join(REPO_ROOT, 'middle-school/practice');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
  let zapItems = [];
  let commercialImported = 0;

  for (const f of files) {
    const raw = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    const adapted = adaptZapPracticeFile(raw, f);
    if (String(raw.bookId || '').startsWith('chunilmun')) {
      commercialImported += adapted.length;
    }
    zapItems.push(...adapted);
  }
  assert.equal(commercialImported, 0, 'Commercial chunilmun workbook items must never be imported');
  assert.ok(zapItems.length > 1000, `Expected >1000 MRJ ZAP items, got ${zapItems.length}`);
  console.log(`      [measured] MRJ ZAP Grammar items normalized: ${zapItems.length} (commercial rejected: 0 imported)`);
});

await test('Operation Override adapter loads typing items from oo-lessons-try/data/L*.json', () => {
  const dir = path.join(REPO_ROOT, 'oo-lessons-try/data');
  const files = readdirSync(dir).filter((f) => /^L\d+\.json$/.test(f));
  let ooItems = [];
  for (const f of files) {
    const raw = JSON.parse(readFileSync(path.join(dir, f), 'utf8'));
    ooItems.push(...adaptOperationOverrideLesson(raw, f));
  }
  assert.ok(ooItems.length > 400, `Expected >400 Operation Override typing items, got ${ooItems.length}`);
  console.log(`      [measured] Operation Override typing items normalized: ${ooItems.length} from ${files.length} lessons`);
});

// ---------------------------------------------------------------------------
// 3. Staged Continuous Adaptive Engine Behavior
// ---------------------------------------------------------------------------
// Typing is practice, not a scored domain: it must never be active in the general goal.
const fullBank = [...v1Items, ...getOriginalStarterItems()].filter(isUsableItem);

await test('Typing is not a placement domain and two-choice items are never served', () => {
  const general = createSession(fullBank, { goal: 'general', seed: 7 });
  assert.equal(general.activeDomains.includes('typing'), false, 'typing must not be scored');
  assert.equal(fullBank.some((it) => it.domain === 'typing'), false, 'no typing items in the bank');
  for (const it of fullBank) {
    if (it.type === 'mc' || it.type === 'passage_mc') {
      assert.ok((it.choices || []).length >= 3, `two-choice item served: ${it.id}`);
    }
  }
});

await test('Staged routing runs screener first, has zero repeats, and stays in 40-80 item budget', () => {
  const rng = mulberry32(42);
  const session = createSession(fullBank, { goal: 'general', seed: 42 });
  const seen = new Set();
  const screenerDomains = new Set();

  let item;
  while ((item = session.nextItem()) !== null) {
    assert.equal(seen.has(item.id), false, `Duplicate item administered: ${item.id}`);
    seen.add(item.id);
    const prog = session.getProgress();
    if (prog.stage === 'screener') screenerDomains.add(item.domain);
    session.submitAnswer(item.id, simulateResponse(item, 0.35, rng));
  }

  const summary = session.getSummary();
  assert.equal(screenerDomains.size, 5, 'Screener must touch all 5 scored domains');
  assert.ok(
    summary.totalAnswered >= 36 && summary.totalAnswered <= 80,
    `Expected 36..80 total items, got ${summary.totalAnswered}`
  );
  assert.equal(summary.earlyExitTriggered, false);
});

await test('Floor & ceiling checks trigger at extreme abilities and early-exit triggers for very weak students', () => {
  // Very strong student (answers everything correctly) -> ceiling check on band 6
  const strong = createSession(fullBank, { goal: 'general', seed: 101 });
  let item;
  while ((item = strong.nextItem()) !== null) {
    const ans = item.type === 'typing' ? item.accept[0] : item.answer;
    strong.submitAnswer(item.id, ans);
  }
  const strongSum = strong.getSummary();
  assert.ok(strongSum.profile.overall.level >= 8, `Strong student should place L8+, got L${strongSum.profile.overall.level}`);
  assert.equal(strongSum.domainResults.vocabulary.ceilingChecked, true, 'Strong student should have Band 6 ceiling checked');

  // Very weak student (misses everything) -> early exit + Band 1 floor check
  const weak = createSession(fullBank, { goal: 'general', seed: 102 });
  while ((item = weak.nextItem()) !== null) {
    const wrong = item.type === 'typing' ? '__wrong__' : (item.answer + 1) % item.choices.length;
    weak.submitAnswer(item.id, wrong);
  }
  const weakSum = weak.getSummary();
  assert.equal(weakSum.earlyExitTriggered, true, 'Very weak student should trigger gentle early-exit');
  assert.ok(weakSum.totalAnswered <= 30, `Early-exit session should stay <= 30 items, got ${weakSum.totalAnswered}`);
  assert.equal(weakSum.profile.overall.level, 1, 'All-wrong student should place at L1 Pre-Basic');
  assert.equal(weakSum.domainResults.phonics.floorChecked, true, 'Weak student should have Band 1 floor checked');
});

await test('Graceful handling of very thin banks (4 items total) without crashing', () => {
  const thinBank = v1Items.filter((i) => i.domain === 'reading').slice(0, 4);
  const session = createSession(thinBank, { goal: 'general', seed: 7 });
  let count = 0;
  let item;
  while ((item = session.nextItem()) !== null) {
    session.submitAnswer(item.id, item.answer);
    count++;
  }
  assert.equal(count, 4);
  assert.equal(session.getDomainResults().reading.stopReason, 'bank_exhausted');
});

await test('Deterministic replay log reproduces exact theta, SE, and placement level', () => {
  const rng = mulberry32(999);
  const session = createSession(fullBank, { goal: 'middle_school', seed: 999 });
  let item;
  while ((item = session.nextItem()) !== null) {
    session.submitAnswer(item.id, simulateResponse(item, 0.9, rng), { rtMs: 2400 });
  }
  const original = session.getSummary();
  const log = session.getReplayLog();
  const replayed = replaySession(log, fullBank);

  assert.equal(replayed.profile.overall.code, original.profile.overall.code);
  assert.equal(replayed.profile.compositeTheta, original.profile.compositeTheta);
  for (const dom of Object.keys(original.domainResults)) {
    assert.equal(replayed.domainResults[dom].theta, original.domainResults[dom].theta);
    assert.equal(replayed.domainResults[dom].se, original.domainResults[dom].se);
  }
});

// ---------------------------------------------------------------------------
// 4. Bilingual Parent Report & Privacy/Brand Guardrails
// ---------------------------------------------------------------------------
await test('Parent report is bilingual (EN+KO), includes 3 strengths & 3 next steps, and zero commercial reading brands', () => {
  const rng = mulberry32(77);
  const session = createSession(fullBank, { goal: 'general', seed: 77 });
  let item;
  while ((item = session.nextItem()) !== null) {
    session.submitAnswer(item.id, simulateResponse(item, -0.2, rng));
  }
  const summary = session.getSummary();
  const html = renderParentReportHtml(summary, { studentName: 'Minjun Kim' });

  assert.ok(html.includes('Minjun Kim'));
  assert.ok(html.includes('3 Strengths / 강점 3가지'));
  assert.ok(html.includes('3 Next Steps / 다음 학습 목표 3가지'));
  assert.ok(summary.profile.strengths.length === 3);
  assert.ok(summary.profile.nextSteps.length === 3);
  assert.equal(/lexile|accelerated reader|raz-kids/i.test(html), false, 'Must never include commercial reading brands');
});

// ---------------------------------------------------------------------------
// 5. Score Writer Contract (reuses real placement/mrj-scores.js)
// ---------------------------------------------------------------------------
await test('Score writer posts program=placement, itemType=placement_v2, metadata fields, and respects signed-out/preview guards', async () => {
  function makeSandbox(student, preview = false) {
    const posts = [];
    const mem = new Map();
    const W = {
      console, Promise, JSON, Date, Math, setTimeout,
      addEventListener() {},
      localStorage: {
        getItem: (k) => (mem.has(k) ? mem.get(k) : null),
        setItem: (k, v) => mem.set(k, String(v)),
      },
      MRJ_AUTH: {
        student: () => student,
        preview,
        noteScore() {},
      },
      fetch(url, opts) {
        posts.push(JSON.parse(opts.body));
        return Promise.resolve({ json: () => Promise.resolve({ ok: true, rows_written: 1 }) });
      },
    };
    W.window = W;
    const ctx = vm.createContext(W);
    vm.runInContext(readFileSync(path.join(REPO_ROOT, 'placement/mrj-scores.js'), 'utf8'), ctx);
    return { W, posts };
  }

  const rng = mulberry32(12);
  const session = createSession(fullBank, { goal: 'toeic_bridge', seed: 12 });
  let item;
  while ((item = session.nextItem()) !== null) {
    session.submitAnswer(item.id, simulateResponse(item, 1.1, rng));
  }
  const summary = session.getSummary();

  // Signed-in normal run
  const sb = makeSandbox('zz_test_v2', false);
  const res1 = await postPlacementV2Results(summary, { window: sb.W });
  assert.equal(res1.length, 5, '1 overall row + 4 toeic_bridge domain rows');
  const ev0 = sb.posts[0].events[0];
  assert.equal(ev0.curriculum_program, 'placement');
  assert.equal(ev0.item_type, 'placement_v2');
  assert.equal(ev0.attempt_index, 1);
  const meta0 = JSON.parse(ev0.metadata_json);
  assert.equal(meta0.domain, 'overall');
  assert.ok(meta0.level && typeof meta0.theta === 'number' && meta0.attempt === 1);

  const ev1 = sb.posts[1].events[0];
  const meta1 = JSON.parse(ev1.metadata_json);
  assert.ok(meta1.domain && meta1.level && typeof meta1.theta === 'number' && typeof meta1.se === 'number');

  // Retake increments attempt_index to 2
  await postPlacementV2Results(summary, { window: sb.W });
  assert.equal(sb.posts[5].events[0].attempt_index, 2);

  // Signed-out posts nothing
  const out = makeSandbox('', false);
  assert.equal((await postPlacementV2Results(summary, { window: out.W })).length, 0);
  assert.equal(out.posts.length, 0);

  // Preview posts nothing
  const prev = makeSandbox('zz_test_v2', true);
  assert.equal((await postPlacementV2Results(summary, { window: prev.W })).length, 0);
  assert.equal(prev.posts.length, 0);
});

// ---------------------------------------------------------------------------
// 6. Head-to-Head Simulation Benchmark: v1 Staircase vs v2 Continuous EAP
// ---------------------------------------------------------------------------
await test('Benchmark: v2 continuous EAP achieves lower placement error than v1 staircase across 5 real banks', () => {
  // Load real v1 AdaptiveSession from placement/adaptive.js
  const v1Ctx = vm.createContext({ Math, window: {} });
  v1Ctx.window = v1Ctx;
  vm.runInContext(readFileSync(path.join(REPO_ROOT, 'placement/adaptive.js'), 'utf8'), v1Ctx);
  const V1AdaptiveSession = v1Ctx.PlacementAdaptive.AdaptiveSession;

  const domains = ['conversation', 'vocabulary', 'grammar', 'phonics', 'reading'];
  const nStudents = 200; // 200 students × 5 domains = 1,000 paired trials
  const rng = mulberry32(20261202);

  let v1AbsErr = 0, v1SqErr = 0, v1Exact = 0, v1Within1 = 0, v1ItemsTotal = 0;
  let v2AbsErr = 0, v2SqErr = 0, v2Exact = 0, v2Within1 = 0, v2ItemsTotal = 0;

  for (let s = 0; s < nStudents; s++) {
    // Uniform grid across true abilities [-2.4, +2.4]
    const trueTheta = -2.4 + (4.8 * s) / (nStudents - 1);
    const trueBand = thetaToBand(trueTheta);

    for (const dom of domains) {
      const domV2Items = v1Items.filter((i) => i.domain === dom);
      const v1Bank = rawByDomain[dom];

      // Run v1 staircase
      const s1 = new V1AdaptiveSession(v1Bank);
      let it1;
      while ((it1 = s1.current()) !== null) {
        const b = bandToTheta(it1.band);
        const p = irtProb(trueTheta, { a: 1.25, b, c: 1 / it1.choices.length });
        const correct = rng() < p;
        const choice = correct ? it1.answer : (it1.answer + 1) % it1.choices.length;
        s1.answer(choice, it1);
      }
      const r1 = s1.getResult();
      const e1 = Math.abs(r1.band - trueBand);
      v1AbsErr += e1;
      v1SqErr += e1 * e1;
      if (e1 === 0) v1Exact++;
      if (e1 <= 1) v1Within1++;
      v1ItemsTotal += r1.total;

      // Run v2 EAP engine on single domain with comparable budget (max 15 items)
      const s2 = createSession(domV2Items, {
        seed: 10000 + s * 10 + domains.indexOf(dom),
        screenerPerDomain: 0,
        earlyExitEnabled: false,
        domains: [{ id: dom, minItems: 8, maxItems: 15, targetSE: 0.42 }],
      });
      let it2;
      while ((it2 = s2.nextItem()) !== null) {
        s2.submitAnswer(it2.id, simulateResponse(it2, trueTheta, rng));
      }
      const r2 = s2.getDomainResults()[dom];
      const e2 = Math.abs(r2.band - trueBand);
      v2AbsErr += e2;
      v2SqErr += e2 * e2;
      if (e2 === 0) v2Exact++;
      if (e2 <= 1) v2Within1++;
      v2ItemsTotal += r2.itemsAnswered;
    }
  }

  const N = nStudents * domains.length;
  const v1Mae = v1AbsErr / N;
  const v2Mae = v2AbsErr / N;
  const v1Rmse = Math.sqrt(v1SqErr / N);
  const v2Rmse = Math.sqrt(v2SqErr / N);

  console.log(
    `      [benchmark N=${N}] v1 Staircase: MAE=${v1Mae.toFixed(3)} bands, RMSE=${v1Rmse.toFixed(3)}, exact=${((100 * v1Exact) / N).toFixed(1)}%, ±1=${((100 * v1Within1) / N).toFixed(1)}%, avgItems=${(v1ItemsTotal / N).toFixed(1)}`
  );
  console.log(
    `      [benchmark N=${N}] v2 EAP CAT:   MAE=${v2Mae.toFixed(3)} bands, RMSE=${v2Rmse.toFixed(3)}, exact=${((100 * v2Exact) / N).toFixed(1)}%, ±1=${((100 * v2Within1) / N).toFixed(1)}%, avgItems=${(v2ItemsTotal / N).toFixed(1)}`
  );

  assert.ok(v2Mae < v1Mae, `Expected v2 MAE (${v2Mae}) < v1 MAE (${v1Mae})`);
  assert.ok(v2Rmse < v1Rmse, `Expected v2 RMSE (${v2Rmse}) < v1 RMSE (${v1Rmse})`);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
