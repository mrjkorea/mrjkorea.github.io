/**
 * MRJ Placement v2 — Universal Item Schema & IRT Parameter Defaults
 *
 * One normalized item shape for every MRJ program bank:
 *   mc | passage_mc | listening | typing | short_answer | speaking
 *
 * Plain ES module, zero dependencies, runs in both browser and Node 18+.
 */

export const ITEM_TYPES = Object.freeze([
  'mc',
  'passage_mc',
  'listening',
  'typing',
  'short_answer',
  'speaking',
]);

export const DOMAINS = Object.freeze([
  'phonics',
  'vocabulary',
  'grammar',
  'conversation',
  'reading',
  'typing',
  'speaking',
]);

/**
 * Fixed difficulty anchors (theta scale [-3.0, +3.0]) for 6-band banks.
 * Spacing is 0.9 logits so bands 1..6 span [-2.25, +2.25] cleanly.
 */
export const BAND_ANCHORS = Object.freeze({
  1: -2.25,
  2: -1.35,
  3: -0.45,
  4: 0.45,
  5: 1.35,
  6: 2.25,
});

export function bandToTheta(band) {
  const b = Math.max(1, Math.min(6, Math.round(Number(band) || 3)));
  return BAND_ANCHORS[b];
}

export function thetaToBand(theta) {
  if (theta < -1.8) return 1;
  if (theta < -0.9) return 2;
  if (theta < 0.0) return 3;
  if (theta < 0.9) return 4;
  if (theta < 1.8) return 5;
  return 6;
}

/**
 * Default 3PL IRT parameters (b = difficulty, a = discrimination, c = guessing)
 * when an item has not yet been empirically calibrated from student response logs.
 */
export function defaultIrtParams(item) {
  const band = Math.max(1, Math.min(6, Number(item.band) || 3));
  const positionOffset =
    typeof item.withinBandOffset === 'number'
      ? Math.max(-0.3, Math.min(0.3, item.withinBandOffset))
      : 0;
  const b = Number((bandToTheta(band) + positionOffset).toFixed(3));

  const type = item.type || 'mc';
  let a = 1.25;
  let c = 0.0;

  if (type === 'mc' || type === 'listening') {
    const nChoices = Array.isArray(item.choices) && item.choices.length > 1 ? item.choices.length : 4;
    a = type === 'listening' ? 1.3 : 1.2;
    c = Number((1 / nChoices).toFixed(3));
  } else if (type === 'passage_mc') {
    const nChoices = Array.isArray(item.choices) && item.choices.length > 1 ? item.choices.length : 4;
    a = 1.35;
    c = Number((1 / nChoices).toFixed(3));
  } else if (type === 'typing' || type === 'short_answer') {
    a = 1.45;
    c = 0.02;
  } else if (type === 'speaking') {
    a = 1.15;
    c = 0.05;
  }

  return {
    b: typeof item.irt?.b === 'number' ? item.irt.b : b,
    a: typeof item.irt?.a === 'number' ? item.irt.a : a,
    c: typeof item.irt?.c === 'number' ? item.irt.c : c,
    calibrated: Boolean(item.irt?.calibrated),
  };
}

/**
 * Normalize an item object into the canonical v2 schema.
 */
export function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Item must be an object');
  }
  const type = ITEM_TYPES.includes(raw.type) ? raw.type : raw.passage ? 'passage_mc' : 'mc';
  const domain = String(raw.domain || '').trim();
  if (!domain) throw new Error('Item requires a domain');

  const band = Math.max(1, Math.min(6, Math.round(Number(raw.band) || 3)));
  const id = String(raw.id || '').trim();
  if (!id) throw new Error(`Item in domain "${domain}" requires a stable id`);

  const prompt = String(raw.prompt ?? raw.q ?? '').trim();
  if (!prompt) throw new Error(`Item "${id}" requires a prompt`);

  const item = {
    schema: 'placement.item.v2',
    id,
    domain,
    subskill: raw.subskill ? String(raw.subskill) : domain,
    type,
    band,
    prompt,
    promptKo: raw.promptKo || raw.ko || null,
    passage: raw.passage || null,
    audio: raw.audio || null, // { url?, ttsText?, lang? }
    choices: Array.isArray(raw.choices) ? raw.choices.map(String) : null,
    answer: raw.answer !== undefined ? raw.answer : null,
    accept: Array.isArray(raw.accept) ? raw.accept.map(String) : null,
    rubric: raw.rubric || null, // For speaking / teacher-checked items
    source: {
      origin: raw.source?.origin || 'mrj-original', // e.g., 'placement-v1', 'mrj-zap', 'oo-lessons', 'mrj-original'
      file: raw.source?.file || null,
      book: raw.source?.book || null,
      original: raw.source?.original !== false,
    },
    irt: defaultIrtParams({ ...raw, type, band }),
  };

  validateItem(item);
  return item;
}

