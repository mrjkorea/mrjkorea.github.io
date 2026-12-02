/**
 * MRJ Placement v2 — Curriculum Mapping & Bilingual Diagnostic Statements
 *
 * Maps continuous ability estimates (theta in [-3, +3]) to:
 *  - One combined MRJ Overall Placement Level (1..9)
 *  - Concrete next-step books / courses from courses.json
 *  - Bilingual (English + Korean) Can-Do / Working-On statements,
 *    top 3 strengths, and top 3 next steps for the parent report.
 *
 * Strictly MRJ-owned terminology: zero Lexile or AR branding.
 */

import { thetaToBand } from './schema.mjs';

export const DOMAIN_LABELS = Object.freeze({
  phonics: { en: 'Phonics & Decoding', ko: '파닉스·디코딩' },
  vocabulary: { en: 'Vocabulary (Word Master)', ko: '어휘 (Word Master)' },
  grammar: { en: 'Grammar & Structure', ko: '문법·문장 구조' },
  conversation: { en: 'Conversation & Listening', ko: '대화·듣기' },
  reading: { en: 'Reading Comprehension', ko: '읽기 이해' },
  typing: { en: 'Typing & Spelling', ko: '타이핑·철자' },
  speaking: { en: 'Speaking (Read-Aloud)', ko: '말하기 (소리 내어 읽기)' },
});

/**
 * Combined MRJ Placement Levels (9 steps aligning with courses.json).
 */
