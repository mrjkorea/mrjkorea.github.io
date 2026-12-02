/**
 * MRJ Placement v2 — Prototype Single-Page UI
 *
 * Plain ES module, zero dependencies, runs offline from static files.
 * Loads existing v1 banks from ../data/*.json plus starter typing/speaking items,
 * runs the staged continuous adaptive session, posts results via MRJ_SCORES,
 * and renders a printable bilingual (EN/KO) A4 parent report.
 */

import { adaptV1Bank, getOriginalStarterItems, isUsableItem } from './adapters.mjs';
import { createSession } from './engine.mjs';
import { DOMAIN_LABELS } from './curriculum.mjs';
import { renderParentReportHtml } from './report.mjs';
import { postPlacementV2Results } from './scores.mjs';

const appEl = document.getElementById('app');

/* One combined bank, built from every pool we own by placement/v2/build-bank.mjs. */
const BANK_PATH = '../data/bank-v2.json';
/* Fallback: the five v1 part banks, if the combined bank has not been built yet. */
const BANK_SOURCES = [
  { domain: 'conversation', path: '../data/conversation.json' },
  { domain: 'wordmaster', path: '../data/wordmaster.json' },
  { domain: 'grammar', path: '../data/grammar.json' },
  { domain: 'phonics', path: '../data/phonics.json' },
  { domain: 'reading', path: '../data/reading.json' },
];

const GOALS = [
  { id: 'general', title: 'All-Round (General)', ko: '종합 평가 (기본)', desc: 'Conversation, Vocabulary, Grammar, Reading, Phonics' },
  { id: 'elementary', title: 'Elementary / Phonics', ko: '초등·파닉스 중심', desc: 'Extra focus on Phonics, Vocabulary & Basic Conversation' },
  { id: 'middle_school', title: 'Middle School Prep', ko: '중등 내신·문법 중심', desc: 'Deeper Grammar, Reading & Vocabulary precision' },
  { id: 'toeic_bridge', title: 'TOEIC Bridge Track', ko: 'TOEIC Bridge 준비', desc: 'Reading, Vocabulary, Grammar & Conversation' },
];

let allItems = [];
let selectedGoal = 'general';
let includeSpeaking = false;
let studentName = '';
let session = null;
let currentItem = null;
let itemShownAt = 0;

function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  }[c]));
}

function speakText(text, lang = 'en-US') {
  if (!('speechSynthesis' in window) || !text) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech synthesis errors
  }
}

async function loadBanks() {
  let loaded = [];
  try {
    const res = await fetch(BANK_PATH);
    if (res.ok) {
      const bank = await res.json();
      loaded = (bank.items || []).filter(isUsableItem);
    }
  } catch {
    // fall through to the v1 banks below
  }
  if (!loaded.length) {
    for (const src of BANK_SOURCES) {
      try {
        const res = await fetch(src.path);
        if (!res.ok) continue;
        const raw = await res.json();
        loaded.push(...adaptV1Bank(raw, src.domain, `placement/data/${src.domain}.json`).filter(isUsableItem));
      } catch {
        // continue if one file is unavailable
      }
    }
    loaded.push(...getOriginalStarterItems());
  }
  allItems = loaded;

  const auth = window.MRJ_AUTH || window.MRJSignin;
  if (auth && typeof auth.student === 'function') {
    studentName = auth.student() || '';
  }
  renderStart();
}

function countByDomain(items) {
  const counts = {};
  for (const it of items) {
    counts[it.domain] = (counts[it.domain] || 0) + 1;
  }
  return counts;
}

