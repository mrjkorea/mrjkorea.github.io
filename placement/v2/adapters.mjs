/**
 * MRJ Placement v2 — Bank Adapters
 *
 * Normalizes existing MRJ repository banks into the universal placement.item.v2 schema:
 *  1. placement/data/{conversation,wordmaster,grammar,phonics,reading}.json
 *  2. middle-school/practice/*.json — STRICTLY MRJ ZAP Grammar Books (zap-green-*, zap-blue-*, zap-red-*).
 *     Commercial workbooks (e.g. chunilmun-grammar-*) are explicitly excluded.
 *  3. oo-lessons-try/data/L*.json — Operation Override phonics/typing lessons.
 *  4. Clearly labeled MRJ-original starter items for typing (bands 5-6) and speaking read-aloud.
 *
 * Zero dependencies, works in both browser and Node.
 */

import { normalizeItem } from './schema.mjs';

const V1_DOMAIN_MAP = {
  conversation: 'conversation',
  wordmaster: 'vocabulary',
  wordMaster: 'vocabulary',
  vocabulary: 'vocabulary',
  grammar: 'grammar',
  phonics: 'phonics',
  reading: 'reading',
};

/**
 * Strip simple HTML tags (like <u>drive</u> -> [drive]) for plain-text prompts.
 */