export const OVERALL_LEVELS = Object.freeze([
  {
    level: 1,
    code: 'L1',
    nameEn: 'Pre-Basic (Starter)',
    nameKo: '예비 기초 (Starter)',
    minTheta: -Infinity,
    maxTheta: -1.75,
    conversationBook: 'Basic A (Unit 1 start + Phonics support)',
    conversationBookKo: 'Basic A (Unit 1 시작 + 파닉스 병행)',
    wordMasterList: 'Word Master 100',
    grammarLane: 'ZAP Green 1 (Starter)',
    decodableBand: 'Decodable Books 1–20',
    readingLevel: 'MRJ Reading Level A',
    typingStage: 'Operation Override L01–L10',
  },
  {
    level: 2,
    code: 'L2',
    nameEn: 'Basic A',
    nameKo: 'Basic A (기초 1)',
    minTheta: -1.75,
    maxTheta: -1.2,
    conversationBook: 'Basic A',
    conversationBookKo: 'Basic A 회화 과정',
    wordMasterList: 'Word Master 100',
    grammarLane: 'ZAP Green 1–2',
    decodableBand: 'Decodable Books 1–20',
    readingLevel: 'MRJ Reading Level A',
    typingStage: 'Operation Override L01–L15',
  },
  {
    level: 3,
    code: 'L3',
    nameEn: 'Basic B',
    nameKo: 'Basic B (기초 2)',
    minTheta: -1.2,
    maxTheta: -0.65,
    conversationBook: 'Basic B',
    conversationBookKo: 'Basic B 회화 과정',
    wordMasterList: 'Word Master 200',
    grammarLane: 'ZAP Green 2',
    decodableBand: 'Decodable Books 21–40',
    readingLevel: 'MRJ Reading Level B',
    typingStage: 'Operation Override L11–L20',
  },
  {
    level: 4,
    code: 'L4',
    nameEn: 'Basic C',
    nameKo: 'Basic C (기초 3)',
    minTheta: -0.65,
    maxTheta: -0.1,
    conversationBook: 'Basic C',
    conversationBookKo: 'Basic C 회화 과정',
    wordMasterList: 'Word Master 300',
    grammarLane: 'ZAP Green 3',
    decodableBand: 'Decodable Books 41–60',
    readingLevel: 'MRJ Reading Level C',
    typingStage: 'Operation Override L21–L30',
  },
  {
    level: 5,
    code: 'L5',
    nameEn: 'Int 3 A',
    nameKo: 'Int 3 A (중급 입문 1)',
    minTheta: -0.1,
    maxTheta: 0.45,
    conversationBook: 'Int 3 A (or Basic Review)',
    conversationBookKo: 'Int 3 A (또는 Basic Review 복습)',
    wordMasterList: 'Word Master 500',
    grammarLane: 'ZAP Green 4 / ZAP Blue 1',
    decodableBand: 'Decodable Books 61–80',
    readingLevel: 'MRJ Reading Level D',
    typingStage: 'Operation Override L31–L40',
  },
  {
    level: 6,
    code: 'L6',
    nameEn: 'Int 3 B',
    nameKo: 'Int 3 B (중급 입문 2)',
    minTheta: 0.45,
    maxTheta: 0.95,
    conversationBook: 'Int 3 B',
    conversationBookKo: 'Int 3 B 회화 과정',
    wordMasterList: 'Word Master 500–800',
    grammarLane: 'ZAP Blue 2',
    decodableBand: 'Decodable Books 81–100',
    readingLevel: 'MRJ Reading Level D–E',
    typingStage: 'Typing Kids / typing.com (20+ WPM goal)',
  },
  {
    level: 7,
    code: 'L7',
    nameEn: 'Int 3 C',
    nameKo: 'Int 3 C (중급 입문 3)',
    minTheta: 0.95,
    maxTheta: 1.45,
    conversationBook: 'Int 3 C',
    conversationBookKo: 'Int 3 C 회화 과정',
    wordMasterList: 'Word Master 800',
    grammarLane: 'ZAP Blue 3–4 (Middle School Prep)',
    decodableBand: 'Graduated (Fluent Decoding)',
    readingLevel: 'MRJ Reading Level E',
    typingStage: 'typing.com (25+ WPM goal)',
  },
  {
    level: 8,
    code: 'L8',
    nameEn: 'Int 2 A',
    nameKo: 'Int 2 A (중급 1)',
    minTheta: 1.45,
    maxTheta: 1.95,
    conversationBook: 'Int 2 A (or Int 3 Review)',
    conversationBookKo: 'Int 2 A (또는 Int 3 Review)',
    wordMasterList: 'Word Master 1200',
    grammarLane: 'ZAP Blue 4 / ZAP Red 2 + Middle School Grammar',
    decodableBand: 'Graduated (Fluent Decoding)',
    readingLevel: 'MRJ Reading Level F',
    typingStage: 'typing.com (30+ WPM goal) + Essay',
  },
  {
    level: 9,
    code: 'L9',
    nameEn: 'Int 2 B/C+',
    nameKo: 'Int 2 B/C+ (중상급)',
    minTheta: 1.95,
    maxTheta: Infinity,
    conversationBook: 'Int 2 B / Int 2 C + Daily News / Essay',
    conversationBookKo: 'Int 2 B / Int 2 C + 영자신문·에세이',
    wordMasterList: 'Word Master 1200 / TOEIC Vocabulary',
    grammarLane: 'ZAP Red 2 + Middle School Bekbal / X-10',
    decodableBand: 'Graduated (Fluent Decoding)',
    readingLevel: 'MRJ Reading Level F + Daily ESL News',
    typingStage: 'Fluent + Essay / TOEIC Bridge Ready',
  },
]);

/**
 * Per-domain curriculum recommendations by band (1..6).
 */