function renderStart() {
  const counts = countByDomain(allItems);
  const pills = Object.entries(counts)
    .map(([d, n]) => `<span class="bank-stat-pill">${esc(DOMAIN_LABELS[d]?.en || d)}: ${n} items</span>`)
    .join('');

  appEl.innerHTML = `
    <section class="card">
      <h1>Start Adaptive Placement <span class="ko">/ 맞춤형 배치 평가 시작</span></h1>
      <p>
        This adaptive test starts with a short check across skills, then adjusts difficulty to find your exact MRJ level.
        <span class="ko">짧은 영역별 확인으로 시작하여 학생 수준에 맞춰 난이도를 자동 조절합니다.</span>
      </p>

      <div class="form-grid">
        <div class="field">
          <label for="student-name">Student Name / 학생 이름</label>
          <input id="student-name" type="text" placeholder="e.g. Minjun / 김민준" value="${esc(studentName)}">
        </div>

        <div class="field">
          <label>Placement Track / 평가 목표</label>
          <div class="goal-grid">
            ${GOALS.map(
              (g) => `
              <button type="button" class="goal-card ${g.id === selectedGoal ? 'active' : ''}" data-goal="${g.id}">
                <strong>${esc(g.title)}</strong>
                <span>${esc(g.ko)}</span>
                <span>${esc(g.desc)}</span>
              </button>`
            ).join('')}
          </div>
        </div>

        <label style="display:flex;align-items:center;gap:8px;font-size:14px;cursor:pointer;">
          <input type="checkbox" id="opt-speaking" ${includeSpeaking ? 'checked' : ''}>
          <span>Include optional Read-Aloud speaking check (teacher/self check, never accent-scored) / 선택형 소리 내어 읽기 포함</span>
        </label>
      </div>

      <div class="btn-row">
        <button type="button" class="btn primary" id="btn-start">Begin Placement Test / 평가 시작</button>
      </div>
      <p id="sign-in-note" class="ko" hidden></p>
      <p class="bank-stats-note">Typing is not scored here — go to the Typing practice on typing.com.
        <a href="../../#placement/typing">Open Typing practice / 타이핑 연습</a> ·
        <a href="../../#scores">My scores / 내 점수</a></p>

      <div class="bank-stats" aria-label="Loaded item counts">
        ${pills}
      </div>
    </section>
  `;

  appEl.querySelectorAll('.goal-card').forEach((btn) => {
    btn.onclick = () => {
      selectedGoal = btn.dataset.goal;
      renderStart();
    };
  });

  appEl.querySelector('#opt-speaking').onchange = (e) => {
    includeSpeaking = e.target.checked;
  };

  appEl.querySelector('#btn-start').onclick = () => {
    const inputVal = appEl.querySelector('#student-name').value.trim();
    studentName = inputVal || studentName || 'Student';
    const auth = window.MRJ_AUTH || window.MRJSignin;
    const signedIn = !!(auth && typeof auth.student === 'function' && auth.student());
    const previewOn = !!(auth && (auth.preview || auth.previewStub));
    if (!signedIn && !previewOn) {
      const box = appEl.querySelector('#sign-in-note');
      box.hidden = false;
      box.innerHTML =
        'Sign in on Study World first, so this result is saved to your score book. ' +
        '<a href="../../#home"><strong>Open Study World and sign in / 로그인하기</strong></a><br>' +
        '<span class="ko">결과 저장을 위해 Study World에서 먼저 로그인하세요.</span>';
      return;
    }
    startSession();
  };
}

function startSession() {
  const pool = includeSpeaking ? allItems : allItems.filter((it) => it.domain !== 'speaking');
  const opts = {
    goal: selectedGoal,
    seed: Date.now() % 1000000,
  };
  if (includeSpeaking) {
    const base = {
      general: ['conversation', 'vocabulary', 'grammar', 'reading', 'phonics', 'speaking'],
      elementary: ['phonics', 'vocabulary', 'conversation', 'reading', 'grammar', 'speaking'],
      middle_school: ['grammar', 'reading', 'vocabulary', 'conversation', 'speaking'],
      toeic_bridge: ['reading', 'vocabulary', 'grammar', 'conversation', 'speaking'],
    }[selectedGoal];
    opts.domains = base.map((id) =>
      id === 'speaking' ? { id, minItems: 3, maxItems: 5, targetSE: 0.55 } : { id, minItems: 6, maxItems: 12, targetSE: 0.45 }
    );
  }
  session = createSession(pool, opts);
  currentItem = session.nextItem();
  itemShownAt = Date.now();
  renderQuestion();
}

