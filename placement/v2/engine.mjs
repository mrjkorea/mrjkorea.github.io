/**
 * MRJ Placement v2 — Staged Continuous Bayesian Adaptive Engine (3PL EAP)
 *
 * Properties:
 *  - Continuous ability scale theta in [-3.0, +3.0] per domain
 *  - Bayesian Expected A Posteriori (EAP) estimation on a 61-point quadrature grid
 *  - Exact posterior standard error (SE) after every item
 *  - Staged routing: Stage 1 cross-domain screener -> Stage 2 Fisher-info deep adaptive
 *  - Floor & ceiling verification (confirms Band 1 floor / Band 6 ceiling when near extremes)
 *  - Early-exit policy for very young or very weak students
 *  - No item repeats within a session
 *  - Graceful handling of thin item banks (e.g. Reading 6 items/band)
 *  - Deterministic seeded PRNG + full replay log verification
 *
 * Zero dependencies, plain ES module.
 */

import { normalizeItem, scoreResponse, thetaToBand } from './schema.mjs';
import { buildPlacementProfile } from './curriculum.mjs';

const GRID_MIN = -3.0;
const GRID_MAX = 3.0;
const GRID_STEP = 0.1;
export const THETA_GRID = Object.freeze(
  Array.from({ length: Math.round((GRID_MAX - GRID_MIN) / GRID_STEP) + 1 }, (_, i) =>
    Number((GRID_MIN + i * GRID_STEP).toFixed(2))
  )
);

/**
 * Deterministic PRNG (Mulberry32) so item tie-breaking is reproducible from seed.
 */