export const DOMAIN_BOOK_MAP = Object.freeze({
  conversation: {
    1: { en: 'Basic A (Day 1–6 cycle)', ko: 'Basic A (Day 1–6 과정)' },
    2: { en: 'Basic B (Day 1–6 cycle)', ko: 'Basic B (Day 1–6 과정)' },
    3: { en: 'Basic C (Day 1–6 cycle)', ko: 'Basic C (Day 1–6 과정)' },
    4: { en: 'Basic Review → Int 3 A', ko: 'Basic Review → Int 3 A' },
    5: { en: 'Int 3 B / Int 3 C', ko: 'Int 3 B / Int 3 C' },
    6: { en: 'Int 2 A / Int 2 B', ko: 'Int 2 A / Int 2 B' },
  },
  vocabulary: {
    1: { en: 'Word Master 100', ko: 'Word Master 100 단어장' },
    2: { en: 'Word Master 200', ko: 'Word Master 200 단어장' },
    3: { en: 'Word Master 300', ko: 'Word Master 300 단어장' },
    4: { en: 'Word Master 500', ko: 'Word Master 500 단어장' },
    5: { en: 'Word Master 800', ko: 'Word Master 800 단어장' },
    6: { en: 'Word Master 1200 / TOEIC', ko: 'Word Master 1200 / TOEIC 어휘' },
  },
  grammar: {
    1: { en: 'ZAP Green 1–2', ko: 'ZAP Green 1–2 (기초 문법)' },
    2: { en: 'ZAP Green 3', ko: 'ZAP Green 3' },
    3: { en: 'ZAP Green 4', ko: 'ZAP Green 4' },
    4: { en: 'ZAP Blue 2', ko: 'ZAP Blue 2 (중등 기초)' },
    5: { en: 'ZAP Blue 3–4', ko: 'ZAP Blue 3–4 (중등 핵심)' },
    6: { en: 'ZAP Red 2 + Middle School Tests', ko: 'ZAP Red 2 + 중등 내신 문법' },
  },
  phonics: {
    1: { en: 'Decodable Books 1–20 (Letter Sounds)', ko: '디코더블 1–20권 (알파벳 음가)' },
    2: { en: 'Decodable Books 21–40 (Short Vowels & CVC)', ko: '디코더블 21–40권 (단모음·CVC)' },
    3: { en: 'Decodable Books 41–60 (Blends & Digraphs)', ko: '디코더블 41–60권 (자음군·이중자음)' },
    4: { en: 'Decodable Books 61–80 (Long Vowels)', ko: '디코더블 61–80권 (장모음)' },
    5: { en: 'Decodable Books 81–100 (Vowel Teams)', ko: '디코더블 81–100권 (이중모음)' },
    6: { en: 'Phonics Complete → Reading Fluency', ko: '파닉스 수료 → 읽기 유창성' },
  },
  reading: {
    1: { en: 'MRJ Reading Level A', ko: 'MRJ 읽기 Level A' },
    2: { en: 'MRJ Reading Level B', ko: 'MRJ 읽기 Level B' },
    3: { en: 'MRJ Reading Level C', ko: 'MRJ 읽기 Level C' },
    4: { en: 'MRJ Reading Level D', ko: 'MRJ 읽기 Level D' },
    5: { en: 'MRJ Reading Level E', ko: 'MRJ 읽기 Level E' },
    6: { en: 'MRJ Reading Level F + Daily News', ko: 'MRJ 읽기 Level F + 영자신문' },
  },
  typing: {
    1: { en: 'Operation Override L01–L10 (Home Row)', ko: 'Operation Override L01–L10 (기본 자리)' },
    2: { en: 'Operation Override L11–L20 (Core Letters)', ko: 'Operation Override L11–L20 (핵심 자모)' },
    3: { en: 'Operation Override L21–L30 (Words)', ko: 'Operation Override L21–L30 (단어 입력)' },
    4: { en: 'Operation Override L31–L40 (Full Keyboard)', ko: 'Operation Override L31–L40 (전체 자판)' },
    5: { en: 'Typing Kids / typing.com (Speed)', ko: 'Typing Kids / typing.com (속도 향상)' },
    6: { en: 'Fluent Typing → Essay Writing', ko: '유창한 타이핑 → 에세이 작성' },
  },
  speaking: {
    1: { en: 'Day 4 Pronounce (Basic A)', ko: 'Day 4 발음 연습 (Basic A)' },
    2: { en: 'Day 4 Pronounce (Basic B)', ko: 'Day 4 발음 연습 (Basic B)' },
    3: { en: 'Day 4 Pronounce + Day 6 Talk (Basic C)', ko: 'Day 4 발음 + Day 6 회화 (Basic C)' },
    4: { en: 'Day 6 Talk (Int 3)', ko: 'Day 6 인터뷰 회화 (Int 3)' },
    5: { en: 'Day 6 Talk (Int 2)', ko: 'Day 6 인터뷰 회화 (Int 2)' },
    6: { en: 'SpeakPass / TOEIC Speaking Intro', ko: 'SpeakPass / 토익스피킹 입문' },
  },
});