function stripHtml(s) {
  return String(s ?? '')
    .replace(/<u>(.*?)<\/u>/gi, '[$1]')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Adapt a v1 placement/data/*.json bank into normalized placement.item.v2 items.
 */
export function adaptV1Bank(rawBank, sourceDomain, fileName = null) {
  const domain = V1_DOMAIN_MAP[sourceDomain] || sourceDomain;
  const items = Array.isArray(rawBank?.items) ? rawBank.items : [];

  // Group by band to assign a small, deterministic within-band difficulty spread (-0.25..+0.25)
  const byBand = new Map();
  items.forEach((it, idx) => {
    const b = Math.max(1, Math.min(6, Number(it.band) || 3));
    if (!byBand.has(b)) byBand.set(b, []);
    byBand.get(b).push({ it, idx });
  });

  const out = [];
  for (const [band, group] of byBand.entries()) {
    const n = group.length;
    group.forEach(({ it, idx }, pos) => {
      const offset = n > 1 ? ((pos / (n - 1)) - 0.5) * 0.5 : 0;
      const type = it.passage ? 'passage_mc' : 'mc';
      out.push(
        normalizeItem({
          id: `v1:${domain}:b${band}:${String(idx + 1).padStart(3, '0')}`,
          domain,
          subskill: it.type || domain,
          type,
          band,
          withinBandOffset: offset,
          prompt: it.q,
          promptKo: it.ko || null,
          passage: it.passage || null,
          choices: it.choices,
          answer: it.answer,
          source: {
            origin: 'placement-v1',
            file: fileName || `placement/data/${sourceDomain}.json`,
            book: rawBank?.bands?.[band - 1] || `Band ${band}`,
            original: true,
          },
        })
      );
    });
  }
  return out;
}

const ZAP_BOOK_BAND = Object.freeze({
  'zap-green-1': 1,
  'zap-green-2': 2,
  'zap-green-3': 3,
  'zap-green-4': 4,
  'zap-blue-1': 4,
  'zap-blue-2': 4,
  'zap-blue-3': 5,
  'zap-blue-4': 5,
  'zap-red-1': 6,
  'zap-red-2': 6,
});

/**
 * Adapt one middle-school/practice/*.json file if and only if it belongs to
 * MRJ's own ZAP Grammar Books (bookId starting with "zap-").
 * Commercial workbooks (e.g. chunilmun-grammar-*) return [] and are never imported.
 */
export function adaptZapPracticeFile(rawFile, fileName = '') {
  const bookId = String(rawFile?.bookId || '').toLowerCase();
  if (!bookId.startsWith('zap-')) {
    return [];
  }
  const band = ZAP_BOOK_BAND[bookId] || 4;
  const rawItems = Array.isArray(rawFile?.items) ? rawFile.items : [];
  const out = [];

  for (const it of rawItems) {
    if (it.example || it.displayOnly) continue;
    const prompt = stripHtml(it.promptEn || '');
    if (!prompt) continue;

    if (it.type === 'mc' && Array.isArray(it.choices) && it.choices.length >= 2) {
      // ZAP MC accept arrays contain 1-based index string and/or choice text
      let ansIdx = -1;
      const accepts = (it.accept || []).map((x) => String(x).trim().toLowerCase());
      for (let i = 0; i < it.choices.length; i++) {
        const c = String(it.choices[i]).trim().toLowerCase();
        if (accepts.includes(c) || accepts.includes(String(i + 1))) {
          ansIdx = i;
          break;
        }
      }
      if (ansIdx < 0) continue;
      out.push(
        normalizeItem({
          id: `zap:${bookId}:${rawFile.practiceId || fileName}:${it.id}`,
          domain: 'grammar',
          subskill: rawFile.unitTitle || rawFile.title || 'zap-grammar',
          type: 'mc',
          band,
          prompt,
          promptKo: it.promptKo || it.sectionInstructionKo || null,
          choices: it.choices.map(stripHtml),
          answer: ansIdx,
          source: {
            origin: 'mrj-zap',
            file: fileName ? `middle-school/practice/${fileName}` : null,
            book: rawFile.bookTitle || bookId,
            original: true,
          },
        })
      );
    } else if (
      (it.type === 'fill' || it.type === 'sentence') &&
      Array.isArray(it.accept) &&
      it.accept.length > 0
    ) {
      // Only include concise short-answer fills (<= 4 words) to keep placement auto-grading fair
      const concise = it.accept.filter((a) => String(a).trim().split(/\s+/).length <= 4);
      if (!concise.length) continue;
      out.push(
        normalizeItem({
          id: `zap:${bookId}:${rawFile.practiceId || fileName}:${it.id}`,
          domain: 'grammar',
          subskill: rawFile.unitTitle || rawFile.title || 'zap-grammar',
          type: 'short_answer',
          band,
          prompt,
          promptKo: it.promptKo || it.sectionInstructionKo || null,
          accept: concise.map(String),
          source: {
            origin: 'mrj-zap',
            file: fileName ? `middle-school/practice/${fileName}` : null,
            book: rawFile.bookTitle || bookId,
            original: true,
          },
        })
      );
    }
  }
  return out;
}

/**
 * Adapt an Operation Override lesson file (oo-lessons-try/data/L01..L40.json)
 * into typing/spelling placement items across bands 1..4.
 */
export function adaptOperationOverrideLesson(rawLesson, fileName = '') {
  if (!rawLesson || rawLesson.kind !== 'lesson' || !rawLesson.words) return [];
  const m = String(rawLesson.id || '').match(/^L(\d+)$/);
  const num = m ? parseInt(m[1], 10) : 1;
  const band = num <= 10 ? 1 : num <= 20 ? 2 : num <= 30 ? 3 : 4;

  const words = Object.keys(rawLesson.words)
    .map((w) => w.trim().toLowerCase())
    .filter((w) => /^[a-z]{2,12}$/.test(w));

  return words.map((word, idx) =>
    normalizeItem({
      id: `oo:${rawLesson.id}:${word}`,
      domain: 'typing',
      subskill: `oo-lesson-${rawLesson.id}`,
      type: 'typing',
      band,
      withinBandOffset: words.length > 1 ? ((idx / (words.length - 1)) - 0.5) * 0.4 : 0,
      prompt: `Type this word accurately: "${word}"`,
      promptKo: `다음 영어 단어를 정확하게 타이핑하세요: "${word}"`,
      audio: { ttsText: word, lang: 'en-US' },
      accept: [word],
      source: {
        origin: 'oo-lessons',
        file: fileName ? `oo-lessons-try/data/${fileName}` : `oo-lessons-try/data/${rawLesson.id}.json`,
        book: rawLesson.title || `Operation Override ${rawLesson.id}`,
        original: true,
      },
    })
  );
}

/**
 * Original MRJ starter items for domains/bands that have 0 items in placement/data/ today:
 *  - Typing bands 1..6 (so the browser prototype works completely offline even without fetching 40 OO files)
 *  - Speaking read-aloud bands 1..6 (intelligibility & task completion rubric — never accent-scored)
 *
 * Explicitly tagged source.origin = 'mrj-original-v2-starter'.
 */
export function getOriginalStarterItems() {
  const typingStarters = [
    { band: 1, word: 'cat', ko: '고양이' },
    { band: 1, word: 'dog', ko: '개' },
    { band: 1, word: 'sun', ko: '해' },
    { band: 1, word: 'hat', ko: '모자' },
    { band: 2, word: 'fish', ko: '물고기' },
    { band: 2, word: 'book', ko: '책' },
    { band: 2, word: 'milk', ko: '우유' },
    { band: 2, word: 'desk', ko: '책상' },
    { band: 3, word: 'apple', ko: '사과' },
    { band: 3, word: 'happy', ko: '행복한' },
    { band: 3, word: 'school', ko: '학교' },
    { band: 3, word: 'friend', ko: '친구' },
    { band: 4, word: 'morning', ko: '아침' },
    { band: 4, word: 'weather', ko: '날씨' },
    { band: 4, word: 'library', ko: '도서관' },
    { band: 4, word: 'science', ko: '과학' },
    { band: 5, word: 'schedule', ko: '일정' },
    { band: 5, word: 'favorite', ko: '가장 좋아하는' },
    { band: 5, word: 'practice', ko: '연습하다' },
    { band: 5, word: 'language', ko: '언어' },
    { band: 6, word: 'environment', ko: '환경' },
    { band: 6, word: 'comfortable', ko: '편안한' },
    { band: 6, word: 'responsible', ko: '책임감 있는' },
    { band: 6, word: 'opportunity', ko: '기회' },
  ].map((entry, idx) =>
    normalizeItem({
      id: `orig:typing:b${entry.band}:${String(idx + 1).padStart(2, '0')}`,
      domain: 'typing',
      subskill: 'word-typing',
      type: 'typing',
      band: entry.band,
      prompt: `Type this word accurately: "${entry.word}"`,
      promptKo: `다음 단어를 정확하게 타이핑하세요: "${entry.word}" (${entry.ko})`,
      audio: { ttsText: entry.word, lang: 'en-US' },
      accept: [entry.word],
      source: {
        origin: 'mrj-original-v2-starter',
        file: 'placement/v2/adapters.mjs',
        book: 'MRJ Placement v2 Starter Typing',
        original: true,
      },
    })
  );

  const speakingStarters = [
    { band: 1, text: 'I see a red cat.' },
    { band: 2, text: 'My friend has a blue school bag.' },
    { band: 3, text: 'We play soccer in the park after school.' },
    { band: 4, text: 'Yesterday I borrowed two science books from the library.' },
    { band: 5, text: 'Although it rained all morning, our class still enjoyed the museum trip.' },
    { band: 6, text: 'Practicing a little every day helps students build lasting confidence in English.' },
  ].map((entry) =>
    normalizeItem({
      id: `orig:speaking:b${entry.band}:01`,
      domain: 'speaking',
      subskill: 'read-aloud',
      type: 'speaking',
      band: entry.band,
      prompt: `Read this sentence aloud clearly: "${entry.text}"`,
      promptKo: `다음 문장을 또박또박 소리 내어 읽으세요: "${entry.text}"`,
      audio: { ttsText: entry.text, lang: 'en-US' },
      rubric: {
        scale: [
          { score: 0, en: 'Could not read yet', ko: '아직 읽기 어려움' },
          { score: 1, en: 'Read with some pauses or help', ko: '약간 멈추거나 도움 받아 읽음' },
          { score: 2, en: 'Read clearly and completely', ko: '또박또박 끝까지 읽음' },
        ],
        fairnessNote: 'Score clarity and task completion only — never score by accent.',
      },
      source: {
        origin: 'mrj-original-v2-starter',
        file: 'placement/v2/adapters.mjs',
        book: 'MRJ Placement v2 Starter Speaking',
        original: true,
      },
    })
  );

  return [...typingStarters, ...speakingStarters];
}