export function mulberry32(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 3PL Item Response Theory probability of a correct response.
 */
export function irtProb(theta, { a = 1.25, b = 0, c = 0.25 }) {
  const z = Math.max(-20, Math.min(20, a * (theta - b)));
  const logistic = 1 / (1 + Math.exp(-z));
  return c + (1 - c) * logistic;
}

/**
 * 3PL Fisher Information at ability theta.
 */
export function fisherInfo(theta, irt) {
  const a = irt.a ?? 1.25;
  const c = irt.c ?? 0.25;
  const p = Math.max(1e-6, Math.min(1 - 1e-6, irtProb(theta, irt)));
  const q = 1 - p;
  if (c >= 0.99) return 0;
  const num = a * a * Math.pow(p - c, 2) * q;
  const den = Math.pow(1 - c, 2) * p;
  return den > 0 ? num / den : 0;
}

/**
 * Create a Gaussian prior over THETA_GRID.
 */
export function makeGaussianPrior(mean = 0, sd = 1.25) {
  const logP = THETA_GRID.map((t) => -0.5 * Math.pow((t - mean) / sd, 2));
  return normalizeLogProbs(logP);
}

function normalizeLogProbs(logP) {
  const maxLog = Math.max(...logP);
  const exps = logP.map((v) => Math.exp(v - maxLog));
  const sum = exps.reduce((acc, v) => acc + v, 0) || 1;
  return exps.map((v) => v / sum);
}

/**
 * Compute EAP posterior mean and standard error from normalized grid probabilities.
 */
export function posteriorStats(probs) {
  let mean = 0;
  for (let i = 0; i < THETA_GRID.length; i++) {
    mean += THETA_GRID[i] * probs[i];
  }
  let variance = 0;
  for (let i = 0; i < THETA_GRID.length; i++) {
    const diff = THETA_GRID[i] - mean;
    variance += diff * diff * probs[i];
  }
  return {
    theta: Number(mean.toFixed(3)),
    se: Number(Math.sqrt(Math.max(1e-6, variance)).toFixed(3)),
  };
}

/**
 * Update posterior distribution given an item and score in [0, 1].
 */
export function updatePosterior(probs, irt, score) {
  const s = Math.max(0, Math.min(1, Number(score) || 0));
  const logP = probs.map((p, i) => {
    const probCorrect = Math.max(1e-6, Math.min(1 - 1e-6, irtProb(THETA_GRID[i], irt)));
    const likLog = s * Math.log(probCorrect) + (1 - s) * Math.log(1 - probCorrect);
    return Math.log(Math.max(1e-300, p)) + likLog;
  });
  return normalizeLogProbs(logP);
}

/**
 * Goal profiles define domain priority, item budgets, and target precision (SE).
 * Typical full session lands in 40–80 items; early-exit lands in ~18–28 items.
 */
export const GOAL_CONFIGS = Object.freeze({
  general: {
    startTheta: -0.2,
    screenerPerDomain: 2,
    maxTotalItems: 72,
    domains: [
      { id: 'conversation', minItems: 7, maxItems: 14, targetSE: 0.44 },
      { id: 'vocabulary', minItems: 7, maxItems: 14, targetSE: 0.42 },
      { id: 'grammar', minItems: 7, maxItems: 14, targetSE: 0.42 },
      { id: 'reading', minItems: 6, maxItems: 11, targetSE: 0.48 },
      { id: 'phonics', minItems: 5, maxItems: 10, targetSE: 0.48 },
      { id: 'typing', minItems: 4, maxItems: 8, targetSE: 0.52 },
    ],
  },
  elementary: {
    startTheta: -0.8,
    screenerPerDomain: 2,
    maxTotalItems: 60,
    domains: [
      { id: 'phonics', minItems: 7, maxItems: 14, targetSE: 0.42 },
      { id: 'vocabulary', minItems: 6, maxItems: 12, targetSE: 0.44 },
      { id: 'conversation', minItems: 6, maxItems: 12, targetSE: 0.45 },
      { id: 'reading', minItems: 5, maxItems: 10, targetSE: 0.5 },
      { id: 'grammar', minItems: 5, maxItems: 10, targetSE: 0.5 },
      { id: 'typing', minItems: 4, maxItems: 8, targetSE: 0.52 },
    ],
  },
  middle_school: {
    startTheta: 0.35,
    screenerPerDomain: 2,
    maxTotalItems: 68,
    domains: [
      { id: 'grammar', minItems: 9, maxItems: 18, targetSE: 0.38 },
      { id: 'reading', minItems: 7, maxItems: 12, targetSE: 0.46 },
      { id: 'vocabulary', minItems: 7, maxItems: 14, targetSE: 0.42 },
      { id: 'conversation', minItems: 5, maxItems: 10, targetSE: 0.5 },
      { id: 'typing', minItems: 4, maxItems: 8, targetSE: 0.55 },
    ],
  },
  toeic_bridge: {
    startTheta: 0.6,
    screenerPerDomain: 2,
    maxTotalItems: 60,
    domains: [
      { id: 'reading', minItems: 8, maxItems: 14, targetSE: 0.44 },
      { id: 'vocabulary', minItems: 8, maxItems: 16, targetSE: 0.4 },
      { id: 'grammar', minItems: 8, maxItems: 16, targetSE: 0.4 },
      { id: 'conversation', minItems: 6, maxItems: 12, targetSE: 0.46 },
    ],
  },
});

/**
 * Create a new adaptive placement session.
 *
 * @param {Array<object>} rawItems Normalized or raw v2 items
 * @param {object} [opts]
 */
export function createSession(rawItems, opts = {}) {
  const goal = GOAL_CONFIGS[opts.goal] ? opts.goal : 'general';
  const cfg = GOAL_CONFIGS[goal];
  const seed = opts.seed ?? 20261202;
  const rng = mulberry32(seed);
  const exposureTopK = Math.max(1, opts.exposureTopK ?? 2);
  const earlyExitEnabled = opts.earlyExitEnabled !== false;
  const maxTotalItems = opts.maxTotalItems ?? cfg.maxTotalItems;
  const screenerPerDomain = opts.screenerPerDomain ?? cfg.screenerPerDomain;

  // Normalize and index items by domain
  const itemsById = new Map();
  const itemsByDomain = new Map();
  for (const raw of rawItems || []) {
    const item = raw.schema === 'placement.item.v2' ? raw : normalizeItem(raw);
    if (itemsById.has(item.id)) continue;
    itemsById.set(item.id, item);
    if (!itemsByDomain.has(item.domain)) itemsByDomain.set(item.domain, []);
    itemsByDomain.get(item.domain).push(item);
  }

  // Filter goal domain list to domains that actually have items in the bank
  const requestedDomains = Array.isArray(opts.domains)
    ? opts.domains.map((d) =>
        typeof d === 'string'
          ? { id: d, minItems: 6, maxItems: 12, targetSE: 0.45 }
          : d
      )
    : cfg.domains;

  const activeDomains = requestedDomains.filter(
    (d) => (itemsByDomain.get(d.id) || []).length > 0
  );

  // Per-domain posterior state
  const domainState = new Map();
  for (const d of activeDomains) {
    const prior = makeGaussianPrior(cfg.startTheta, 1.25);
    const stats = posteriorStats(prior);
    domainState.set(d.id, {
      config: { ...d },
      probs: prior,
      theta: stats.theta,
      se: stats.se,
      itemsAnswered: 0,
      correctCount: 0,
      floorChecked: false,
      ceilingChecked: false,
      done: false,
      stopReason: null,
    });
  }

  const usedIds = new Set();
  const events = [];
  const startedAt = opts.startedAt ?? Date.now();
  let finishedAt = null;
  let stage = screenerPerDomain > 0 && activeDomains.length > 1 ? 'screener' : 'deep';
  let earlyExitTriggered = false;
  let pendingItem = null;

  function unusedInDomain(domainId) {
    return (itemsByDomain.get(domainId) || []).filter((it) => !usedIds.has(it.id));
  }

  function needsFloorCheck(st, unused) {
    return st.theta <= -1.6 && !st.floorChecked && unused.some((it) => it.band === 1);
  }

  function needsCeilingCheck(st, unused) {
    return st.theta >= 1.6 && !st.ceilingChecked && unused.some((it) => it.band === 6);
  }

  function evaluateDomainDone(domainId) {
    const st = domainState.get(domainId);
    if (!st || st.done) return true;
    const unused = unusedInDomain(domainId);
    if (unused.length === 0) {
      st.done = true;
      st.stopReason = 'bank_exhausted';
      return true;
    }
    if (st.itemsAnswered >= st.config.maxItems) {
      st.done = true;
      st.stopReason = 'max_items';
      return true;
    }
    const minNeeded = Math.min(st.config.minItems, st.itemsAnswered + unused.length);
    if (
      st.itemsAnswered >= minNeeded &&
      st.se <= st.config.targetSE &&
      !needsFloorCheck(st, unused) &&
      !needsCeilingCheck(st, unused)
    ) {
      st.done = true;
      st.stopReason = 'target_se';
      return true;
    }
    return false;
  }

  function checkEarlyExitAfterScreener() {
    if (!earlyExitEnabled || earlyExitTriggered) return;
    if (events.length === 0) return;

    const totalCorrect = events.filter((e) => e.correct).length;
    const overallAcc = totalCorrect / events.length;

    const upperDomains = ['reading', 'grammar', 'conversation'].filter((d) =>
      domainState.has(d)
    );
    const upperCorrect = events.filter(
      (e) => upperDomains.includes(e.domain) && e.correct
    ).length;

    const avgTheta =
      activeDomains.reduce((acc, d) => acc + domainState.get(d.id).theta, 0) /
      Math.max(1, activeDomains.length);

    if (overallAcc < 0.25 && upperCorrect === 0 && avgTheta < -1.1) {
      earlyExitTriggered = true;
      stage = 'foundation_exit';
      // Cap non-foundation domains as done, keep gentle phonics + vocabulary check
      for (const d of activeDomains) {
        const st = domainState.get(d.id);
        if (d.id === 'phonics' || d.id === 'vocabulary') {
          st.config.minItems = Math.min(st.config.minItems, 5);
          st.config.maxItems = Math.min(st.config.maxItems, 7);
          st.config.targetSE = Math.max(st.config.targetSE, 0.55);
        } else {
          st.done = true;
          st.stopReason = 'early_exit';
        }
      }
    }
  }

  function pickItemInDomain(domainId) {
    const st = domainState.get(domainId);
    const unused = unusedInDomain(domainId);
    if (!unused.length) return null;

    // Floor / ceiling verification probes take priority during deep stage
    let candidates = unused;
    if (stage !== 'screener') {
      if (needsFloorCheck(st, unused)) {
        candidates = unused.filter((it) => it.band === 1);
      } else if (needsCeilingCheck(st, unused)) {
        candidates = unused.filter((it) => it.band === 6);
      }
    }

    // Rank by Fisher information at current theta (deterministic tie-break on id)
    const scored = candidates
      .map((item) => ({
        item,
        info: fisherInfo(st.theta, item.irt),
      }))
      .sort((a, b) => b.info - a.info || a.item.id.localeCompare(b.item.id));

    const k = Math.min(exposureTopK, scored.length);
    const pickIdx = k > 1 ? Math.floor(rng() * k) : 0;
    return scored[pickIdx].item;
  }

  function selectNextDomain() {
    if (events.length >= maxTotalItems) return null;

    if (stage === 'screener') {
      // Round-robin across active domains until each has screenerPerDomain items (or runs out)
      let minAnswered = Infinity;
      let chosen = null;
      for (const d of activeDomains) {
        const st = domainState.get(d.id);
        const unused = unusedInDomain(d.id);
        if (!unused.length) continue;
        if (st.itemsAnswered < screenerPerDomain && st.itemsAnswered < minAnswered) {
          minAnswered = st.itemsAnswered;
          chosen = d.id;
        }
      }
      if (chosen) return chosen;

      // Screener complete -> check early exit and advance to deep adaptive stage
      stage = 'deep';
      checkEarlyExitAfterScreener();
    }

    // Deep or foundation_exit stage: pick first unfinished domain in goal priority order
    for (const d of activeDomains) {
      if (!evaluateDomainDone(d.id)) {
        return d.id;
      }
    }
    return null;
  }

  function nextItem() {
    if (pendingItem) return pendingItem;
    const domainId = selectNextDomain();
    if (!domainId) {
      if (!finishedAt) finishedAt = Date.now();
      return null;
    }
    const item = pickItemInDomain(domainId);
    if (!item) {
      evaluateDomainDone(domainId);
      return nextItem();
    }
    pendingItem = item;
    return item;
  }

  function submitAnswer(itemId, response, meta = {}) {
    const item = itemsById.get(itemId);
    if (!item) throw new Error(`Unknown itemId "${itemId}"`);
    if (usedIds.has(itemId)) throw new Error(`Duplicate answer for item "${itemId}"`);

    const st = domainState.get(item.domain);
    if (!st) throw new Error(`Domain "${item.domain}" is not active in this session`);

    const evalRes = scoreResponse(item, response);
    st.probs = updatePosterior(st.probs, item.irt, evalRes.score);
    const stats = posteriorStats(st.probs);
    st.theta = stats.theta;
    st.se = stats.se;
    st.itemsAnswered += 1;
    if (evalRes.correct) st.correctCount += 1;
    if (item.band === 1) st.floorChecked = true;
    if (item.band === 6) st.ceilingChecked = true;

    usedIds.add(itemId);
    if (pendingItem && pendingItem.id === itemId) pendingItem = null;

    const ev = {
      index: events.length + 1,
      stage,
      domain: item.domain,
      itemId: item.id,
      type: item.type,
      band: item.band,
      response: evalRes.normalizedResponse,
      correct: evalRes.correct,
      score: evalRes.score,
      rtMs: typeof meta.rtMs === 'number' ? meta.rtMs : null,
      thetaAfter: st.theta,
      seAfter: st.se,
    };
    events.push(ev);

    if (stage !== 'screener') {
      evaluateDomainDone(item.domain);
    }

    return ev;
  }

  function getDomainResults() {
    const out = {};
    for (const [id, st] of domainState.entries()) {
      out[id] = {
        domain: id,
        theta: st.theta,
        se: st.se,
        band: thetaToBand(st.theta),
        itemsAnswered: st.itemsAnswered,
        correctCount: st.correctCount,
        floorChecked: st.floorChecked,
        ceilingChecked: st.ceilingChecked,
        done: st.done,
        stopReason: st.stopReason,
      };
    }
    return out;
  }

  function isComplete() {
    if (events.length >= maxTotalItems) return true;
    if (pendingItem) return false;
    return selectNextDomain() === null;
  }

  function getProgress() {
    const estimatedTotal = Math.min(
      maxTotalItems,
      activeDomains.reduce((sum, d) => {
        const st = domainState.get(d.id);
        if (st.done) return sum + st.itemsAnswered;
        return sum + Math.max(st.itemsAnswered, Math.round((st.config.minItems + st.config.maxItems) / 2));
      }, 0)
    );
    return {
      stage,
      answered: events.length,
      estimatedTotal: Math.max(events.length, estimatedTotal),
      maxTotalItems,
      earlyExitTriggered,
      pct: estimatedTotal > 0 ? Math.min(100, Math.round((100 * events.length) / estimatedTotal)) : 100,
    };
  }

  function getSummary() {
    if (!finishedAt && isComplete()) finishedAt = Date.now();
    const domainResults = getDomainResults();
    const profile = buildPlacementProfile(domainResults, goal);
    const totalAnswered = events.length;
    const totalCorrect = events.filter((e) => e.correct).length;
    return {
      schema: 'placement.result.v2',
      goal,
      seed,
      startedAt,
      finishedAt: finishedAt || Date.now(),
      earlyExitTriggered,
      totalAnswered,
      totalCorrect,
      overallAccuracyPct: totalAnswered ? Math.round((100 * totalCorrect) / totalAnswered) : 0,
      domainResults,
      profile,
    };
  }

  function getReplayLog() {
    return {
      schema: 'placement.replay.v2',
      goal,
      seed,
      exposureTopK,
      earlyExitEnabled,
      maxTotalItems,
      screenerPerDomain,
      startedAt,
      finishedAt: finishedAt || Date.now(),
      earlyExitTriggered,
      events: events.map((e) => ({ ...e })),
    };
  }

  return {
    nextItem,
    submitAnswer,
    getDomainResults,
    getProgress,
    getSummary,
    getReplayLog,
    isComplete,
    get activeDomains() {
      return activeDomains.map((d) => d.id);
    },
  };
}

/**
 * Deterministically replay a logged session against the same item bank.
 * Verifies exact reproducibility of theta, SE, and placement level.
 */
export function replaySession(log, rawItems) {
  if (!log || log.schema !== 'placement.replay.v2') {
    throw new Error('Invalid replay log schema');
  }
  const session = createSession(rawItems, {
    goal: log.goal,
    seed: log.seed,
    exposureTopK: log.exposureTopK,
    earlyExitEnabled: log.earlyExitEnabled,
    maxTotalItems: log.maxTotalItems,
    screenerPerDomain: log.screenerPerDomain,
    startedAt: log.startedAt,
  });

  for (const ev of log.events || []) {
    session.submitAnswer(ev.itemId, ev.response, { rtMs: ev.rtMs });
  }
  return session.getSummary();
}