const CAN_DO_STATEMENTS = {
  phonics: {
    low: {
      en: 'Identifies basic single-letter sounds and simple 3-letter words.',
      ko: '기본 알파벳 음가와 간단한 3글자 단어를 구별할 수 있습니다.',
    },
    mid: {
      en: 'Decodes short-vowel words, consonant blends, and common digraphs.',
      ko: '단모음 단어, 자음군 및 기본 이중자음을 해독할 수 있습니다.',
    },
    high: {
      en: 'Fluently decodes long vowels, vowel teams, and multi-syllable words.',
      ko: '장모음, 이중모음 및 다음절 단어를 유창하게 읽을 수 있습니다.',
    },
  },
  vocabulary: {
    low: {
      en: 'Knows everyday starter words (numbers, family, school, colors).',
      ko: '일상 기초 단어(숫자, 가족, 학교, 색깔 등)를 이해합니다.',
    },
    mid: {
      en: 'Understands core elementary vocabulary (300–500 word range).',
      ko: '초등 핵심 어휘(300~500단어 수준)를 이해하고 활용합니다.',
    },
    high: {
      en: 'Recognizes intermediate & academic words (800–1200+ word range).',
      ko: '중등 및 학습 어휘(800~1200단어 이상)를 폭넓게 이해합니다.',
    },
  },
  grammar: {
    low: {
      en: 'Uses basic "be" verbs, simple present sentences, and pronouns.',
      ko: '기본 be동사, 현재시제 문장 및 대명사를 사용할 수 있습니다.',
    },
    mid: {
      en: 'Applies past/future tenses, prepositions, and sentence connectors.',
      ko: '과거·미래 시제, 전치사 및 기본 접속사를 문장에 적용할 수 있습니다.',
    },
    high: {
      en: 'Handles complex structures (perfect tense, modals, relative clauses).',
      ko: '현재완료, 조동사, 관계대명사 등 중등 복합 문법을 다룰 수 있습니다.',
    },
  },
  conversation: {
    low: {
      en: 'Responds to simple classroom greetings and everyday questions.',
      ko: '간단한 교실 인사와 일상적인 질문에 대답할 수 있습니다.',
    },
    mid: {
      en: 'Follows multi-turn everyday conversations and requests.',
      ko: '일상적인 대화 흐름과 요청 사항을 이해하고 반응할 수 있습니다.',
    },
    high: {
      en: 'Handles nuanced social situations, opinions, and detailed responses.',
      ko: '의견 표현과 구체적인 상황 대화를 자연스럽게 이해하고 응답합니다.',
    },
  },
  reading: {
    low: {
      en: 'Reads short 3–4 sentence stories and finds direct facts.',
      ko: '3~4문장의 짧은 이야기를 읽고 핵심 사실을 찾을 수 있습니다.',
    },
    mid: {
      en: 'Reads short paragraphs and understands main ideas and sequence.',
      ko: '짧은 문단을 읽고 중심 내용과 사건의 순서를 파악할 수 있습니다.',
    },
    high: {
      en: 'Reads multi-paragraph passages and draws inferences from context.',
      ko: '여러 문단의 글을 읽고 문맥을 통해 추론하고 요약할 수 있습니다.',
    },
  },
  typing: {
    low: {
      en: 'Finds individual keys and types short phonetic words accurately.',
      ko: '개별 알파벳 자판을 찾아 짧은 파닉스 단어를 입력할 수 있습니다.',
    },
    mid: {
      en: 'Types familiar English words cleanly with growing rhythm.',
      ko: '익숙한 영어 단어를 안정적으로 타이핑하고 철자를 맞출 수 있습니다.',
    },
    high: {
      en: 'Types full words and short responses accurately without hesitation.',
      ko: '단어와 짧은 영어 문장을 망설임 없이 정확하게 입력할 수 있습니다.',
    },
  },
  speaking: {
    low: {
      en: 'Reads short familiar words aloud with teacher encouragement.',
      ko: '익숙한 짧은 단어를 소리 내어 읽으려 시도합니다.',
    },
    mid: {
      en: 'Reads short sentences aloud with clear, understandable pacing.',
      ko: '짧은 문장을 이해하기 쉬운 속도로 소리 내어 읽을 수 있습니다.',
    },
    high: {
      en: 'Reads connected sentences aloud smoothly and expressively.',
      ko: '이어지는 문장을 자연스럽고 자신감 있게 소리 내어 읽습니다.',
    },
  },
};