function renderQuestion() {
  if (!currentItem) {
    renderResults();
    return;
  }
  const prog = session.getProgress();
  const domLabel = DOMAIN_LABELS[currentItem.domain] || { en: currentItem.domain, ko: '' };
  const stageLabel =
    prog.stage === 'screener'
      ? 'Stage 1 · Quick Screener / 1단계 기초 확인'
      : prog.stage === 'foundation_exit'
        ? 'Foundation Check / 기초 맞춤 확인'
        : 'Stage 2 · Adaptive Deep Check / 2단계 맞춤형 평가';

  const passageHtml = currentItem.passage
    ? `<div class="passage-box">${esc(currentItem.passage)}</div>`
    : '';

  const audioHtml = currentItem.audio?.ttsText
    ? `<div class="audio-row"><button type="button" class="btn ghost" id="btn-play-audio">Play Word / 듣기</button></div>`
    : '';

  let inputHtml = '';
  if (currentItem.type === 'mc' || currentItem.type === 'passage_mc' || (currentItem.type === 'listening' && currentItem.choices)) {
    inputHtml = `
      <div class="choices-list">
        ${currentItem.choices
          .map(
            (c, i) =>
              `<button type="button" class="choice-btn" data-choice="${i}">${esc(c)}</button>`
          )
          .join('')}
      </div>`;
  } else if (currentItem.type === 'typing' || currentItem.type === 'short_answer') {
    inputHtml = `
      <form class="typing-form" id="typing-form">
        <input class="typing-input" id="typing-input" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type your answer here… / 답을 입력하세요" required>
        <div class="btn-row">
          <button type="submit" class="btn primary">Submit / 제출</button>
        </div>
      </form>`;
  } else if (currentItem.type === 'speaking') {
    const scale = currentItem.rubric?.scale || [];
    inputHtml = `
      <p class="ko">${esc(currentItem.rubric?.fairnessNote || '')}</p>
      <div class="choices-list">
        ${scale
          .map(
            (s) =>
              `<button type="button" class="choice-btn" data-choice="${s.score}"><strong>${esc(s.en)}</strong><br><span class="ko">${esc(s.ko)}</span></button>`
          )
          .join('')}
      </div>`;
  }

  appEl.innerHTML = `
    <section class="card">
      <div class="progress-wrap">
        <div class="progress-top">
          <span>${esc(stageLabel)}</span>
          <span>Item ${prog.answered + 1} / ~${prog.estimatedTotal}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${prog.pct}%"></div>
        </div>
      </div>

      <span class="domain-chip">${esc(domLabel.en)} · ${esc(domLabel.ko)}</span>
      ${passageHtml}
      ${audioHtml}
      <h2 class="question-prompt">${esc(currentItem.prompt)}</h2>
      ${currentItem.promptKo ? `<p class="question-ko">${esc(currentItem.promptKo)}</p>` : ''}
      ${inputHtml}
    </section>
  `;

  const audioBtn = appEl.querySelector('#btn-play-audio');
  if (audioBtn) {
    audioBtn.onclick = () => speakText(currentItem.audio.ttsText, currentItem.audio.lang || 'en-US');
  }

  appEl.querySelectorAll('.choice-btn').forEach((btn) => {
    btn.onclick = () => {
      const val = Number(btn.dataset.choice);
      advance(val);
    };
  });

  const form = appEl.querySelector('#typing-form');
  if (form) {
    const input = appEl.querySelector('#typing-input');
    input.focus();
    form.onsubmit = (e) => {
      e.preventDefault();
      advance(input.value);
    };
  }
}

function advance(response) {
  const rtMs = Date.now() - itemShownAt;
  session.submitAnswer(currentItem.id, response, { rtMs });
  currentItem = session.nextItem();
  itemShownAt = Date.now();
  renderQuestion();
}

async function renderResults() {
  const summary = session.getSummary();
  const replayLog = session.getReplayLog();
  const reportHtml = renderParentReportHtml(summary, { studentName });

  appEl.innerHTML = `
    <section class="card no-print">
      <h1>Placement Complete! <span class="ko">/ 배치 평가 완료</span></h1>
      <p>Review the bilingual parent report below, print a clean A4 copy, or download the deterministic replay log.</p>
      <div class="btn-row">
        <button type="button" class="btn primary" id="btn-print">Print Parent Report (A4) / 학부모 결과표 인쇄</button>
        <button type="button" class="btn accent" id="btn-replay-dl">Download Replay JSON</button>
        <button type="button" class="btn ghost" id="btn-restart">New Session / 다시 평가</button>
        <a class="btn ghost" href="../../#scores">My scores / 내 점수</a>
      </div>
      <div id="score-status" class="score-status">Saving score status…</div>
    </section>
    ${reportHtml}
  `;

  appEl.querySelector('#btn-print').onclick = () => window.print();
  appEl.querySelector('#btn-restart').onclick = () => renderStart();
  appEl.querySelector('#btn-replay-dl').onclick = () => {
    const blob = new Blob([JSON.stringify(replayLog, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mrj-placement-v2-replay-${summary.seed}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusEl = appEl.querySelector('#score-status');
  const posted = await postPlacementV2Results(summary, { window, events: replayLog.events });
  if (posted.length > 0) {
    statusEl.textContent = `Saved ${posted.length} row(s) to MRJ Classroom Metrics (itemType: placement_v2).`;
  } else {
    statusEl.textContent = 'Offline / Preview mode — results shown locally (not posted until signed in on live site).';
  }
}

loadBanks();
