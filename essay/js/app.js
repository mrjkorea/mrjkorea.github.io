(function () {
  "use strict";

  var LANGS = [
    ["en", "English"], ["ko", "한국어"], ["zh-Hans", "简体中文"], ["ja", "日本語"],
    ["es", "Español"], ["hi", "हिन्दी"], ["de", "Deutsch"], ["vi", "Tiếng Việt"],
    ["pt-BR", "Português"], ["id", "Bahasa Indonesia"], ["fr", "Français"],
    ["ar", "العربية"], ["tr", "Türkçe"], ["it", "Italiano"], ["pl", "Polski"]
  ];

  var STR = {
    en: {
      tag: "Three days. Your ideas first.",
      how: "How it works",
      day1: "Day 1", day2: "Day 2", day3: "Day 3",
      d1: "Pick a topic and fill every box. Then write it on paper for your teacher.",
      d2: "Your teacher writes a level and a word count. The app rewrites the saved essay.",
      d3: "Practice reading, then take the 10-word quiz.",
      pick: "Choose a topic",
      search: "Search topics",
      hover: "Rest on a topic to see it in your language.",
      catHelp: "Pick a group. The topics are inside.",
      topics: "topics",
      backAll: "All groups",
      started: "You started this one",
      more: "Show more",
      back: "Back",
      easy: "Easy", medium: "Medium", hard: "Hard",
      easyB: "8 sentences. Each body: one point, then an example or an explanation.",
      medB: "13 sentences. Each body: one point, one example, one explanation.",
      hardB: "18 sentences. Each body: one point, two examples, one explanation.",
      write: "Write in the boxes. Spelling can be bad. Every box needs your own idea.",
      help: "?",
      make: "Make my essay",
      empty: "This box is still empty. Write your idea, even in rough English.",
      paper: "Write this on paper",
      paperNote: "Copy this essay onto scrap paper. Give the paper to your teacher. Your teacher will write the school level and the number of words.",
      saved: "Saved. Your words stay here for day 2.",
      yours: "Your essays",
      none: "You have not finished a day 1 yet.",
      school: "School level your teacher wrote",
      count: "Number of words your teacher wrote",
      rewrite: "Rewrite my essay",
      working: "Rewriting…",
      fail: "The rewrite did not come back. Stay on this page and try again.",
      notebook: "Copy the essay and the word list into your notebook. Write each word in English and in your language.",
      words: "10 new words",
      total: "Word count",
      practice: "Practice reading",
      practiceNote: "Listen a few times first. Then the essay is copied: open Pronounce, paste it into the box, and read it until you get a score. Your reading score comes back here. Then take the word quiz.",
      listenTitle: "Listen to your essay",
      listenNote: "Press Play, or tap any word to hear it again. Tap a sentence to hear the whole sentence. This is our own voice, saved in this browser one time, and it works with no internet after that.",
      listenOff: "This browser cannot play the voice. Open this page in Chrome or Safari.",
      voiceLoading: "Getting the voice ready: {n}%. This download happens once on this device.",
      voiceReady: "Voice ready. It works offline from now on.",
      voiceFailed: "The voice did not load. Check the internet, then press Play again.",
      play: "Play", pause: "Pause", restart: "Start again", speed: "Speed", voice: "Voice",
      readingScore: "Your reading score",
      readingNone: "Say the sentences below. Your reading score appears here.",
      readingLines: "{n} of {m} sentences passed",
      readTitle: "Say each sentence",
      readHow: "Listen to one sentence, then say it. Each sentence needs {n}% to pass. You get five tries, then go on to the next sentence.",
      tries: "Try {a} of {b}",
      moveOn: "Five tries. Go on to the next sentence.",
      hear: "Listen",
      sayBtn: "Say it",
      recording: "Recording… say the sentence now",
      checking: "Checking your words…",
      again: "Try again. Say the whole sentence.",
      lineOk: "Passed",
      dlWait: "First time only: a short download, about a minute. Please wait. {n}%",
      dlReady: "The checker is ready. From now on it works without internet.",
      dlFail: "The checker did not load. Check the internet, then try again.",
      micNo: "This page cannot use the microphone. Open it in Chrome or Safari.",
      quiz: "10-word quiz",
      check: "Check",
      score: "You got {n} out of 10.",
      nextQ: "Next",
      done: "Day 3 is saved.",
      lang: "My language",
      samples: "Ten examples for this box only. Copy the shape, not the sentences.",
      close: "Close",
      home: "Home",
      step: "Step",
      open: "Open",
      guest: "Sign in so your topic and step are saved for the weekly letter.",
      opinion: "One sentence. Say your opinion.",
      topic: "One plain sentence that names the topic.",
      map: "One sentence that names your three reasons.",
      point: "One sentence. This is the reason. Start with First of all, To start with, Secondly, or Finally.",
      support: "One sentence. An example or an explanation of your point. One is enough.",
      example: "One example that backs up your point.",
      example2: "A second example for the same point.",
      explain: "One sentence that explains why your example backs up the point.",
      link: "One sentence that comes back to your opinion.",
      end: "The same opinion, in new words.",
      look: "One sentence that looks back at the three reasons.",
      last: "One last line a reader can remember.",
      body: "Body",
      intro: "Introduction",
      conclusion: "Conclusion"
    },
    ko: {
      tag: "사흘. 처음 생각은 네 생각.",
      how: "하는 방법",
      day1: "1일차", day2: "2일차", day3: "3일차",
      d1: "주제를 고르고 칸을 모두 채워. 그런 다음 종이에 써서 선생님께 드려.",
      d2: "선생님이 수준과 단어 수를 적어 주셔. 앱이 저장된 글을 다시 써 줘.",
      d3: "소리 내어 읽고, 새 단어 10개 퀴즈를 풀어.",
      pick: "주제 고르기",
      search: "주제 찾기",
      hover: "주제에 마우스를 올리면 네 언어로 뜻이 나와.",
      catHelp: "모둠을 골라. 주제는 그 안에 있어.",
      topics: "주제",
      backAll: "모든 모둠",
      started: "네가 시작한 주제야",
      more: "더 보기",
      back: "뒤로",
      easy: "쉬움", medium: "보통", hard: "어려움",
      easyB: "8문장. 각 본론: 이유 하나, 그다음 예시나 설명 하나.",
      medB: "13문장. 각 본론: 이유 하나, 예시 하나, 설명 하나.",
      hardB: "18문장. 각 본론: 이유 하나, 예시 둘, 설명 하나.",
      write: "칸을 채워. 철자가 틀려도 돼. 모든 칸에 네 생각이 있어야 해.",
      help: "?",
      make: "내 글 만들기",
      empty: "이 칸이 비어 있어. 서툰 영어라도 네 생각을 써.",
      paper: "종이에 쓰기",
      paperNote: "이 글을 연습장에 베껴 써. 선생님께 드려. 선생님이 수준과 단어 수를 적어 주실 거야.",
      saved: "저장됐어. 이 글은 2일차에 그대로 있어.",
      yours: "내 에세이",
      none: "아직 1일차를 끝낸 글이 없어.",
      school: "선생님이 쓰신 학교 수준",
      count: "선생님이 쓰신 단어 수",
      rewrite: "글 다시 쓰기",
      working: "다시 쓰는 중…",
      fail: "다시 쓰기가 오지 않았어. 이 페이지에서 한 번 더 눌러.",
      notebook: "글과 단어 목록을 공책에 베껴. 단어는 영어와 네 언어로 써.",
      words: "새 단어 10개",
      total: "단어 수",
      practice: "읽기 연습",
      practiceNote: "먼저 몇 번 들어. 그리고 글이 복사되니까 Pronounce를 열어 칸에 붙여 넣고, 점수가 나올 때까지 읽어. 읽기 점수는 여기로 돌아와. 그리고 단어 퀴즈를 풀어.",
      listenTitle: "내 글 듣기",
      listenNote: "재생을 누르거나, 단어를 누르면 그 단어를 다시 들려줘. 문장을 누르면 문장 전체를 들려줘. 우리 목소리야. 이 브라우저에 한 번만 받으면, 그다음부터는 인터넷 없이도 들려.",
      listenOff: "이 브라우저에서는 목소리가 나오지 않아. Chrome이나 Safari로 열어 봐.",
      voiceLoading: "목소리 준비 중: {n}%. 이 기기에서는 한 번만 받아.",
      voiceReady: "목소리 준비 끝. 이제 인터넷 없이도 들려.",
      voiceFailed: "목소리를 받지 못했어. 인터넷을 확인하고 재생을 다시 눌러.",
      play: "재생", pause: "멈춤", restart: "처음부터", speed: "속도", voice: "목소리",
      readingScore: "내 읽기 점수",
      readingNone: "아래 문장을 소리 내어 읽어. 그러면 읽기 점수가 여기에 나와.",
      readingLines: "문장 {m}개 중 {n}개 통과",
      readTitle: "문장 하나씩 말하기",
      readHow: "한 문장을 듣고 따라 말해. 문장마다 {n}% 이상이면 통과야. 다섯 번까지 해 볼 수 있고, 그 뒤에는 다음 문장으로 가.",
      tries: "다섯 번 중 {a}번째",
      moveOn: "다섯 번 했어. 다음 문장으로 가자.",
      hear: "듣기",
      sayBtn: "말하기",
      recording: "녹음 중… 지금 문장을 말해.",
      checking: "네 발음을 확인하는 중…",
      again: "다시 해 봐. 문장 전체를 말해.",
      lineOk: "통과",
      dlWait: "처음 한 번만 짧게 내려받아. 1분쯤 걸려. 조금만 기다려 줘. {n}%",
      dlReady: "준비됐어. 이제부터는 인터넷 없이도 돼.",
      dlFail: "발음 검사를 불러오지 못했어. 인터넷을 확인하고 다시 눌러 줘.",
      micNo: "이 페이지에서는 마이크를 쓸 수 없어. Chrome이나 Safari로 열어 줘.",
      quiz: "단어 10개 퀴즈",
      check: "확인",
      score: "10개 중 {n}개 맞았어.",
      nextQ: "다음",
      done: "3일차가 저장됐어.",
      lang: "내 언어",
      samples: "이 칸에만 쓰는 예시 열 개야. 모양만 보고, 문장은 베끼지 마.",
      close: "닫기",
      home: "처음",
      step: "단계",
      open: "열기",
      guest: "로그인해. 그래야 주간 편지에 주제와 단계가 들어가.",
      opinion: "한 문장. 네 의견을 말해.",
      topic: "주제를 말하는 평범한 한 문장.",
      map: "이유 세 가지의 이름을 말하는 한 문장.",
      point: "한 문장. 이것이 이유야. First of all, To start with, Secondly, Finally 같은 말로 시작해.",
      support: "한 문장. 이유에 대한 예시나 설명. 하나만 해도 돼.",
      example: "네 이유를 받쳐 주는 예시 한 문장.",
      example2: "같은 이유에 대한 두 번째 예시.",
      explain: "그 예시가 왜 이유를 받쳐 주는지 한 문장.",
      link: "네 의견으로 돌아오는 한 문장.",
      end: "같은 의견을 새로운 말로.",
      look: "이유 세 가지를 돌아보는 한 문장.",
      last: "독자가 기억할 마지막 한 줄.",
      body: "본론",
      intro: "서론",
      conclusion: "결론"
    }
  };

  var PLANS = {
    easy: {
      intro: [{ id: "opinion", role: "opinion" }],
      body: [{ id: "point", role: "point" }, { id: "support", role: "support" }],
      ending: [{ id: "end", role: "end" }]
    },
    medium: {
      intro: [{ id: "opinion", role: "opinion" }, { id: "map", role: "map" }],
      body: [
        { id: "point", role: "point" },
        { id: "example", role: "example" },
        { id: "explain", role: "explain" }
      ],
      ending: [{ id: "end", role: "end" }, { id: "look", role: "look" }]
    },
    hard: {
      intro: [
        { id: "topic", role: "topic" },
        { id: "opinion", role: "opinion" },
        { id: "map", role: "map" }
      ],
      body: [
        { id: "point", role: "point" },
        { id: "example", role: "example" },
        { id: "example2", role: "example2" },
        { id: "explain", role: "explain" }
      ],
      ending: [
        { id: "end", role: "end" },
        { id: "look", role: "look" },
        { id: "last", role: "last" }
      ]
    }
  };

  /* Short names for each box, used on the box and in the help sheet. */
  var ROLE_NAMES = {
    en: { topic: "Topic sentence", opinion: "Opinion sentence", map: "Three reasons", point: "Point",
      example: "Example", example2: "Second example", explain: "Explanation", link: "Tie-back",
      end: "Conclusion", look: "Look back", last: "Last line", support: "Example or explanation" },
    ko: { topic: "주제 문장", opinion: "의견 문장", map: "이유 세 가지", point: "이유",
      example: "예시", example2: "두 번째 예시", explain: "설명", link: "다시 잇기",
      end: "결론", look: "돌아보기", last: "마지막 한 줄", support: "예시 또는 설명" }
  };

  var SCHOOLS = ["kindergarten", "elementary", "middle school", "high school", "university"];
  var COUNTS = [100, 150, 200, 250, 300, 350, 400];
  var app = document.getElementById("app");
  var view = { name: "home", shown: 48, help: null, busy: false, q: 0, cat: null, query: "" };

  function student() {
    try {
      if (window.MRJ_AUTH && MRJ_AUTH.student) return String(MRJ_AUTH.student() || "").trim();
    } catch (e) {}
    return "";
  }

  function key() {
    return "mrj-essay-v1:" + (student() || "guest");
  }

  function load() {
    try { return JSON.parse(localStorage.getItem(key()) || "{}"); }
    catch (e) { return {}; }
  }

  function save(data) {
    data.lang = data.lang || "ko";
    localStorage.setItem(key(), JSON.stringify(data));
  }

  function data() {
    var d = load();
    d.essays = d.essays || {};
    d.lang = d.lang || "ko";
    d.gloss = d.gloss || {};
    return d;
  }

  function t(name) {
    var lang = data().lang;
    var pack = STR[lang] || STR.en;
    return pack[name] || STR.en[name] || name;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function boxesOf(level) {
    var plan = PLANS[level] || PLANS.easy;
    var out = [];
    plan.intro.forEach(function (b) { out.push({ id: "i-" + b.id, role: b.role, group: "intro" }); });
    for (var n = 1; n <= 3; n++) {
      plan.body.forEach(function (b) {
        out.push({ id: "b" + n + "-" + b.id, role: b.role, group: "body", n: n });
      });
    }
    plan.ending.forEach(function (b) { out.push({ id: "e-" + b.id, role: b.role, group: "end" }); });
    return out;
  }

  function essayList(d) {
    return Object.keys(d.essays).map(function (id) { return d.essays[id]; })
      .sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
  }

  function current() {
    var d = data();
    return d.essays[view.id] || null;
  }

  function postStep(essay, step, scoreValue, scoreMax) {
    if (!window.MRJ_SCORES || !student()) return;
    var opts = {
      courseName: "Essay",
      itemId: "essay:" + essay.topicId + ":day" + step,
      metadata: {
        title: essay.title, step: step, level: essay.level || "", words: essay.words || "",
        school: essay.school || "", essayWords: essay.wordCount || "",
        listening: essay.listenPlays || 0, readPct: essay.readPct != null ? essay.readPct : "",
        readPassed: essay.readPassed || "", readTotal: essay.readTotal || "",
        quizScore: essay.quizScore != null ? essay.quizScore : ""
      }
    };
    if (scoreMax) { opts.scoreValue = scoreValue; opts.scoreMax = scoreMax; }
    MRJ_SCORES.post(opts);
  }

  function api(body) {
    return fetch(window.ESSAY_CONFIG.rewriteUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Essay-Token": window.ESSAY_CONFIG.token
      },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  function gloss(topic, el) {
    var d = data();
    var lang = d.lang;
    if (lang === "en") { el.textContent = topic.title; return; }
    var hit = d.gloss[lang + ":" + topic.id];
    if (hit) { el.textContent = hit; return; }
    el.textContent = "…";
    api({ kind: "translate", lang: lang, texts: [topic.title] }).then(function (res) {
      var text = (res.texts && res.texts[0]) || topic.title;
      var fresh = data();
      fresh.gloss[lang + ":" + topic.id] = text;
      save(fresh);
      el.textContent = text;
    }).catch(function () { el.textContent = topic.title; });
  }

  function confetti() {
    var box = document.createElement("div");
    box.className = "confetti";
    var colors = ["#ff5a36", "#ffc14d", "#128a86", "#2f9e62", "#1d2430"];
    for (var i = 0; i < 28; i++) {
      var bit = document.createElement("i");
      bit.style.left = Math.random() * 100 + "%";
      bit.style.background = colors[i % colors.length];
      bit.style.animationDelay = (Math.random() * 0.3) + "s";
      box.appendChild(bit);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 1600);
  }

  function header() {
    var lang = data().lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    var options = LANGS.map(function (pair) {
      return '<option value="' + pair[0] + '"' + (pair[0] === lang ? " selected" : "") + ">" + pair[1] + "</option>";
    }).join("");
    return '<header class="top"><div class="brand"><div class="nib" aria-hidden="true">' +
      '<svg width="40" height="40" viewBox="0 0 64 64"><rect x="28" y="6" width="8" height="30" rx="3" fill="#1d2430"/><polygon points="26,36 38,36 32,52" fill="#ff5a36"/><rect x="28" y="8" width="8" height="6" fill="#fff6e8"/></svg>' +
      '</div><div><h1>Essay Maker</h1><p class="tag">' + esc(t("tag")) + '</p></div></div>' +
      '<div class="row"><label>' + esc(t("lang")) + ' <select id="lang">' + options + '</select></label>' +
      '<button class="ghost" id="how">' + esc(t("how")) + '</button>' +
      (view.name === "home" ? "" : '<button class="gold" id="gohome">' + esc(t("home")) + '</button>') +
      '</div></header>' +
      (student() ? "" : '<p class="note">' + esc(t("guest")) + '</p>');
  }

  function bindBase() {
    var lang = document.getElementById("lang");
    if (lang) lang.onchange = function () {
      var d = data(); d.lang = lang.value; save(d); render();
    };
    var how = document.getElementById("how");
    if (how) how.onclick = function () { view.name = "how"; render(); };
    var home = document.getElementById("gohome");
    if (home) home.onclick = function () { view.name = "home"; render(); };
  }

  function renderHome() {
    var d = data();
    var mine = essayList(d);
    app.innerHTML = header() +
      '<section class="days">' +
      '<button class="day on" id="go1"><span class="stamp">1</span><b>' + esc(t("day1")) + '</b><small>' + esc(t("d1")) + '</small></button>' +
      '<button class="day" id="go2"><span class="stamp">2</span><b>' + esc(t("day2")) + '</b><small>' + esc(t("d2")) + '</small></button>' +
      '<button class="day" id="go3"><span class="stamp">3</span><b>' + esc(t("day3")) + '</b><small>' + esc(t("d3")) + '</small></button>' +
      '</section>' +
      '<section class="card"><h2>' + esc(t("yours")) + '</h2>' +
      (mine.length ? mine.slice(0, 12).map(function (e) {
        var doneRow = e.day1 ? " doneRow" : "";
        return '<p class="mine' + doneRow + '"><button class="ghost open-essay" data-id="' + esc(e.topicId) + '">' + esc(t("open")) + '</button> ' +
          (e.day1 ? '<span class="miniTick">✓</span> ' : '') +
          esc(e.title) + ' · ' + esc(t("step")) + ' ' + (e.step || 1) +
          (e.quizScore != null ? " · " + e.quizScore + "/10" : "") + '</p>';
      }).join("") : '<p>' + esc(t("none")) + '</p>') +
      '</section>';
    bindBase();
    document.getElementById("go1").onclick = function () {
      /* Day 1 always opens on the group cards, never back inside a group */
      view.name = "topics";
      view.cat = null;
      view.query = "";
      view.shown = 48;
      render();
    };
    document.getElementById("go2").onclick = function () { openLatest(2); };
    document.getElementById("go3").onclick = function () { openLatest(3); };
    Array.prototype.forEach.call(document.querySelectorAll(".open-essay"), function (btn) {
      btn.onclick = function () {
        view.id = btn.getAttribute("data-id");
        var e = current();
        view.name = e && e.rewrite ? "speak" : e && e.day1 ? "rewrite" : "write";
        render();
      };
    });
  }

  var ICONS = {
    school: '<svg viewBox="0 0 64 64"><path d="M22 20v-4a10 10 0 0 1 20 0v4"/><rect x="14" y="20" width="36" height="32" rx="10"/><path d="M14 34h36"/><path d="M28 42h8"/></svg>',
    food: '<svg viewBox="0 0 64 64"><path d="M10 30h44c0 12-9 20-22 20S10 42 10 30z"/><path d="M22 20c0-6 6-6 6-12"/><path d="M33 18c0-6 6-6 6-12"/><path d="M44 20c0-6 6-6 6-12"/></svg>',
    sport: '<svg viewBox="0 0 64 64"><path d="M10 24v16"/><path d="M18 19v26"/><path d="M46 19v26"/><path d="M54 24v16"/><path d="M18 32h28"/></svg>',
    nature: '<svg viewBox="0 0 64 64"><path d="M32 52V34"/><path d="M32 34c-10 0-18-7-18-16 9-2 16 2 18 10"/><path d="M32 34c10 0 18-7 18-16-9-2-16 2-18 10"/><path d="M22 52h20"/></svg>',
    places: '<svg viewBox="0 0 64 64"><path d="M32 54s16-14 16-26a16 16 0 1 0-32 0c0 12 16 26 16 26z"/><circle cx="32" cy="27" r="6"/></svg>',
    tech: '<svg viewBox="0 0 64 64"><rect x="16" y="14" width="22" height="38" rx="6"/><path d="M24 45h6"/><path d="M44 22a12 12 0 0 1 8 8"/><path d="M46 12a22 22 0 0 1 8 8"/></svg>',
    writing: '<svg viewBox="0 0 64 64"><path d="M40 10l14 14L26 52H12V38z"/><path d="M34 16l14 14"/><path d="M12 58h40"/></svg>',
    family: '<svg viewBox="0 0 64 64"><path d="M8 32L32 12l24 20"/><path d="M15 30v24h34V30"/><path d="M32 47c-5-4-7-7-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 3-2 6-7 10z"/></svg>',
    friends: '<svg viewBox="0 0 64 64"><circle cx="24" cy="23" r="8"/><circle cx="44" cy="27" r="6"/><path d="M9 51c2-10 8-15 15-15s13 5 15 15"/><path d="M42 36c7 1 11 6 13 15"/></svg>',
    korea: '<svg viewBox="0 0 64 64"><circle cx="45" cy="18" r="7"/><path d="M6 50l15-22 9 12 8-13 20 23z"/><path d="M6 56h52"/></svg>',
    arts: '<svg viewBox="0 0 64 64"><path d="M38 12v28"/><circle cx="30" cy="42" r="8"/><path d="M38 12l16 6"/><path d="M13 16l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></svg>',
    society: '<svg viewBox="0 0 64 64"><path d="M32 13v37"/><path d="M14 23h36"/><path d="M22 52h20"/><path d="M14 23l-7 13h14z"/><path d="M50 23l-7 13h14z"/></svg>',
    pets: '<svg viewBox="0 0 64 64"><ellipse cx="22" cy="21" rx="5.5" ry="7"/><ellipse cx="42" cy="21" rx="5.5" ry="7"/><ellipse cx="12" cy="35" rx="5" ry="6"/><ellipse cx="52" cy="35" rx="5" ry="6"/><path d="M32 33c9 0 15 6 15 12 0 5-5 7-9 5l-6-3-6 3c-4 2-9 0-9-5 0-6 6-12 15-12z"/></svg>',
    future: '<svg viewBox="0 0 64 64"><path d="M32 6c9 7 13 16 13 26l-6 10H25l-6-10c0-10 4-19 13-26z"/><circle cx="32" cy="26" r="5"/><path d="M25 42l-7 14 12-5"/><path d="M39 42l7 14-12-5"/></svg>',
    life: '<svg viewBox="0 0 64 64"><path d="M32 18c-6-4-13-5-20-3v33c7-2 14-1 20 3"/><path d="M32 18c6-4 13-5 20-3v33c-7-2-14-1-20 3"/><path d="M32 18v33"/></svg>'
  };

  function catOf(id) {
    var list = window.ESSAY_CATEGORIES || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function catName(c, d) {
    if (!c) return "";
    var lang = d.lang;
    if (lang === "en") return c.name;
    return d.gloss[lang + ":cat:" + c.id] || c.name;
  }

  function catGrid(d) {
    var list = window.ESSAY_CATEGORIES || [];
    return '<div class="cats">' + list.map(function (c, i) {
      var done = 0;
      for (var j = 0; j < c.ids.length; j++) {
        var e = d.essays[c.ids[j]];
        if (e && e.day1) done++;
      }
      var a = c.c1 === "rainbow" ? "#ff4d6d" : c.c1;
      var b = c.c2 === "rainbow" ? "#4cc9f0" : c.c2;
      return '<button class="cat" data-cat="' + esc(c.id) + '" style="--c1:' + esc(a) + ';--c2:' + esc(b) + ';animation-delay:' + (i * 45) + 'ms">' +
        '<span class="catIcon" aria-hidden="true">' + (ICONS[c.id] || "") + '</span>' +
        '<span class="catText"><b>' + esc(c.name) + '</b>' +
        '<small class="catTr" data-cat="' + esc(c.id) + '"></small>' +
        '<span class="catN">' + c.ids.length + ' ' + esc(t("topics")) + (done ? ' · ✓ ' + done : '') + '</span></span>' +
        '<span class="catGo" aria-hidden="true">→</span></button>';
    }).join("") + '</div>';
  }

  function paintCatNames(d) {
    var els = document.querySelectorAll(".catTr");
    if (!els.length) return;
    var lang = d.lang;
    if (lang === "en") {
      Array.prototype.forEach.call(els, function (el) { el.hidden = true; });
      return;
    }
    var want = [], seen = {};
    Array.prototype.forEach.call(els, function (el) {
      var c = catOf(el.getAttribute("data-cat"));
      if (!c) return;
      var hit = d.gloss[lang + ":cat:" + c.id];
      if (hit) { el.textContent = hit; return; }
      if (!seen[c.id]) { seen[c.id] = 1; want.push(c); }
    });
    if (!want.length) return;
    api({ kind: "translate", lang: lang, texts: want.map(function (c) { return c.name; }) }).then(function (res) {
      var texts = (res && res.texts) || [];
      var fresh = data();
      want.forEach(function (c, i) {
        if (texts[i]) fresh.gloss[lang + ":cat:" + c.id] = texts[i];
      });
      save(fresh);
      Array.prototype.forEach.call(document.querySelectorAll(".catTr"), function (el) {
        var c = catOf(el.getAttribute("data-cat"));
        var hit = c && fresh.gloss[lang + ":cat:" + c.id];
        if (hit) el.textContent = hit;
      });
      var title = document.getElementById("catTitle");
      if (title && view.cat) title.textContent = catName(catOf(view.cat), fresh);
    }).catch(function () {});
  }

  function openLatest(day) {
    var list = essayList(data()).filter(function (e) { return e.day1; });
    if (!list.length) { view.name = "topics"; view.cat = null; view.query = ""; render(); return; }
    view.id = list[0].topicId;
    view.name = day === 3 && list[0].rewrite ? "speak" : "rewrite";
    render();
  }

  function renderTopics() {
    var d = data();
    var q = (view.query || "").toLowerCase();
    var cat = catOf(view.cat);
    var all = (window.ESSAY_TOPICS || []).filter(function (topic) {
      if (q) return topic.title.toLowerCase().indexOf(q) >= 0;
      return !cat || cat.ids.indexOf(topic.id) >= 0;
    });
    var slice = all.slice(0, view.shown || 48);
    var head = q || cat
      ? '<h2 id="catTitle">' + esc(q ? '\u201c' + view.query + '\u201d' : catName(cat, d)) + '</h2>' +
        '<p class="catbar"><button class="ghost" id="backcats">' + esc(t("backAll")) + '</button> ' +
        '<span class="catcount">' + all.length + ' ' + esc(t("topics")) + '</span></p>'
      : '<h2>' + esc(t("pick")) + '</h2><p>' + esc(t("catHelp")) + '</p>';
    app.innerHTML = header() + '<section class="card">' + head +
      '<input id="q" type="search" placeholder="' + esc(t("search")) + '" value="' + esc(view.query || "") + '">' +
      (q || cat ? '<p class="note small">' + esc(t("hover")) + '</p>' : '') +
      (q || cat ? '<div class="topics">' + slice.map(function (topic) {
        var row = d.essays[topic.id];
        var done = row && row.day1;
        var started = row && !done;
        return '<button class="topic' + (done ? " done" : started ? " started" : "") + '" data-id="' + esc(topic.id) + '">' +
          (done ? '<span class="check">✓</span>' : started ? '<span class="check half" title="' + esc(t("started")) + '">✎</span>' : "") +
          '<b>' + esc(topic.title) + '</b><span class="bubble" hidden></span></button>';
      }).join("") + '</div>' +
      (slice.length < all.length ? '<p><button class="gold" id="more">' + esc(t("more")) + ' (' + all.length + ')</button></p>' : '<p>' + all.length + '</p>') : catGrid(d)) +
      '</section>';
    bindBase();
    var box = document.getElementById("q");
    box.oninput = function () { view.query = box.value; view.shown = 48; render(); box.focus(); };
    var back = document.getElementById("backcats");
    if (back) back.onclick = function () { view.cat = null; view.query = ""; view.shown = 48; render(); };
    Array.prototype.forEach.call(document.querySelectorAll(".cat"), function (btn) {
      btn.onclick = function () {
        view.cat = btn.getAttribute("data-cat");
        view.query = "";
        view.shown = 60;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    });
    paintCatNames(d);
    var more = document.getElementById("more");
    if (more) more.onclick = function () { view.shown = (view.shown || 48) + 48; render(); };
    Array.prototype.forEach.call(document.querySelectorAll(".topic"), function (btn) {
      var id = btn.getAttribute("data-id");
      var topic = (window.ESSAY_TOPICS || []).filter(function (item) { return item.id === id; })[0];
      var bubble = btn.querySelector(".bubble");
      btn.onmouseenter = function () { bubble.hidden = false; gloss(topic, bubble); };
      btn.onmouseleave = function () { bubble.hidden = true; };
      btn.onfocus = btn.onmouseenter;
      btn.onclick = function () {
        var fresh = data();
        if (!fresh.essays[id]) {
          fresh.essays[id] = { topicId: id, title: topic.title, level: "easy", boxes: {}, step: 1, updated: Date.now() };
          save(fresh);
        }
        view.id = id;
        view.name = fresh.essays[id].day1 ? "paper" : "write";
        render();
      };
    });
  }

  function renderWrite() {
    var e = current();
    if (!e) { view.name = "topics"; render(); return; }
    var level = e.level || "easy";
    var fields = boxesOf(level);
    var names = ROLE_NAMES[data().lang] || ROLE_NAMES.en;

    function boxHtml(field, index) {
      var label = names[field.role] || names.point;
      return '<div class="box" style="animation-delay:' + (index * 30) + 'ms">' +
        '<div class="head"><label class="lbl" for="' + field.id + '">' + esc(label) + '</label>' +
        '<button class="q" data-role="' + field.role + '" data-n="' + (field.n || 0) + '" type="button">' +
        esc(t("help")) + '</button></div>' +
        '<p class="hint">' + esc(t(field.role)) + '</p>' +
        '<textarea id="' + field.id + '">' + esc(e.boxes[field.id] || "") + '</textarea></div>';
    }

    var idx = 0;
    var parts = [];
    var introBoxes = fields.filter(function (f) { return f.group === "intro"; });
    if (introBoxes.length) {
      parts.push('<section class="part introPart"><h3 class="partHead">' + esc(t("intro")) + '</h3>' +
        introBoxes.map(function (f) { return boxHtml(f, idx++); }).join("") + '</section>');
    }
    for (var n = 1; n <= 3; n++) {
      var bodyBoxes = fields.filter(function (f) { return f.group === "body" && f.n === n; });
      if (!bodyBoxes.length) continue;
      parts.push('<section class="part bodyPart b' + n + '"><h3 class="partHead">' + esc(t("body")) + ' ' + n + '</h3>' +
        bodyBoxes.map(function (f) { return boxHtml(f, idx++); }).join("") + '</section>');
    }
    var endBoxes = fields.filter(function (f) { return f.group === "end"; });
    if (endBoxes.length) {
      parts.push('<section class="part conclPart"><h3 class="partHead">' + esc(t("conclusion")) + '</h3>' +
        endBoxes.map(function (f) { return boxHtml(f, idx++); }).join("") + '</section>');
    }

    app.innerHTML = header() + '<section class="card"><h2>' + esc(e.title) + '</h2>' +
      '<div class="levels">' + ["easy", "medium", "hard"].map(function (name) {
        return '<button class="' + (name === level ? "gold on" : "ghost") + '" data-level="' + name + '"><b>' +
          esc(t(name)) + '</b><br><small>' + esc(t(name === "easy" ? "easyB" : name === "medium" ? "medB" : "hardB")) + '</small></button>';
      }).join("") + '</div><p class="hint">' + esc(t("write")) + '</p>' +
      parts.join("") +
      '<p id="warn" class="warn" hidden></p><p><button class="coral" id="make">' + esc(t("make")) + '</button></p></section>';
    bindBase();
    Array.prototype.forEach.call(document.querySelectorAll("[data-level]"), function (btn) {
      btn.onclick = function () {
        keepBoxes();
        var fresh = data();
        fresh.essays[e.topicId].level = btn.getAttribute("data-level");
        fresh.essays[e.topicId].updated = Date.now();
        save(fresh);
        render();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll(".q"), function (btn) {
      btn.onclick = function () {
        keepBoxes();
        view.help = btn.getAttribute("data-role");
        showHelp(view.help, Number(btn.getAttribute("data-n")) || 0);
      };
    });
    document.getElementById("make").onclick = function () {
      var missing = keepBoxes();
      if (missing) {
        var warn = document.getElementById("warn");
        warn.hidden = false;
        warn.textContent = t("empty");
        var el = document.getElementById(missing);
        el.parentNode.classList.add("need");
        el.focus();
        return;
      }
      finishDay1();
    };
    if (view.help) showHelp(view.help);
  }

  function keepBoxes() {
    var e = current();
    var fields = boxesOf(e.level || "easy");
    var fresh = data();
    var row = fresh.essays[e.topicId];
    var missing = "";
    fields.forEach(function (field) {
      var el = document.getElementById(field.id);
      if (!el) return;
      row.boxes[field.id] = el.value;
      if (!missing && !el.value.trim()) missing = field.id;
    });
    row.updated = Date.now();
    save(fresh);
    return missing;
  }

  function joined(e) {
    var fields = boxesOf(e.level || "easy");
    var paras = [];
    var buf = [];
    var group = "";
    fields.forEach(function (field) {
      var g = field.group + (field.n || "");
      if (g !== group && buf.length) { paras.push(buf.join(" ")); buf = []; }
      group = g;
      buf.push((e.boxes[field.id] || "").trim());
    });
    if (buf.length) paras.push(buf.join(" "));
    return paras.filter(Boolean).join("\n\n");
  }

  function finishDay1() {
    var fresh = data();
    var e = fresh.essays[view.id];
    e.joined = joined(e);
    e.day1 = true;
    e.step = Math.max(e.step || 1, 1);
    e.updated = Date.now();
    save(fresh);
    postStep(e, 1);
    view.name = "paper";
    confetti();
    render();
  }

  function examplesFor(role, n) {
    var ex = window.ESSAY_EX || {};
    if (n && ex[role] && ex[role][String(n)]) return ex[role][String(n)];
    if (ex[role] && ex[role].length) return ex[role];
    return [];
  }

  function showHelp(role, n) {
    var d = data();
    var lang = d.lang;
    var rows = examplesFor(role, n);
    var key = role + (n ? ":" + n : "");
    var names = ROLE_NAMES[lang] || ROLE_NAMES.en;
    var flat = [];
    rows.forEach(function (row) {
      if (row.lead) flat.push(row.lead);
      flat.push(row.text);
    });
    var cached = d.gloss[lang + ":ex:" + key];
    var tr = (lang !== "en" && cached && cached.length === flat.length) ? cached : null;
    var at = 0;
    var list = rows.map(function (row) {
      var lead = "";
      if (row.lead) {
        lead = '<span class="exLead">' + esc(row.lead) + '</span>';
        if (tr) lead += '<span class="exLead">' + esc(tr[at]) + '</span>';
        at++;
      }
      var en = '<span class="exEn">' + esc(row.text) + '</span>';
      var ttext = tr ? '<span class="exTr">' + esc(tr[at] || "") + '</span>' : '<span class="exTr"></span>';
      at++;
      return '<li>' + lead + en + ttext + '</li>';
    }).join("");
    var sheet = document.createElement("div");
    sheet.className = "modal";
    sheet.innerHTML = '<div class="sheet"><h2>' + esc(names[role] || names.point) +
      (n ? ' <span class="exN">' + esc(t("body")) + ' ' + n + '</span>' : '') + '</h2>' +
      '<p class="exWhat">' + esc(t(role)) + '</p>' +
      '<p class="exNote">' + esc(t("samples")) + '</p>' +
      '<ol class="exList">' + list + '</ol>' +
      '<p><button class="gold" id="close-help">' + esc(t("close")) + '</button></p></div>';
    document.body.appendChild(sheet);
    sheet.onclick = function (event) { if (event.target === sheet) closeHelp(sheet); };
    document.getElementById("close-help").onclick = function () { closeHelp(sheet); };
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeHelp(sheet);
    });
    if (lang === "en" || tr || !flat.length) return;
    api({ kind: "translate", lang: lang, texts: flat }).then(function (res) {
      var texts = (res && res.texts) || [];
      if (texts.length !== flat.length) return;
      var fresh = data();
      fresh.gloss[lang + ":ex:" + key] = texts;
      save(fresh);
      var node = sheet.querySelector(".exList");
      if (node) {
        var at2 = 0;
        Array.prototype.forEach.call(node.querySelectorAll("li"), function (li) {
          var leads = li.querySelectorAll(".exLead");
          var en = li.querySelector(".exEn");
          var trn = li.querySelector(".exTr");
          if (leads.length) {
            var add = document.createElement("span");
            add.className = "exLead";
            add.textContent = texts[at2] || "";
            en.parentNode.insertBefore(add, en);
            at2++;
          }
          if (trn) trn.textContent = texts[at2] || "";
          at2++;
        });
      }
    }).catch(function () {});
  }

  function closeHelp(sheet) {
    if (sheet && sheet.parentNode) sheet.remove();
    view.help = null;
  }

  function renderPaper() {
    var e = current();
    app.innerHTML = header() + '<section class="card"><h2>' + esc(t("paper")) + '</h2>' +
      '<p class="note">' + esc(t("paperNote")) + '</p><div class="essay">' + esc(e.joined || joined(e)) + '</div>' +
      '<p>' + esc(t("saved")) + '</p><p><button class="ghost" id="edit">' + esc(t("back")) + '</button> <button class="teal" id="today2">' + esc(t("day2")) + '</button></p></section>';
    bindBase();
    document.getElementById("edit").onclick = function () { view.name = "write"; render(); };
    document.getElementById("today2").onclick = function () { view.name = "rewrite"; render(); };
  }

  function renderRewrite() {
    var e = current();
    if (!e || !e.day1) { view.name = "topics"; render(); return; }
    var school = e.school || "middle school";
    var words = e.words || 200;
    app.innerHTML = header() + '<section class="card"><h2>' + esc(e.title) + '</h2>' +
      '<div class="essay">' + esc(e.joined) + '</div>' +
      '<p><label class="lbl">' + esc(t("school")) + '</label><select id="school">' +
      SCHOOLS.map(function (name) { return '<option' + (name === school ? " selected" : "") + '>' + name + '</option>'; }).join("") +
      '</select></p><p><label class="lbl">' + esc(t("count")) + '</label><select id="words">' +
      COUNTS.map(function (n) { return '<option' + (n === words ? " selected" : "") + '>' + n + '</option>'; }).join("") +
      '</select></p><p><button class="coral" id="go-rewrite"' + (view.busy ? " disabled" : "") + '>' +
      esc(view.busy ? t("working") : t("rewrite")) + '</button></p>' +
      '<p id="fail" class="warn" hidden></p>' + resultHtml(e) + '</section>';
    bindBase();
    document.getElementById("go-rewrite").onclick = doRewrite;
    wireMarks();
  }

  function resultHtml(e) {
    if (!e.rewrite) return "";
    return '<h3>' + esc(t("notebook")) + '</h3><div class="essay" id="pretty">' + pretty(e) + '</div>' +
      '<p><b>' + esc(t("total")) + ':</b> ' + esc(e.wordCount) + '</p>' +
      '<h3>' + esc(t("words")) + '</h3><div class="words">' + (e.newWords || []).map(function (w) {
        return '<div><b>' + esc(w.word) + '</b><br>' + esc(w.meaning) + '</div>';
      }).join("") + '</div><p><button class="teal" id="today3">' + esc(t("day3")) + '</button></p>';
  }

  function pretty(e) {
    var html = esc(e.rewrite);
    (e.newWords || []).forEach(function (w) {
      var safe = esc(w.word);
      var re = new RegExp("\\b" + safe.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i");
      html = html.replace(re, '<mark class="word" tabindex="0">' + safe + '<span class="tip">' + esc(w.meaning) + '</span></mark>');
    });
    return html;
  }

  function wireMarks() {
    var next = document.getElementById("today3");
    if (next) next.onclick = function () { view.name = "speak"; view.q = 0; view.hits = []; view.finished = false; render(); };
    Array.prototype.forEach.call(document.querySelectorAll("mark.word"), function (mark) {
      mark.onclick = function () { mark.classList.toggle("show"); };
    });
  }

  function doRewrite() {
    var fresh = data();
    var e = fresh.essays[view.id];
    e.school = document.getElementById("school").value;
    e.words = Number(document.getElementById("words").value);
    save(fresh);
    view.busy = true;
    render();
    api({ draft: e.joined, school: e.school, words: e.words, lang: data().lang }).then(function (res) {
      view.busy = false;
      if (!res.essay) throw new Error("empty");
      var again = data();
      var row = again.essays[view.id];
      row.rewrite = res.essay;
      row.wordCount = res.wordCount;
      row.newWords = res.words || [];
      row.step = Math.max(row.step || 1, 2);
      row.updated = Date.now();
      save(again);
      postStep(row, 2);
      confetti();
      render();
    }).catch(function () {
      view.busy = false;
      render();
      var fail = document.getElementById("fail");
      if (fail) { fail.hidden = false; fail.textContent = t("fail"); }
    });
  }

  function renderSpeak() {
    var e = current();
    if (!e || !e.rewrite) { view.name = "rewrite"; render(); return; }
    var words = e.newWords || [];
    var q = Math.min(view.q || 0, Math.max(words.length - 1, 0));
    var pron = readScore(e);
    app.innerHTML = header() + '<section class="card"><h2>' + esc(t("day3")) + '</h2>' +
      '<div id="listen"></div>' +
      '<div id="read"></div>' +
      readingHtml(pron) +
      quizHtml(e, words, q) + '</section>';
    bindBase();
    if (window.EssayListen) {
      window.EssayListen.mount(document.getElementById("listen"), e.rewrite, {
        listenTitle: t("listenTitle"), listenNote: t("listenNote"), listenOff: t("listenOff"),
        play: t("play"), pause: t("pause"), restart: t("restart"),
        speed: t("speed"), voice: t("voice"),
        voiceLoading: t("voiceLoading"), voiceReady: t("voiceReady"), voiceFailed: t("voiceFailed")
      });
    }
    if (window.EssaySpeak) {
      window.EssaySpeak.mount(document.getElementById("read"), e.rewrite, {
        labels: {
          readTitle: t("readTitle"), readHow: t("readHow"), hear: t("hear"), sayBtn: t("sayBtn"),
          recording: t("recording"), checking: t("checking"), again: t("again"), lineOk: t("lineOk"),
          tries: t("tries"), moveOn: t("moveOn"),
          dlWait: t("dlWait"), dlReady: t("dlReady"), dlFail: t("dlFail"), micNo: t("micNo")
        },
        onUpdate: function (summary) { saveRead(e.topicId, summary); }
      });
    }
    var check = document.getElementById("check");
    if (check) check.onclick = function () { grade(words, q); };
  }

  /* Day 3 reading check is built into this page (js/speak.js): the student
     listens to each sentence of their own essay, says it, and the HuBERT
     phoneme checker from Pronounce scores every word. The run is filed with
     the essay once every sentence has passed: one row, average score, into the
     same book as every other program (MRJ_SCORES -> ClassroomMetrics). */
  function readScore(e) {
    if (e.readPct == null) return null;
    return { pct: e.readPct, passed: e.readPassed || 0, total: e.readTotal || 0 };
  }

  function readingHtml(pron) {
    if (!pron) return '<p class="readScore waiting"><b>' + esc(t("readingScore")) + ':</b> ' + esc(t("readingNone")) + '</p>';
    var lines = t("readingLines").replace("{n}", String(pron.passed)).replace("{m}", String(pron.total));
    return '<p class="readScore"><b>' + esc(t("readingScore")) + ': ' + esc(pron.pct) + '%</b> \u00b7 ' + esc(lines) + '</p>';
  }

  function saveRead(topicId, summary) {
    var fresh = data();
    var row = fresh.essays[topicId];
    if (!row || !summary || !summary.total || !summary.tried) return;
    row.readPct = summary.pct;
    row.readPassed = summary.passed;
    row.readTotal = summary.total;
    row.readAt = Date.now();
    row.updated = row.updated || Date.now();
    var post = summary.done && row.readRun !== summary.runId;
    if (post) {
      row.readRun = summary.runId;
      row.readDoneAt = Date.now();
      row.step = 3;
    }
    save(fresh);
    var live = document.querySelector(".readScore");
    if (live && row.readPct != null) {
      var words = t("readingLines").replace("{n}", String(row.readPassed || 0)).replace("{m}", String(row.readTotal || 0));
      live.className = "readScore";
      live.innerHTML = '<b>' + esc(t("readingScore")) + ': ' + esc(row.readPct) + '%</b> \u00b7 ' + esc(words);
    }
    if (!post || !window.MRJ_SCORES || !student()) return;
    MRJ_SCORES.post({
      courseName: "Essay",
      itemId: "essay:" + row.topicId + ":day3-read",
      itemType: "pronunciation",
      scoreValue: summary.pct,
      scoreMax: 100,
      correctness: summary.pct >= 70 ? "correct" : "incorrect",
      metadata: {
        title: row.title, step: 3, lines: summary.total, passed: summary.passed,
        level: row.level || "", school: row.school || "", words: row.words || "",
        essayWords: row.wordCount || "", source: "essay-speak", grader: "hubert-phoneme", passMark: 70, passAt70: summary.passed === summary.total
      }
    });
  }

  function quizHtml(e, words, q) {
    if (!words.length) return "<p>" + esc(t("fail")) + "</p>";
    if (view.finished) {
      return '<h3>' + esc(t("quiz")) + '</h3><p>' + esc(t("score").replace("{n}", e.quizScore)) + '</p><p>' + esc(t("done")) + '</p>';
    }
    var item = words[q];
    var choices = shuffle(choicesFor(words, q));
    return '<div class="quiz"><h3>' + esc(t("quiz")) + ' ' + (q + 1) + '/' + words.length + '</h3>' +
      '<p><b>' + esc(item.word) + '</b></p>' +
      choices.map(function (choice) {
        return '<button class="choice" data-choice="' + esc(choice) + '">' + esc(choice) + '</button>';
      }).join("") + '</div>';
  }

  function choicesFor(words, q) {
    var right = words[q].meaning;
    var pool = words.map(function (w) { return w.meaning; }).filter(function (m) { return m !== right; });
    var picks = [right];
    pool.forEach(function (m) { if (picks.length < 4 && picks.indexOf(m) < 0) picks.push(m); });
    while (picks.length < 4) picks.push(right + " ");
    return picks;
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function grade(words, q) {
    /* choices are the buttons; click one to answer */
  }

  function renderHow() {
    app.innerHTML = header() + '<section class="card"><h2>' + esc(t("how")) + '</h2>' +
      '<p><b>1.</b> ' + esc(t("d1")) + '</p><p><b>2.</b> ' + esc(t("d2")) + '</p><p><b>3.</b> ' + esc(t("d3")) + '</p>' +
      '<p class="note">' + esc(t("d1")) + '</p><p class="note">' + esc(t("d2")) + '</p>' +
      '<p class="note">' + esc(t("d3")) + '</p></section>';
    bindBase();
  }

  function render() {
    if (window.__essayListenStop) { window.__essayListenStop(); window.__essayListenStop = null; }
    if (window.__essaySpeakStop) { window.__essaySpeakStop(); window.__essaySpeakStop = null; }
    if (view.name === "topics") return renderTopics();
    if (view.name === "write") return renderWrite();
    if (view.name === "paper") return renderPaper();
    if (view.name === "rewrite") return renderRewrite();
    if (view.name === "speak") return renderSpeak();
    if (view.name === "how") return renderHow();
    renderHome();
  }

  document.addEventListener("click", function (event) {
    var btn = event.target.closest ? event.target.closest(".choice") : null;
    if (!btn || view.name !== "speak") return;
    var e = current();
    var words = e.newWords || [];
    var q = view.q || 0;
    var right = words[q] && words[q].meaning;
    var ok = btn.getAttribute("data-choice") === right;
    btn.classList.add(ok ? "right" : "wrong");
    if (!ok) {
      Array.prototype.forEach.call(document.querySelectorAll(".choice"), function (choice) {
        if (choice.getAttribute("data-choice") === right) choice.classList.add("right");
      });
    }
    view.hits = view.hits || [];
    view.hits[q] = ok ? 1 : 0;
    setTimeout(function () {
      view.q = q + 1;
      if (view.q >= words.length) {
        var score = view.hits.reduce(function (sum, n) { return sum + (n || 0); }, 0);
        var fresh = data();
        var row = fresh.essays[e.topicId];
        row.quizScore = score;
        row.step = 3;
        row.updated = Date.now();
        save(fresh);
        postStep(row, 3, score, 10);
        view.finished = true;
        confetti();
      }
      render();
    }, 700);
  });

  render();
})();