const WORKING_ON_STATEMENTS = {
  phonics: {
    en: 'Strengthening vowel patterns and multi-syllable decoding accuracy.',
    ko: '모음 패턴과 다음절 단어 해독의 정확도를 높이는 연습이 필요합니다.',
  },
  vocabulary: {
    en: 'Expanding active word knowledge into the next Word Master band.',
    ko: '다음 단계 Word Master 어휘군으로 어휘 폭을 넓히는 것이 좋습니다.',
  },
  grammar: {
    en: 'Building consistent tense, agreement, and sentence-structure accuracy.',
    ko: '시제, 수 일치, 문장 어순의 일관된 정확도를 다지는 연습이 필요합니다.',
  },
  conversation: {
    en: 'Practicing natural question-and-answer patterns in Day 5 & Day 6.',
    ko: 'Day 5·Day 6 과정을 통해 자연스러운 질의응답 패턴을 익혀야 합니다.',
  },
  reading: {
    en: 'Reading longer passages and checking main idea plus inference questions.',
    ko: '조금 더 긴 지문을 읽고 주제 파악과 추론 문제를 연습하면 좋습니다.',
  },
  typing: {
    en: 'Building touch-typing fluency and spelling speed on the keyboard.',
    ko: '키보드 타이핑 유창성과 정확한 영어 철자 입력 연습이 필요합니다.',
  },
  speaking: {
    en: 'Building read-aloud confidence and phrasing in Day 4 Pronounce.',
    ko: 'Day 4 발음 연습을 통해 소리 내어 읽는 자신감과 끊어 읽기를 길러야 합니다.',
  },
};

function tierForBand(band) {
  if (band <= 2) return 'low';
  if (band <= 4) return 'mid';
  return 'high';
}

/**
 * Default domain weights for computing the combined placement level.
 */
export const GOAL_WEIGHTS = Object.freeze({
  general: {
    conversation: 0.24,
    vocabulary: 0.22,
    grammar: 0.22,
    reading: 0.20,
    phonics: 0.08,
    typing: 0.04,
  },
  elementary: {
    phonics: 0.28,
    vocabulary: 0.22,
    conversation: 0.22,
    reading: 0.16,
    grammar: 0.08,
    typing: 0.04,
  },
  middle_school: {
    grammar: 0.34,
    reading: 0.26,
    vocabulary: 0.24,
    conversation: 0.12,
    typing: 0.04,
  },
  toeic_bridge: {
    reading: 0.32,
    vocabulary: 0.28,
    grammar: 0.24,
    conversation: 0.16,
  },
});

/**
 * Compute combined placement level, per-domain recommendations,
 * 3 strengths, and 3 next steps from a finished session summary.
 */