/**
 * Strict validation for normalized items. Throws on malformed items.
 */
export function validateItem(item) {
  if (!ITEM_TYPES.includes(item.type)) {
    throw new Error(`Invalid item type "${item.type}" for item "${item.id}"`);
  }
  if (item.band < 1 || item.band > 6) {
    throw new Error(`Item "${item.id}" band must be 1..6`);
  }
  if (item.type === 'mc' || item.type === 'passage_mc' || (item.type === 'listening' && item.choices)) {
    if (!Array.isArray(item.choices) || item.choices.length < 2) {
      throw new Error(`Item "${item.id}" (${item.type}) must have at least 2 choices`);
    }
    if (typeof item.answer !== 'number' || item.answer < 0 || item.answer >= item.choices.length) {
      throw new Error(`Item "${item.id}" answer index out of range`);
    }
  }
  if (item.type === 'passage_mc' && !item.passage) {
    throw new Error(`Item "${item.id}" (passage_mc) requires a passage`);
  }
  if (item.type === 'typing' || item.type === 'short_answer') {
    const hasAccept = Array.isArray(item.accept) && item.accept.length > 0;
    const hasStrAns = typeof item.answer === 'string' && item.answer.trim().length > 0;
    if (!hasAccept && !hasStrAns) {
      throw new Error(`Item "${item.id}" (${item.type}) requires accept[] or string answer`);
    }
  }
  if (item.type === 'speaking' && !item.rubric) {
    throw new Error(`Item "${item.id}" (speaking) requires a rubric`);
  }
  return true;
}

/**
 * Evaluate a student response against a normalized item.
 * Returns { correct: boolean, score: number (0..1), normalizedResponse: string|number }.
 */
export function scoreResponse(item, response) {
  if (item.type === 'mc' || item.type === 'passage_mc' || (item.type === 'listening' && item.choices)) {
    const idx = Number(response);
    const ok = Number.isInteger(idx) && idx === item.answer;
    return { correct: ok, score: ok ? 1 : 0, normalizedResponse: idx };
  }

  if (item.type === 'typing' || item.type === 'short_answer') {
    const clean = normalizeTextAnswer(response, item.type === 'typing');
    const targets = (item.accept && item.accept.length ? item.accept : [item.answer])
      .filter((x) => x != null)
      .map((x) => normalizeTextAnswer(x, item.type === 'typing'));
    const ok = clean.length > 0 && targets.includes(clean);
    return { correct: ok, score: ok ? 1 : 0, normalizedResponse: clean };
  }

  if (item.type === 'speaking') {
    // Speaking items are scored on intelligibility/task completion (0, 0.5, 1) — NEVER accent.
    // 0 = could not attempt / silent, 1 = partial / hesitated, 2 = clear / completed task
    const level = Number(response);
    const ok = level >= 2;
    const score = level >= 2 ? 1 : level === 1 ? 0.5 : 0;
    return { correct: ok, score, normalizedResponse: level };
  }

  return { correct: false, score: 0, normalizedResponse: String(response ?? '') };
}

export function normalizeTextAnswer(text, strictSpacing = false) {
  let s = String(text ?? '').trim().toLowerCase();
  s = s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
  if (!strictSpacing) {
    s = s.replace(/[.!?,;]+$/g, '').replace(/\s+/g, ' ').trim();
  }
  return s;
}
