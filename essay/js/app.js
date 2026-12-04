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
      easyB: "8 sentences. Each body has a point and one example or explanation.",
      medB: "13 sentences. Each body has a point, a real example, and an explanation.",
      hardB: "18 sentences. Each body also ends by coming back to your opinion.",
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
      readingNone: "Read the essay in Pronounce and come back. Your reading score will appear here.",
      readingLines: "{n} lines checked today",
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
      point: "One sentence. This is the reason.",
      support: "One sentence. An example or an explanation. One is enough. It must be true.",
      example: "One real example from your life, in your own words.",
      explain: "One sentence that explains how the example supports your opinion.",
      link: "One sentence that comes back to your opinion.",
      end: "The same opinion, in new words.",
      look: "One sentence that looks back at the three reasons.",
      last: "One last line a reader can remember.",
      body: "Body"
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
      easyB: "8문장. 각 본론은 이유 하나와 예시 또는 설명 하나.",
      medB: "13문장. 각 본론은 이유, 진짜 예시, 설명.",
      hardB: "18문장. 각 본론의 마지막은 네 의견으로 돌아와.",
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
      readingNone: "Pronounce에서 글을 읽고 돌아와. 그러면 읽기 점수가 여기에 나와.",
      readingLines: "오늘 확인한 문장 {n}개",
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
      point: "한 문장. 이것이 이유야.",
      support: "한 문장. 예시나 설명. 하나만 해도 돼. 사실이어야 해.",
      example: "네 삶에서 온 진짜 예시 한 문장. 네 말로.",
      explain: "그 예시가 네 의견을 어떻게 돕는지 한 문장.",
      link: "네 의견으로 돌아오는 한 문장.",
      end: "같은 의견을 새로운 말로.",
      look: "이유 세 가지를 돌아보는 한 문장.",
      last: "독자가 기억할 마지막 한 줄.",
      body: "본론"
    }
  };

  var PLANS = {
    easy: {
      intro: [{ id: "opinion", role: "opinion" }],
      body: [{ id: "point", role: "point" }, { id: "support", role: "example" }],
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
        { id: "explain", role: "explain" },
        { id: "link", role: "link" }
      ],
      ending: [
        { id: "end", role: "end" },
        { id: "look", role: "look" },
        { id: "last", role: "last" }
      ]
    }
  };

  /* Ten examples for each box. Every box asks for a different kind of
     sentence, so the examples never repeat across boxes. */
  var ROLE_NAMES = {
    en: { topic: "Topic sentence", opinion: "Opinion sentence", map: "Three reasons", point: "Point",
      example: "Example", explain: "Explanation", link: "Tie-back", end: "Ending", look: "Look back",
      last: "Last line" },
    ko: { topic: "주제 문장", opinion: "의견 문장", map: "이유 세 가지", point: "이유",
      example: "예시", explain: "설명", link: "다시 잇기", end: "끝맺음", look: "돌아보기",
      last: "마지막 한 줄" }
  };

  var EXAMPLES = {
    topic: [
      "This essay is about school lunches.",
      "This essay is about my grandmother's house.",
      "This essay is about why students need sleep.",
      "This essay is about the beach near my town.",
      "This essay is about learning to swim.",
      "This essay is about phones in the classroom.",
      "This essay is about my first part-time job.",
      "This essay is about winter in Korea.",
      "This essay is about helping at home.",
      "This essay is about the best season for sports."
    ],
    opinion: [
      "I think every school should have a small garden.",
      "Students should get more time to eat lunch.",
      "My town needs a bigger library.",
      "Learning to cook is more useful than learning to sew.",
      "A pet makes a home happier.",
      "Middle school should not start before nine o'clock.",
      "Riding a bike to school is better than taking the bus.",
      "Everyone should learn one song by heart.",
      "Short videos are a waste of a free afternoon.",
      "Families should eat dinner together once a week."
    ],
    map: [
      "The three reasons are money, time, and safety.",
      "The three reasons are my mother, my coach, and my own first try.",
      "The three reasons are cost, health, and the weather.",
      "The three reasons are noise, space, and a place to sit.",
      "The three reasons are learning, friendship, and fun.",
      "My three reasons are the bus, the walk, and the rain.",
      "The three reasons are the food, the price, and the people.",
      "The three reasons are practice, patience, and a good teacher.",
      "The three reasons are my sister, my neighbour, and one letter.",
      "The three reasons are sleep, breakfast, and a quiet morning."
    ],
    point: [
      "The first reason is money.",
      "The second reason is time.",
      "The third reason is safety.",
      "First, a school garden is cheap to start.",
      "Second, a garden gives students something to do after lunch.",
      "Third, a garden teaches patience.",
      "My first reason is my grandmother's cooking.",
      "The main reason is the long walk home.",
      "Another reason is that the library is always full.",
      "The first reason is that swimming can save a life."
    ],
    example: [
      "Last summer my family grew tomatoes on our balcony.",
      "My class has thirty-two students and one small table for lunch.",
      "On Saturday I waited forty minutes for a seat at the library.",
      "My cousin cooked rice and eggs for us when his mother was sick.",
      "Our dog waits by the door every day at four o'clock.",
      "Last Monday I fell asleep in second period because I woke up at six.",
      "I rode my bike to school for two weeks in October.",
      "My teacher sang an old song at the school festival.",
      "I watched short videos for three hours last Sunday.",
      "My family eats dinner together on Sundays, and that is when we talk."
    ],
    explain: [
      "That small garden made our balcony a place we wanted to be.",
      "Because everyone eats at the same time, the slow eaters get no chance.",
      "When the library is full, students go home instead of reading.",
      "If a fifteen-year-old can cook a meal, he can take care of himself.",
      "That one dog shows how much a pet gives to a house.",
      "If class started at nine, I could sleep enough and listen better.",
      "Riding gave me twenty quiet minutes before the noise of school.",
      "One song can take a hundred people to the same feeling.",
      "Losing those three hours made me tired on Monday.",
      "When we talk at dinner, I learn what my parents really think."
    ],
    link: [
      "That is why a small garden belongs in every school.",
      "So money is one real reason for a longer lunch break.",
      "A full library is exactly why our town needs a bigger one.",
      "Cooking for himself is the reason I say cooking matters more.",
      "A dog at the door is one reason a pet makes a home happier.",
      "That morning shows why nine o'clock is the right start.",
      "Twenty quiet minutes are why the bike wins.",
      "That feeling is why one song is worth learning.",
      "Those three hours are why I stopped watching short videos.",
      "That table talk is why dinner together matters."
    ],
    end: [
      "For these reasons, every school should have a garden.",
      "In short, students need a longer lunch break.",
      "So our town should build a bigger library.",
      "Anyone can learn to cook, and that is why it matters.",
      "A pet is worth the work, and a home feels better with one.",
      "Middle school should begin at nine o'clock.",
      "The bike, not the bus, is the better way to school.",
      "Everyone should learn one song by heart.",
      "Short videos are not worth a free afternoon.",
      "Families should eat dinner together once a week."
    ],
    look: [
      "Money, time, and safety all point the same way.",
      "My mother, my coach, and my first try told me the same thing.",
      "Cost, health, and weather are three good reasons.",
      "The food, the price, and the people were all in the same place.",
      "Practice, patience, and a good teacher all matter.",
      "Sleep, breakfast, and a quiet morning work together.",
      "The bus, the walk, and the rain were all part of my answer.",
      "Learning, friendship, and fun came from one small club.",
      "My sister, my neighbour, and one letter are enough proof.",
      "Noise, space, and a place to sit were the three problems."
    ],
    last: [
      "A garden grows more than food.",
      "Thirty minutes can change a whole afternoon.",
      "A full library is a good problem to fix.",
      "If you can feed yourself, you can live anywhere.",
      "A dog at the door is worth every walk.",
      "Sleep first, then school.",
      "Two wheels beat four on a school morning.",
      "One song is a small thing that stays.",
      "Put the phone down and the afternoon comes back.",
      "One dinner a week is a small promise that holds."
    ]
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
        listening: essay.listenPlays || 0, pronPct: essay.pronPct != null ? essay.pronPct : "",
        pronLines: essay.pronLines || "", quizScore: essay.quizScore != null ? essay.quizScore : ""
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
      var bg = c.c1 === "rainbow"
        ? "linear-gradient(135deg,#ff4d6d,#ffb703,#4cc9f0)"
        : "linear-gradient(135deg," + c.c1 + "," + c.c2 + ")";
      return '<button class="cat" data-cat="' + esc(c.id) + '" style="background:' + esc(bg) + ';animation-delay:' + (i * 45) + 'ms">' +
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
    app.innerHTML = header() + '<section class="card"><h2>' + esc(e.title) + '</h2>' +
      '<div class="levels">' + ["easy", "medium", "hard"].map(function (name) {
        return '<button class="' + (name === level ? "gold on" : "ghost") + '" data-level="' + name + '"><b>' +
          esc(t(name)) + '</b><br><small>' + esc(t(name === "easy" ? "easyB" : name === "medium" ? "medB" : "hardB")) + '</small></button>';
      }).join("") + '</div><p>' + esc(t("write")) + '</p>' +
      fields.map(function (field, index) {
        var label = (field.group === "body" ? t("body") + " " + field.n + " · " : "") + t(field.role);
        return '<div class="box" style="animation-delay:' + (index * 30) + 'ms"><div class="head"><label class="lbl" for="' + field.id + '">' +
          esc(label) + '</label><button class="q" data-role="' + field.role + '" type="button">' + esc(t("help")) + '</button></div>' +
          '<p>' + esc(t(field.role)) + '</p><textarea id="' + field.id + '">' + esc(e.boxes[field.id] || "") + '</textarea></div>';
      }).join("") +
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
        showHelp(view.help);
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

  function showHelp(role) {
    var d = data();
    var lang = d.lang;
    var lines = EXAMPLES[role] || EXAMPLES.point;
    var cached = d.gloss[lang + ":ex:" + role];
    var tr = (lang !== "en" && cached && cached.length === lines.length) ? cached : null;
    var list = lines.map(function (line, i) {
      return '<li><span class="exEn">' + esc(line) + '</span>' +
        '<span class="exTr">' + esc(tr ? tr[i] : "") + '</span></li>';
    }).join("");
    var sheet = document.createElement("div");
    sheet.className = "modal";
    var names = ROLE_NAMES[lang] || ROLE_NAMES.en;
    sheet.innerHTML = '<div class="sheet"><h2>' + esc(names[role] || names.point) + '</h2>' +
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
    if (lang === "en" || tr) return;
    api({ kind: "translate", lang: lang, texts: lines }).then(function (res) {
      var texts = (res && res.texts) || [];
      if (texts.length !== lines.length) return;
      var fresh = data();
      fresh.gloss[lang + ":ex:" + role] = texts;
      save(fresh);
      var nodes = sheet.querySelectorAll(".exTr");
      Array.prototype.forEach.call(nodes, function (node, i) { node.textContent = texts[i] || ""; });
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
    var pron = readingScore(e);
    app.innerHTML = header() + '<section class="card"><h2>' + esc(t("day3")) + '</h2>' +
      '<div id="listen"></div>' +
      '<p class="note">' + esc(t("practiceNote")) + '</p>' +
      '<p><button class="teal" id="speak">' + esc(t("practice")) + '</button></p>' +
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
    recordReading(e, pron);
    document.getElementById("speak").onclick = function () {
      var text = e.rewrite;
      localStorage.setItem("mrj-essay-speak", text);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () {});
      window.open("https://mrjkorea.github.io/pronounce/practice/", "_blank", "noopener");
    };
    var check = document.getElementById("check");
    if (check) check.onclick = function () { grade(words, q); };
  }

  /* The student reads the essay in Pronounce, which is on this same site, so the
     reading score is already on this device under its own key. Read it back and
     file it with the essay: one row per new reading, in the same book as every
     other program (MRJ_SCORES -> ClassroomMetrics). */
  function flat(s) {
    return String(s || "").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
      .replace(/\s+/g, " ").trim();
  }

  function readingScore(e) {
    var hist;
    try { hist = JSON.parse(localStorage.getItem("pronounce-practice-history-v1") || "[]"); }
    catch (err) { return null; }
    if (!Array.isArray(hist) || !hist.length) return null;
    var essay = flat(e.rewrite);
    if (!essay) return null;
    var today = new Date().toDateString();
    var hit = hist.filter(function (r) {
      var text = flat(r && r.text);
      return text.length > 8 && essay.indexOf(text) > -1 && new Date(r.at).toDateString() === today;
    });
    if (!hit.length) return null;
    var sum = 0, latest = 0;
    hit.forEach(function (r) { sum += Number(r.scorePct) || 0; latest = Math.max(latest, r.at || 0); });
    return { pct: Math.round(sum / hit.length), lines: hit.length, at: latest };
  }

  function readingHtml(pron) {
    if (!pron) return '<p class="readScore waiting"><b>' + esc(t("readingScore")) + ':</b> ' + esc(t("readingNone")) + '</p>';
    return '<p class="readScore"><b>' + esc(t("readingScore")) + ': ' + esc(pron.pct) + '%</b> \u00b7 ' +
      esc(t("readingLines").replace("{n}", pron.lines)) + '</p>';
  }

  function recordReading(e, pron) {
    if (!pron || e.pronAt === pron.at) return;
    var fresh = data();
    var row = fresh.essays[e.topicId];
    if (!row) return;
    row.pronPct = pron.pct;
    row.pronLines = pron.lines;
    row.pronAt = pron.at;
    row.updated = Date.now();
    save(fresh);
    if (!window.MRJ_SCORES || !student()) return;
    MRJ_SCORES.post({
      courseName: "Essay",
      itemId: "essay:" + row.topicId + ":day3-read",
      itemType: "pronunciation",
      scoreValue: pron.pct,
      scoreMax: 100,
      correctness: pron.pct >= 60 ? "correct" : "incorrect",
      metadata: {
        title: row.title, step: 3, lines: pron.lines,
        level: row.level || "", school: row.school || "", words: row.words || "",
        essayWords: row.wordCount || "", source: "pronounce-practice"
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