export function buildPlacementProfile(domainResults, goal = 'general') {
  const weights = GOAL_WEIGHTS[goal] || GOAL_WEIGHTS.general;
  const tested = Object.entries(domainResults).filter(([, r]) => r && r.itemsAnswered > 0);

  let weightedSum = 0;
  let totalWeight = 0;
  for (const [dom, res] of tested) {
    const w = weights[dom] ?? 0.1;
    // Precision-aware weighting: domains with lower SE carry slightly more weight
    const reliability = 1 / Math.max(0.25, res.se * res.se);
    const effW = w * Math.min(2.5, Math.sqrt(reliability));
    weightedSum += res.theta * effW;
    totalWeight += effW;
  }

  const compositeTheta = totalWeight > 0 ? Number((weightedSum / totalWeight).toFixed(3)) : 0;
  const overall =
    OVERALL_LEVELS.find((l) => compositeTheta >= l.minTheta && compositeTheta < l.maxTheta) ||
    OVERALL_LEVELS[3];

  const domainProfile = {};
  for (const [dom, res] of tested) {
    const band = thetaToBand(res.theta);
    const tier = tierForBand(band);
    const rec = DOMAIN_BOOK_MAP[dom]?.[band] || { en: `Band ${band}`, ko: `${band}단계` };
    domainProfile[dom] = {
      domain: dom,
      labelEn: DOMAIN_LABELS[dom]?.en || dom,
      labelKo: DOMAIN_LABELS[dom]?.ko || dom,
      theta: res.theta,
      se: res.se,
      band,
      itemsAnswered: res.itemsAnswered,
      correctCount: res.correctCount,
      accuracyPct: res.itemsAnswered ? Math.round((100 * res.correctCount) / res.itemsAnswered) : 0,
      recommendation: rec,
      canDo: CAN_DO_STATEMENTS[dom]?.[tier] || { en: '', ko: '' },
      workingOn: WORKING_ON_STATEMENTS[dom] || { en: '', ko: '' },
    };
  }

  // Sort tested domains by theta to extract top 3 strengths and top 3 next steps
  const ranked = Object.values(domainProfile).sort((a, b) => b.theta - a.theta);
  const strengths = ranked.slice(0, 3).map((d) => ({
    domain: d.domain,
    en: `${d.labelEn} (Band ${d.band}/6): ${d.canDo.en}`,
    ko: `${d.labelKo} (${d.band}/6단계): ${d.canDo.ko}`,
  }));

  const lowestFirst = [...ranked].reverse();
  const nextSteps = lowestFirst.slice(0, 3).map((d) => ({
    domain: d.domain,
    en: `${d.labelEn} → Start ${d.recommendation.en}. ${d.workingOn.en}`,
    ko: `${d.labelKo} → ${d.recommendation.ko} 추천. ${d.workingOn.ko}`,
  }));

  // Advisory flags for Middle School (Bekbal/X-10) and TOEIC Bridge
  const grammarBand = domainProfile.grammar?.band ?? thetaToBand(compositeTheta);
  const readingBand = domainProfile.reading?.band ?? thetaToBand(compositeTheta);
  const vocabBand = domainProfile.vocabulary?.band ?? thetaToBand(compositeTheta);

  const advisories = [];
  if (grammarBand >= 4 && readingBand >= 4) {
    advisories.push({
      track: 'middle_school',
      en: 'Ready for Middle School Grammar & Bekbal (100발100중) / X-10 unit practice.',
      ko: '중등 영문법 및 100발100중 / X-10 단원 연습 진입이 가능합니다.',
    });
  }
  if (overall.level >= 7 && vocabBand >= 5 && readingBand >= 5) {
    advisories.push({
      track: 'toeic_bridge',
      en: 'Ready for Step Up TOEIC Bridge (Basic/Intermediate LC & RC).',
      ko: 'Step Up TOEIC Bridge (Basic/Int LC·RC) 과정 진입이 가능합니다.',
    });
  }

  return {
    goal,
    compositeTheta,
    overall,
    domains: domainProfile,
    strengths,
    nextSteps,
    advisories,
  };
}
