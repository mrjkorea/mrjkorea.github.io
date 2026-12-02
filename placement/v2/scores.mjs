/**
 * MRJ Placement v2 — Score Book Writer
 *
 * Reuses the existing window.MRJ_SCORES.post() contract (placement/mrj-scores.js)
 * without altering any v1 rows in ClassroomMetrics:
 *  - program:  'placement'
 *  - itemType: 'placement_v2'   (v1 rows use 'placement_part')
 *  - metadata: { domain, level, theta, se, attempt, ... }
 *
 * Never posts when signed out or in local preview mode.
 */

function getAuth(win) {
  return (win && (win.MRJ_AUTH || win.MRJSignin)) || null;
}

function getStudent(win, overrideStudent) {
  if (overrideStudent) return String(overrideStudent).trim();
  const a = getAuth(win);
  return a && typeof a.student === 'function' ? String(a.student() || '').trim() : '';
}

function isPreview(win) {
  const a = getAuth(win);
  return !!(a && (a.preview || a.previewStub));
}

export function nextV2Attempt(win, student, key) {
  const storageKey = `placement.v2.attempt.${student}.${key}`;
  let n = 0;
  try {
    n = parseInt(win?.localStorage?.getItem(storageKey) || '0', 10) || 0;
  } catch {
    n = 0;
  }
  n += 1;
  try {
    win?.localStorage?.setItem(storageKey, String(n));
  } catch {
    // ignore storage quota errors
  }
  return n;
}

/**
 * Post finished Placement v2 results to MRJ_SCORES:
 *  - One combined summary row (domain: 'overall', itemId: 'v2|overall|L<n>')
 *  - One row per tested domain (itemId: 'v2|<domain>|band-<n>')
 *
 * Returns an array of post responses (or [] if skipped due to signed-out/preview).
 */
export async function postPlacementV2Results(summary, opts = {}) {
  const win = opts.window || (typeof window !== 'undefined' ? window : null);
  const scores = opts.scoresClient || (win && win.MRJ_SCORES);
  const student = getStudent(win, opts.student);

  if (!scores || typeof scores.post !== 'function' || !student || (!opts.allowPreview && isPreview(win))) {
    return [];
  }

  const profile = summary.profile;
  const sessionId = opts.sessionId || `pv2-${summary.seed}-${summary.startedAt}`;
  const overallAttempt = nextV2Attempt(win, student, 'overall');
  const durationSeconds = Math.max(
    1,
    Math.round(((summary.finishedAt || Date.now()) - (summary.startedAt || Date.now())) / 1000)
  );

  // Per-question log, so each question's real difficulty can be learned from real attempts later.
  // Format: itemId=1|0 joined by ';' — the question id is the stable bank id, not a band.
  const itemLogByDomain = {};
  for (const ev of opts.events || []) {
    if (!ev || !ev.itemId || !ev.domain) continue;
    (itemLogByDomain[ev.domain] ||= []).push(`${ev.itemId}=${ev.correct ? 1 : 0}`);
  }

  const payloads = [];

  // 1. Combined overall placement row
  payloads.push({
    student: opts.student || undefined,
    program: 'placement',
    appName: 'MRJ Placement v2',
    source: 'mrj-placement-v2',
    bookTitle: 'MRJ Placement v2',
    courseName: 'MRJ Placement v2',
    unitId: 'placement_v2|overall',
    assignmentId: 'placement_v2|overall',
    unitTitle: 'Overall Placement',
    itemId: `v2|overall|${profile.overall.code}`,
    itemType: 'placement_v2',
    scoreValue: summary.totalCorrect,
    scoreMax: summary.totalAnswered,
    scorePct: summary.overallAccuracyPct,
    correctness:
      summary.totalAnswered > 0 && summary.totalCorrect === summary.totalAnswered
        ? 'correct'
        : summary.totalCorrect > 0
          ? 'partial'
          : 'incorrect',
    attemptIndex: overallAttempt,
    completed: true,
    durationSeconds,
    metadata: {
      domain: 'overall',
      level: profile.overall.nameEn,
      levelCode: profile.overall.code,
      levelNumber: profile.overall.level,
      theta: profile.compositeTheta,
      se: null,
      attempt: overallAttempt,
      goal: summary.goal,
      earlyExit: summary.earlyExitTriggered,
      sessionId,
      recommendedBook: profile.overall.conversationBook,
      itemLog: Object.values(itemLogByDomain).flat().slice(0, 160).join(';'),
      itemLogFormat: 'itemId=1;itemId=0 (1 = correct)',
    },
  });

  // 2. Per-domain rows
  for (const [domain, d] of Object.entries(profile.domains)) {
    const domAttempt = nextV2Attempt(win, student, domain);
    payloads.push({
      student: opts.student || undefined,
      program: 'placement',
      appName: 'MRJ Placement v2',
      source: 'mrj-placement-v2',
      bookTitle: 'MRJ Placement v2',
      courseName: 'MRJ Placement v2',
      unitId: `placement_v2|${domain}`,
      assignmentId: `placement_v2|${domain}`,
      unitTitle: d.labelEn,
      itemId: `v2|${domain}|band-${d.band}`,
      itemType: 'placement_v2',
      scoreValue: d.correctCount,
      scoreMax: d.itemsAnswered,
      scorePct: d.accuracyPct,
      correctness:
        d.itemsAnswered > 0 && d.correctCount === d.itemsAnswered
          ? 'correct'
          : d.correctCount > 0
            ? 'partial'
            : 'incorrect',
      attemptIndex: domAttempt,
      completed: true,
      metadata: {
        domain,
        level: `Band ${d.band}`,
        band: d.band,
        theta: d.theta,
        se: d.se,
        attempt: domAttempt,
        goal: summary.goal,
        sessionId,
        recommendation: d.recommendation.en,
        itemLog: (itemLogByDomain[domain] || []).slice(0, 120).join(';'),
        itemLogFormat: 'itemId=1;itemId=0 (1 = correct)',
      },
    });
  }

  const results = [];
  for (const payload of payloads) {
    try {
      const res = await scores.post(payload);
      results.push({ ok: true, itemId: payload.itemId, res });
    } catch (err) {
      results.push({ ok: false, itemId: payload.itemId, error: String(err) });
    }
  }
  return results;
}
