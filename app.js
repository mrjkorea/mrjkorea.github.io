let C, NEWS = [];
/** Bump when courses.json or news.json changes (GitHub Pages CDN max-age=600). */
const CONFIG_V = '4';
const A = document.getElementById('app'), M = document.getElementById('modal'), P = () => window.StudyProgress;
const im = n => `img/${n}.webp`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function tile(x, cls = '', lazy = false) {
  const inner = `<img src="${im(x.img)}" alt="" width="96" height="96" decoding="async"${lazy ? ' loading="lazy"' : ''}><b>${esc(x.name)}</b>`;
  if (x.room) return `<a class="tile ${cls}" href="#${x.room}">${inner}</a>`;
  if (x.url) return `<a class="tile ${cls}" href="${x.url}" target="_blank" rel="noopener">${inner}</a>`;
  return `<div class="tile soon ${cls}"><span class="badge">Coming soon</span>${inner}</div>`;
}
function resumeCard() {
  const l = P().last(), L = l && l.level && findLevel(l.level); if (!L) return '';
  return `<a class="resume ${L.color}" href="#path/${encodeURIComponent(L.name)}"><img src="${im('conversation')}" alt="" width="64" height="64">
    <span><small>Keep going</small><b>${esc([L.name, l.unit, l.day].filter(Boolean).join(' · '))}</b></span><span class="btn3d go">▶ Continue</span></a>`;
}
function home() {
  A.innerHTML = resumeCard() + `<h2>Pick a course</h2><div class="grid">${C.home.map(x => tile(x)).join('')}</div>
  <h2>Study links</h2><div class="row">${C.links.map(x => tile(x, 'small', true)).join('')}</div>
  <h2 id="bottom">More</h2><div class="row">${C.bottom.map(x => tile(x, 'small', true)).join('')}</div>`;
}
const back = (h, t, where = '', now = '') => `<div class="topbar"><a class="btn3d" href="${h}">⬅ Back</a><div class="where">${where ? `<small>${esc(where)}</small>` : ''}<h2>${t}</h2></div>${now ? `<span class="now">${esc(now)}</span>` : ''}</div>`;
function reviewCourseData(name) {
  const R = C.reviewCourses && C.reviewCourses.courses; return R ? R.find(c => c.name === name) : null;
}
function findLevel(name) {
  const L = C.levels.find(l => l.name === name); if (L) return L;
  const rc = reviewCourseData(name); return rc ? { name: rc.name, color: rc.color, reviewCourse: rc } : null;
}
function conversationLevels() {
  const rc = (C.reviewCourses && C.reviewCourses.courses || []).map(c => ({ name: c.name, color: c.color, reviewCourse: c }));
  return C.levels.concat(rc);
}
window.__studyFindLevel = findLevel;
window.__studyConversationLevels = conversationLevels;
function levelTile(l, here) {
  const short = l.reviewCourse ? 'Review' : l.name.split(' ').pop();
  const S = steps(l).filter(counts), d = S.filter(s => P().isDone(s.id)).length, pct = S.length ? Math.round(100 * d / S.length) : 0;
  return `<a class="tile lv ${l.color}${here ? ' here' : ''}" href="#path/${encodeURIComponent(l.name)}"${here ? ' aria-current="true"' : ''}>${here ? '<span class="badge">★ You are here</span>' : ''}
      <span class="lvl${short.length > 2 ? ' word' : ''}">${esc(short)}</span><b>${esc(l.name)}</b><i class="meter"><em style="width:${pct}%"></em></i><small>${d} / ${S.length} done</small></a>`;
}
function levels() {
  const here = (P().last() || {}).level, bands = [];
  C.levels.forEach(l => { const n = l.name.replace(/ \S+$/, ''); let g = bands.find(b => b.name === n); if (!g) bands.push(g = { name: n, list: [] }); g.list.push(l); });
  const reviews = conversationLevels().filter(l => l.reviewCourse);
  if (reviews.length) bands.push({ name: 'Band review', list: reviews });
  A.innerHTML = back('#home', 'Pick your level', 'Conversation') +
    bands.map(g => `<section class="band"><h3>${esc(g.name)}</h3><div class="levels">${g.list.map(l => levelTile(l, l.name === here)).join('')}</div></section>`).join('');
}
function examUrl(L, u) {
  const X = C.exams; if (!X) return null; const b = X.books[L.name], t = X.tests[u]; if (!b || !t) return null;
  return (L.name.startsWith('Basic') ? X.base.basic : X.base.int) + '#/' + b + '/' + t;
}
// Per-unit deep link when the app supports it ({book} = level book id, {n} = unit number); else the app's index.
// {nn} = 2-digit unit; unitUrlInt = Int-level variant; alias = id rename; missing = no content yet (Coming soon).
function dayUrl(L, u, d) {
  const b = C.exams && C.exams.books[L.name], n = u.replace('Unit ', ''), id = `${b}_u${n}`;
  if (!d.unitUrl || !b) return d.url;
  if ((d.missing || []).includes(id)) return null;
  const t = (!L.name.startsWith('Basic') && d.unitUrlInt) || d.unitUrl, a = d.alias && d.alias[id];
  return (a ? t.replace('{book}_u{n}', a) : t).replace('{book}', b).replace('{nn}', n.padStart(2, '0')).replace('{n}', n);
}
// Song step (new id "<level>|<unit>|Song"; existing step ids unchanged). Song id from the baked catalog map.
function songStep(L, u) {
  const S = C.songs, b = C.exams && C.exams.books[L.name], n = u.replace('Unit ', '');
  const sid = b && (S.ids[`${b}_u${n}`] || S.ids[`${b}_u${n.padStart(2, '0')}`]);
  return { id: `${L.name}|${u}|Song`, unit: u, day: 'Song', label: 'Song', sub: 'Sing along', img: S.img, url: sid ? S.url.replace('{id}', encodeURIComponent(sid)) + `&return=${encodeURIComponent(location.origin + location.pathname + '#path/' + encodeURIComponent(L.name))}&step=${encodeURIComponent(`${L.name}|${u}|Song`)}` : null, song: true, kind: 'day' };
}
function reviewSongUrl(courseName, songId, stepId) {
  const base = C.songs && C.songs.url ? C.songs.url.replace('{id}', encodeURIComponent(songId)) : `https://mrjkorea.github.io/day2-words/songs/play.html?song=${encodeURIComponent(songId)}`;
  return base + `&return=${encodeURIComponent(location.origin + location.pathname + '#path/' + encodeURIComponent(courseName))}&step=${encodeURIComponent(stepId)}`;
}
function reviewSteps(L) {
  const rc = L.reviewCourse, out = [], cn = L.name;
  rc.units.forEach(u => {
    out.push({ id: `${cn}|${u.id}|`, unit: u.id, label: u.id, sub: u.subtitle, kind: 'unit' });
    u.songs.forEach((sid, i) => {
      const n = i + 1, day = `Song ${n}`, id = `${cn}|${u.id}|${day}`;
      out.push({ id, unit: u.id, day, label: 'Song', sub: `Sing along (${n}/6)`, img: C.songs.img, url: reviewSongUrl(cn, sid, id), song: true, kind: 'day' });
    });
    out.push({ id: `${cn}|${u.id}|Review Quiz`, unit: u.id, day: 'Review Quiz', label: 'Review Quiz', sub: 'Word climb mix', img: 'rocket', url: u.quizLive ? u.quiz : null, kind: 'review' });
    out.push({ id: `${cn}|${u.id}|Review Unit Test`, unit: u.id, day: 'Review Unit Test', label: 'Review Unit Test', sub: 'Day 5 mix', img: 'tests', url: u.testLive ? u.test : null, kind: 'exam' });
    out.push({ id: `${cn}|${u.id}|AI Chat`, unit: u.id, day: 'AI Chat', label: 'AI Chat', sub: 'Day 6 Talk', img: 'ai', url: u.chat, kind: 'day' });
  });
  return out;
}
function steps(L) {
  if (L.reviewCourse) return reviewSteps(L);
  const out = [];
  C.units.filter(u => u !== 'Final' || L.final).forEach(u => {
    if (!u.startsWith('Unit')) {
      const rv = (C.reviews && C.reviews[L.name] && C.reviews[L.name][u]) || null;
      out.push({ id: `${L.name}|${u}|Review`, unit: u, label: 'Review', sub: `Get ready for ${u}`, img: 'rocket', url: rv, kind: 'review' });
      return out.push({ id: `${L.name}|${u}|`, unit: u, label: u, sub: 'Big test (Day 5)', img: u === 'Final' ? 'toeic' : 'scores', url: examUrl(L, u), kind: 'exam' });
    }
    out.push({ id: `${L.name}|${u}|`, unit: u, label: u.replace('Unit ', 'Unit '), kind: 'unit' });
    C.days.forEach(d => {
      out.push({ id: `${L.name}|${u}|${d.day}`, unit: u, day: d.day, label: d.day, sub: d.label, img: d.img, url: dayUrl(L, u, d), kind: 'day' });
      if (C.songs && d.day === C.songs.after) out.push(songStep(L, u));
    });
  });
  return out;
}
// Only steps that have an app count. "Coming soon" steps never block and never count.
const counts = s => s.kind !== 'unit' && !!s.url;
window.__studyCounts = counts;
window.__studySteps = steps;
function curIndex(L, S) {
  const last = P().last();
  if (last && last.level === L.name) {
    const i = S.findIndex(s => s.unit === last.unit && (s.day || '') === (last.day || '') && (s.kind === 'review') === (last.day === 'Review'));
    if (i >= 0 && counts(S[i])) return i;
  }
  const i = S.findIndex(s => counts(s) && !P().isDone(s.id)); return i < 0 ? S.length - 1 : i;
}
function stepNodeLabel(s) {
  if (s.kind === 'day') return s.label + ' · ' + s.sub;
  if (s.kind === 'review') return (s.day === 'Review Quiz' ? 'Review Quiz' : 'Review') + ' · ' + s.unit;
  if (s.kind === 'exam' && s.day === 'Review Unit Test') return 'Review Unit Test · ' + s.unit;
  return s.label;
}
/** Redraw conversation path when progress changes (e.g. teacher Save) without leaving #path/…. */
window.__studyRedrawPath = function () {
  const [r, a] = location.hash.slice(1).split('/').map(decodeURIComponent);
  if (r === 'path' && a) pathMap(a);
};
function pathMap(name) {
  const L = findLevel(name); if (!L) return levels();
  const S = steps(L), ci = curIndex(L, S), W = pathMap.w = mapW(), dy = 175;
  const per = Math.max(2, Math.min(7, Math.floor((W - 160) / 165) + 1)), dx = (W - 160) / (per - 1);
  const pos = S.map((s, i) => { const r = Math.floor(i / per), c = i % per, cc = r % 2 ? per - 1 - c : c;
    return [80 + cc * dx + (r % 2 ? -1 : 1) * 14 * Math.sin(c), 90 + r * dy + 18 * Math.sin(c * 1.3)]; });
  const H = pos[pos.length - 1][1] + 110;
  const seg = (from, to) => {
    if (to <= from) return '';
    let s = `M${pos[from][0]},${pos[from][1]}`;
    for (let i = from + 1; i <= to; i++) {
      const [x0, y0] = pos[i - 1], [x, y] = pos[i];
      s += y0 === y || Math.abs(y - y0) < 60 ? ` Q${(x0 + x) / 2},${(y0 + y) / 2 - 25} ${x},${y}` : ` C${x0 + (x0 > W / 2 ? 120 : -120)},${y0} ${x + (x > W / 2 ? 120 : -120)},${y} ${x},${y}`;
    }
    return s;
  };
  const last = pos.length - 1, d = seg(0, last);
  const dDone = ci > 0 ? seg(0, ci) : (last > 0 ? seg(0, 1) : '');
  const dLater = ci < last ? (ci === 0 && last > 1 ? seg(1, last) : seg(ci, last)) : '';
  const nodes = S.map((s, i) => {
    const done = s.kind === 'unit' ? S.filter(t => t.unit === s.unit && t.kind === 'day' && counts(t)).every(t => P().isDone(t.id)) : P().isDone(s.id);
    const st = (done ? ' done' : '') + (!s.url && s.kind !== 'unit' ? ' soonstep' : '') + (i === ci ? ' cur' : i > ci ? ' later' : '');
    const disc = s.kind === 'unit' ? `<div class="disc"><span class="disc-ring"></span>${s.label.replace('Unit ', 'U')}</div>` : `<div class="disc"><span class="disc-ring"></span><img src="${im(s.img)}" alt="" width="52" height="52" loading="lazy" decoding="async"></div>`;
    return `<button class="node ${s.kind}${st}" style="left:${pos[i][0]}px;top:${pos[i][1]}px" data-i="${i}">${disc}<span class="node-lbl">${esc(stepNodeLabel(s))}</span></button>`;
  }).join('');
  const trail = `<svg class="map-trail" width="${W + 60}" height="${H}" aria-hidden="true"><defs><filter id="mapTrailGlow" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000" flood-opacity=".25"/></filter></defs>` +
    `<path class="trail-bed" d="${d}"/><path class="trail-rim" d="${d}"/>` +
    (dDone ? `<path class="trail-done" d="${dDone}"/>` : '') +
    (dLater ? `<path class="trail-later" d="${dLater}"/>` : '') +
    `<path class="trail-dash" d="${d}"/><path class="trail-spark" d="${d}"/></svg>`;
  const cu = S[ci] && S[ci].unit, rungs = [...new Set(S.map(s => s.unit))].map(u => {
    const T = S.filter(s => s.unit === u && counts(s)), st = u === cu ? 'cur' : T.length && T.every(s => P().isDone(s.id)) ? 'done' : '';
    return `<li><button type="button" class="rung ${st}" data-s="${S.findIndex(s => s.unit === u)}"${st === 'cur' ? ' aria-current="step"' : ''}>${esc(u)}</button></li>`;
  }).join('');
  const now = S[ci] ? 'Now: ' + [S[ci].unit, S[ci].day].filter(Boolean).join(' · ') : '';
  A.innerHTML = back('#levels', esc(L.name), 'Conversation', now) + `<ol class="ladder ${L.color}" aria-label="Units">${rungs}</ol>` +
    `<div class="map-scroll"><div class="map ${L.color}" style="height:${H}px;width:${W + 60}px">${trail}${nodes}</div></div>`;
  if (window.TeacherCorner) { TeacherCorner.setLevel(L.name); TeacherCorner.setVisible(true); }
  A.querySelectorAll('.node').forEach(b => b.onclick = () => stepCard(L, S[+b.dataset.i]));
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  A.querySelectorAll('.rung').forEach(b => b.onclick = () => A.querySelector(`.node[data-i="${b.dataset.s}"]`).scrollIntoView({ block: 'center', inline: 'center', behavior: smooth }));
  const lad = A.querySelector('.ladder'), cr = lad.querySelector('.rung.cur'); if (cr) lad.scrollLeft = cr.parentNode.offsetLeft - 16;
  const cur = A.querySelector('.node.cur'); if (cur && !window.__shot) cur.scrollIntoView({ block: 'center', inline: 'center' });
}
// Trail width follows the screen (iPad landscape fits without sideways scrolling); 1290 is the old fixed width.
function mapW() {
  const cs = getComputedStyle(A);
  return Math.max(280, Math.min(1290, A.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 60));
}
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => {
  if (location.hash.startsWith('#path/') && !M.innerHTML && mapW() !== pathMap.w) window.__studyRedrawPath();
}, 200); });
function stepCard(L, s) {
  const place = { course: 'conversation', level: L.name, unit: s.unit, day: s.kind === 'review' && s.day !== 'Review Quiz' ? 'Review' : (s.day || '') };
  const title = s.kind === 'day' ? `${s.unit} · ${s.day}` : s.kind === 'review' ? `${s.day === 'Review Quiz' ? 'Review Quiz' : 'Review'} · ${s.unit}` : s.kind === 'exam' && s.day === 'Review Unit Test' ? `Review Unit Test · ${s.unit}` : s.label;
  const tchSkip = !s.url && s.kind !== 'unit' && window.TeacherCorner && TeacherCorner.isUnlocked();
  const open = s.url ? `<a class="btn3d go" id="go" href="${s.url}"${s.song ? '' : ' target="_blank" rel="noopener"'}>▶ Open</a>` : (tchSkip ? `<button type="button" class="btn3d purple" id="tch-skip">✔ Mark passed (skip)</button>` : `<span class="btn3d no">⏳ Coming soon</span>`);
  M.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-label="${esc(title)}"><img src="${im(s.img || 'conversation')}" alt="" width="112" height="112"><h3>${esc(title)}</h3><p>${esc(s.sub || (s.kind === 'unit' ? 'Start here' : 'Big test'))}${!s.url && s.kind !== 'unit' ? ' · Coming soon. You can skip this for now.' : ''}</p>
    <div class="acts">${open}<button class="btn3d ghost" id="cl">✖ Close</button></div></div>`;
  P().setLast(place);
  const close = () => { M.innerHTML = ''; pathMap(L.name); };
  M.querySelector('#cl').onclick = close; M.onclick = e => { if (e.target === M) close(); };
  const go = M.querySelector('#go'); if (go) go.onclick = () => { setTimeout(close, 50); };
  const skip = M.querySelector('#tch-skip');
  if (skip) skip.onclick = () => { P().markDone(s.id).then(() => close()); };
}
// Teacher unlock UI: placement/teacher-corner.js (server PIN via study_teacher_check).
function conversation() {
  const l = P().last();
  if (!l || !l.level) return levels();
  levels();
  M.innerHTML = `<div class="card"><img src="${im('conversation')}" alt=""><h3>Continue where you stopped?</h3><p>${esc([l.level, l.unit, l.day].filter(Boolean).join(', '))}</p>
   <div class="acts"><button class="btn3d go" id="y">👍 Yes</button><button class="btn3d no" id="n">✋ No</button></div></div>`;
  M.querySelector('#y').onclick = () => { M.innerHTML = ''; location.hash = 'path/' + encodeURIComponent(l.level); };
  M.querySelector('#n').onclick = () => { M.innerHTML = ''; location.hash = 'levels'; };
}
function news(sel) {
  const v = NEWS.find(x => x.id === sel) || NEWS[0];
  if (!v) { A.innerHTML = back('#home', 'News') + '<p>No videos yet.</p>'; return; }
  const src = `https://www.youtube-nocookie.com/embed/${v.id}?cc_load_policy=1&cc_lang_pref=en&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  A.innerHTML = back('#home', 'News', 'Study World') + `<div class="news"><div class="vlist">${NEWS.map(x => `<button class="vitem${x.id === v.id ? ' sel' : ''}" data-id="${x.id}">
     <img src="https://i.ytimg.com/vi/${x.id}/mqdefault.jpg" alt="" width="112" height="63" loading="lazy" decoding="async"><div><b>${esc(x.title)}</b><small>${x.date}</small></div></button>`).join('')}</div>
    <div class="stage"><iframe id="yt" src="${src}" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
     <div class="subs"><button class="btn3d sub on" data-cc="en">💬 English subtitles</button><button class="btn3d sub" data-cc="ko">💬 한국어 자막 (Korean)</button><button class="btn3d sub" data-cc="off">🚫 Subtitles off</button></div>
     <h3>${esc(v.title)}</h3><div class="acts"><button class="btn3d go" data-q="${C.news.wordQuiz + v.date}"><img src="${im('words')}" style="width:34px;vertical-align:middle"> Word Quiz</button>
     <button class="btn3d purple" data-q="${C.news.compQuiz + v.date}"><img src="${im('tests')}" style="width:34px;vertical-align:middle"> Comprehension Quiz</button></div><div id="qz"></div></div></div>`;
  subtitles();
  A.querySelectorAll('.vitem').forEach(b => b.onclick = () => { location.hash = 'news/' + b.dataset.id; });
  A.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { A.querySelector('#qz').innerHTML = `<iframe class="quiz" src="${b.dataset.q}" title="Quiz"></iframe>`; A.querySelector('#qz').scrollIntoView({ behavior: 'smooth' }); });
}
let YTP = null, ccWant = 'en';
function ytApi() {
  if (window.YT && YT.Player) return Promise.resolve();
  return new Promise(res => { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev && prev(); res(); };
    if (!document.getElementById('ytapi')) { const s = document.createElement('script'); s.id = 'ytapi'; s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s); } });
}
function applyCC() {
  const p = YTP; if (!p || !p.setOption) return;
  try {
    if (ccWant === 'off') { p.unloadModule('captions'); p.unloadModule('cc'); return; }
    p.loadModule('captions');
    const tl = (p.getOption('captions', 'tracklist') || []);
    const en = tl.find(t => t.languageCode === 'en' && t.kind !== 'asr') || tl.find(t => (t.languageCode || '').startsWith('en')) || tl[0];
    const ko = tl.find(t => t.languageCode === 'ko');
    if (ccWant === 'ko') p.setOption('captions', 'track', ko || Object.assign({}, en || { languageCode: 'en' }, { translationLanguage: { languageCode: 'ko', languageName: 'Korean' } }));
    else p.setOption('captions', 'track', en || { languageCode: 'en' });
  } catch (e) { console.warn('captions', e); }
}
function subtitles() {
  const bs = A.querySelectorAll('[data-cc]');
  bs.forEach(b => { b.classList.toggle('on', b.dataset.cc === ccWant); b.onclick = () => { ccWant = b.dataset.cc; bs.forEach(x => x.classList.toggle('on', x === b)); applyCC(); [400, 1200, 2500].forEach(t => setTimeout(applyCC, t)); }; });
  ytApi().then(() => { YTP = new YT.Player('yt', { events: { onReady: applyCC, onStateChange: e => { if (e.data === 1) applyCC(); }, onApiChange: applyCC } }); });
}
// Tab label + icon per area (Jay 2026-11-16): one short word, colour does the rest.
let tabKey = '';
function setTab(area, suffix) {
  const T = window.TABICONS && window.TABICONS[area]; if (!T) return;
  const k = area + '|' + (suffix || ''); if (k === tabKey) return; tabKey = k;
  document.title = suffix ? T.t + ' ' + suffix : T.t;
  const f = document.getElementById('fav'); if (f) f.href = T.u;
  const a = document.getElementById('ati'); if (a) a.href = T.p;
}
// Chart.js is only drawn on #scores, so it is fetched the first time that screen opens.
let chartP;
function chartJs() {
  return chartP || (chartP = window.Chart ? Promise.resolve() : new Promise(res => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
    s.onload = s.onerror = res; document.head.appendChild(s);
  }));
}
document.addEventListener('keydown', e => { const c = e.key === 'Escape' && M.querySelector('#cl'); if (c) c.click(); });
function route() {
  M.innerHTML = ''; scrollTo(0, 0);
  if (window.TeacherCorner) TeacherCorner.setVisible(false);
  const [r, a, b] = location.hash.slice(1).split('/').map(decodeURIComponent);
  if (r === 'home' || r === '') { setTab('home'); return home(); }
  if (r === 'conversation') { setTab('conversation'); return conversation(); }
  if (r === 'levels') { setTab('conversation'); return levels(); }
  if (r === 'path') { const L = findLevel(a); setTab('conversation', L ? L.name.split(' ').pop() : ''); return pathMap(a); }
  if (r === 'placement') { setTab('placement'); return window.Placement ? Placement.route(A, C, a) : home(); }
  if (r === 'news') { setTab('news'); return news(a); }
  if (r === 'scores') {
    setTab('scores'); if (!window.MyScores) return home();
    A.innerHTML = back('#home', 'My scores');
    return chartJs().then(() => { if (location.hash.slice(1).split('/')[0] === 'scores') MyScores.show(A, C, steps); });
  }
  home(); scrollTo(0, 0);
}
function signinButton() {
  const b = document.getElementById('signin'), a = window.MRJ_AUTH || window.MRJSignin, who = a && a.student && a.student();
  b.textContent = who ? `👤 ${who}` : '👤 Sign in';
  b.onclick = () => {
    if (a && a.preview) { if (who) a.signOut(); else { const n = prompt('Preview sign-in (stub, no password). Your ID:'); if (n) a.signInStub(n); } P().load().then(() => { signinButton(); if (window.TeacherCorner) TeacherCorner.onSignInChange(); route(); }); }
    else if (a && who) { if (confirm('Sign out?')) { a.signOut && a.signOut(); location.reload(); } }
    else location.reload();   // live: the shared mrj-signin gate shows on load
  };
  if (window.TeacherCorner) TeacherCorner.onSignInChange();
}
document.addEventListener('mrj-auth-ready', () => { if (C) P().load().then(() => { signinButton(); if (window.TeacherCorner) TeacherCorner.onSignInChange(); route(); }); });
Promise.all([
  fetch(`courses.json?v=${CONFIG_V}`).then(r => r.json()),
  fetch(`news.json?v=${CONFIG_V}`).then(r => r.json()).catch(() => []),
])
  .then(([c, n]) => { C = c; NEWS = n; window.__studyCourses = C; return P().load(); }).then(() => { signinButton(); route(); onhashchange = route; });
