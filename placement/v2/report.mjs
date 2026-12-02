/**
 * MRJ Placement v2 — Printable Bilingual (English + Korean) A4 Parent Report
 *
 * Generates self-contained semantic HTML designed to print cleanly on a single A4 page
 * with zero site navigation, zero Lexile/AR branding, and clear parent takeaways.
 */

function esc(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  }[c]));
}

function thetaToBarPct(theta) {
  const clamped = Math.max(-3, Math.min(3, Number(theta) || 0));
  return Math.round(((clamped + 3) / 6) * 100);
}

/**
 * Render the bilingual A4 parent report HTML string.
 */
export function renderParentReportHtml(summary, opts = {}) {
  const studentName = opts.studentName || 'Student';
  const dateStr = opts.dateStr || new Date(summary.finishedAt || Date.now()).toLocaleDateString('en-CA');
  const { profile } = summary;
  const ov = profile.overall;
  const domainList = Object.values(profile.domains);

  const domainRows = domainList
    .map((d) => {
      const pct = thetaToBarPct(d.theta);
      const conf = d.se <= 0.48 ? 'High / 높음' : d.se <= 0.65 ? 'Medium / 보통' : 'Initial / 기초추정';
      return `
        <tr>
          <td>
            <strong>${esc(d.labelEn)}</strong><br>
            <span class="rpt-ko">${esc(d.labelKo)}</span>
          </td>
          <td>
            <strong>Band ${d.band} / 6</strong>
            <div class="rpt-bar"><span style="width:${pct}%"></span></div>
            <span class="rpt-meta">${d.itemsAnswered} items · ${d.correctCount} correct · &theta; ${d.theta.toFixed(2)} (&plusmn;${d.se.toFixed(2)}) · ${conf}</span>
          </td>
          <td>
            <div>${esc(d.recommendation.en)}</div>
            <div class="rpt-ko">${esc(d.recommendation.ko)}</div>
          </td>
        </tr>`;
    })
    .join('');

  const canDoItems = domainList
    .slice(0, 4)
    .map(
      (d) =>
        `<li><strong>${esc(d.labelEn)}:</strong> ${esc(d.canDo.en)}<br><span class="rpt-ko">${esc(d.canDo.ko)}</span></li>`
    )
    .join('');

  const workingOnItems = domainList
    .slice(-3)
    .map(
      (d) =>
        `<li><strong>${esc(d.labelEn)}:</strong> ${esc(d.workingOn.en)}<br><span class="rpt-ko">${esc(d.workingOn.ko)}</span></li>`
    )
    .join('');

  const strengthsHtml = profile.strengths
    .map((s) => `<li>${esc(s.en)}<br><span class="rpt-ko">${esc(s.ko)}</span></li>`)
    .join('');

  const nextStepsHtml = profile.nextSteps
    .map((s) => `<li>${esc(s.en)}<br><span class="rpt-ko">${esc(s.ko)}</span></li>`)
    .join('');

  const advisoryHtml = profile.advisories.length
    ? `<div class="rpt-advisory">
        <strong>Track Advisory / 심화 과정 안내:</strong>
        ${profile.advisories.map((a) => `<span>${esc(a.en)} <em class="rpt-ko">(${esc(a.ko)})</em></span>`).join(' · ')}
      </div>`
    : '';

  const earlyNote = summary.earlyExitTriggered
    ? `<p class="rpt-note"><strong>Gentle Foundation Check / 기초 맞춤 종료:</strong> The test finished early to keep the session comfortable and focused on foundational phonics and starter words. / 학생이 부담 없이 응시할 수 있도록 파닉스와 기초 어휘 중심으로 조기 종료되었습니다.</p>`
    : '';

  return `
<section class="mrj-parent-report" aria-label="MRJ English Placement Report">
  <header class="rpt-header">
    <div>
      <div class="rpt-brand">MRJ ENGLISH · PLACEMENT REPORT</div>
      <h1>배치 평가 결과표 · Student Placement Summary</h1>
    </div>
    <div class="rpt-student-meta">
      <div><strong>Student / 학생:</strong> ${esc(studentName)}</div>
      <div><strong>Date / 평가일:</strong> ${esc(dateStr)}</div>
      <div><strong>Items / 문항 수:</strong> ${summary.totalAnswered} (${summary.overallAccuracyPct}%)</div>
    </div>
  </header>

  <div class="rpt-hero">
    <div class="rpt-level-badge">
      <span class="rpt-level-code">${esc(ov.code)}</span>
      <div>
        <div class="rpt-level-name">${esc(ov.nameEn)}</div>
        <div class="rpt-ko">${esc(ov.nameKo)}</div>
      </div>
    </div>
    <div class="rpt-rec-grid">
      <div><strong>Conversation / 회화:</strong> ${esc(ov.conversationBook)}</div>
      <div><strong>Vocabulary / 어휘:</strong> ${esc(ov.wordMasterList)}</div>
      <div><strong>Grammar / 문법:</strong> ${esc(ov.grammarLane)}</div>
      <div><strong>Phonics / 파닉스:</strong> ${esc(ov.decodableBand)}</div>
      <div><strong>Reading / 읽기:</strong> ${esc(ov.readingLevel)}</div>
      <div><strong>Typing / 타이핑:</strong> Practice only — typing.com / 연습 링크 (점수 없음)</div>
    </div>
  </div>

  ${earlyNote}
  ${advisoryHtml}

  <table class="rpt-table">
    <thead>
      <tr>
        <th>Domain / 영역</th>
        <th>Estimated Level / 추정 수준</th>
        <th>Recommended Program / 추천 교재·과정</th>
      </tr>
    </thead>
    <tbody>
      ${domainRows}
    </tbody>
  </table>

  <p class="rpt-note"><strong>What this test covers / 이 검사가 재는 것:</strong>
    multiple-choice and short-answer questions in conversation, vocabulary, grammar, reading and phonics.
    It does <strong>not</strong> measure free speaking, writing or listening.
    <span class="rpt-ko">회화·어휘·문법·읽기·파닉스의 선택형·단답형 문항만 측정합니다. 자유 발화(말하기), 쓰기, 듣기는 이 검사에서 측정하지 않습니다.</span>
  </p>

  <div class="rpt-two-col">
    <div class="rpt-box">
      <h2>3 Strengths / 강점 3가지</h2>
      <ol>${strengthsHtml}</ol>
    </div>
    <div class="rpt-box">
      <h2>3 Next Steps / 다음 학습 목표 3가지</h2>
      <ol>${nextStepsHtml}</ol>
    </div>
  </div>

  <div class="rpt-two-col rpt-cando-row">
    <div class="rpt-box">
      <h2>What the Student Can Do / 현재 할 수 있는 것</h2>
      <ul>${canDoItems}</ul>
    </div>
    <div class="rpt-box">
      <h2>Building Next / 앞으로 키워갈 영역</h2>
      <ul>${workingOnItems}</ul>
    </div>
  </div>

  <footer class="rpt-footer">
    <span>MRJ English Adaptive Placement v2 · Original MRJ curriculum levels (no external commercial reading brands)</span>
    <span>${esc(dateStr)}</span>
  </footer>
</section>`.trim();
}
