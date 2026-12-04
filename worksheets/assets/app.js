/* MRJ Grammar Worksheets — 34 sheets, grammar-first items, forced audio (Jay, 2026-12-04) */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var who = document.getElementById("who");
  var DATA = null;
  var STORE = "mrj-ws-progress-v1";
  var PROGRAM = "mrj-worksheets";
  var V = "20261204a";

  /* ---------- small helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function printSheet(sheet) {
    var w = window.open("", "_blank");
    if (!w) return;
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Worksheet ' + pad2(sheet.n) +
      '</title><style>@page{size:landscape;margin:6mm}body{margin:0}img{width:100%;display:block}</style></head><body><img src="' +
      sheet.img + '" onload="window.print()"></body></html>');
    w.document.close();
  }

  function progress() {
    try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (e) { return {}; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(STORE, JSON.stringify(p)); } catch (e) {}
    markWho();
  }
  function sheetState(n) { return progress()[pad2(n)] || {}; }
  function setSheetState(n, patch) {
    var p = progress();
    var k = pad2(n);
    p[k] = Object.assign({}, p[k] || {}, patch);
    saveProgress(p);
  }

  /* ---------- sign-in ---------- */
  function studentName() {
    try {
      var api = window.MRJSignin || window.MRJ_AUTH;
      if (!api) return "";
      if (typeof api.student === "function") return api.student() || "";
      if (typeof api.getStudent === "function") return api.getStudent() || "";
      if (api.studentName) return api.studentName;
      if (api.studentId) return api.studentId;
    } catch (e) {}
    return "";
  }
  function signedIn() {
    try {
      var api = window.MRJSignin || window.MRJ_AUTH;
      if (api && typeof api.isSignedIn === "function") return api.isSignedIn() === true;
    } catch (e) {}
    return studentName() !== "";
  }
  function markWho() {
    var name = studentName();
    who.textContent = name ? ("Signed in: " + name) : "Not signed in";
  }
  ["mrj-auth", "mrj-signin", "mrj-auth-ready", "mrj-teacher"].forEach(function (ev) {
    document.addEventListener(ev, markWho);
  });
  var ticks = 0;
  var timer = setInterval(function () {
    markWho();
    if (++ticks > 20) clearInterval(timer);
  }, 500);

  /* ---------- score rows ---------- */
  function post(opts) {
    if (!window.MRJ_SCORES || typeof window.MRJ_SCORES.post !== "function") return;
    if (!signedIn()) return;
    try {
      window.MRJ_SCORES.post(Object.assign({
        program: PROGRAM,
        appName: "Grammar Worksheets",
        source: "mrj-web",
        itemType: "worksheet_step",
        completed: true
      }, opts));
    } catch (e) {}
  }
  function gateRow(sheet, passed, attempts) {
    post({
      itemId: "ws" + pad2(sheet.n) + ":gate",
      scoreValue: passed ? 3 : 0,
      scoreMax: 3,
      scorePct: passed ? 100 : 0,
      courseName: "Grammar Worksheets",
      bookTitle: "Grammar Worksheets 01-34",
      metadata: { worksheet: sheet.n, topic: sheet.topic, attempts: attempts, gate: passed ? "pass" : "fail" }
    });
  }
  function stepRow(sheet, step, value, max, extra) {
    post({
      itemId: "ws" + pad2(sheet.n) + ":" + step,
      scoreValue: value,
      scoreMax: max,
      scorePct: max ? Math.round((value / max) * 100) : 0,
      courseName: "Grammar Worksheets",
      bookTitle: "Grammar Worksheets 01-34",
      metadata: Object.assign({ worksheet: sheet.n, topic: sheet.topic }, extra || {})
    });
  }

  /* ---------- views ---------- */
  function renderList() {
    clear(app);
    app.appendChild(el("h1", null, "Grammar Worksheets"));
    app.appendChild(el("p", "lead",
      "Pick your worksheet. Do the word practice on the computer, pass the three questions, and the site tells you that you may start the paper."));

    var grid = el("div", "grid");
    DATA.sheets.forEach(function (s) {
      var st = sheetState(s.n);
      var a = el("a", "tile");
      a.href = "#/ws/" + pad2(s.n);
      var thumb = el("div", "thumb");
      var img = document.createElement("img");
      img.src = s.img;
      img.alt = "Worksheet " + pad2(s.n) + " — " + s.topic;
      img.loading = "lazy";
      thumb.appendChild(img);
      thumb.appendChild(el("span", "num-badge", String(s.n)));
      a.appendChild(thumb);
      var body = el("div", "body");
      body.appendChild(el("div", "topic", s.topic));
      var b = el("span", "badge" + (st.gate ? " done" : ""), st.gate ? "Ready to start" : "Word practice first");
      body.appendChild(b);
      a.appendChild(body);
      grid.appendChild(a);
    });
    app.appendChild(grid);
  }

  function renderSheet(n) {
    var sheet = DATA.sheets.filter(function (s) { return s.n === n; })[0];
    if (!sheet) { location.hash = "#/"; return; }
    clear(app);
    var st = sheetState(n);

    var head = el("div", "sheet-head");
    var left = el("div");
    left.appendChild(el("h1", null, "Worksheet " + pad2(n) + " — " + sheet.topic));
    left.appendChild(el("div", "sub", "One page. Print it, then do it by hand."));
    head.appendChild(left);

    var actions = el("div");
    actions.style.marginLeft = "auto";
    var print = el("a", "btn", "Print the sheet");
    if (sheet.pdf) {
      print.href = sheet.pdf;
      print.target = "_blank";
      print.rel = "noopener";
    } else {
      print.href = "#";
      print.addEventListener("click", function (e) { e.preventDefault(); printSheet(sheet); });
    }
    actions.appendChild(print);
    head.appendChild(actions);
    app.appendChild(head);

    var wrap = el("div", "sheet-body");

    var paper = el("div", "paper");
    var pimg = document.createElement("img");
    pimg.src = sheet.img;
    pimg.alt = "Worksheet " + pad2(n);
    paper.appendChild(pimg);
    paper.appendChild(el("div", "hint", "Click the sheet to open the word practice"));
    paper.addEventListener("click", function () {
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
      if (!panel.dataset.started) startSession();
    });
    wrap.appendChild(paper);

    var panel = el("div", "panel");
    panel.id = "panel";
    wrap.appendChild(panel);
    app.appendChild(wrap);

    buildPanel(panel, sheet, st);
  }

  /* ---------- session ---------- */
  function stageLabels(sheet) {
    return sheet.kind === "sort"
      ? ["Sort", "Sort again", "Three questions"]
      : ["Match", "Memory", "Three questions"];
  }
  function stageBar(sheet, current) {
    var bar = el("div", "stages");
    stageLabels(sheet).forEach(function (label, i) {
      var s = el("div", "stage" + (i + 1 === current ? " active" : (i + 1 < current ? " done" : "")), label);
      bar.appendChild(s);
    });
    return bar;
  }

  function buildPanel(panel, sheet, st) {
    clear(panel);
    panel.dataset.started = "";
    panel.appendChild(el("h2", null, "Word practice"));
    panel.appendChild(el("p", "note", sheet.kind === "sort"
      ? "Sort the words, then sort them again, then three questions. All of it must be right before you start the paper."
      : "Match the words, then the memory game, then three questions. All three must be right before you start the paper."));

    if (st.gate) {
      panel.appendChild(el("div", "unlock",
        "You may start Worksheet " + pad2(sheet.n) + " on paper. Print it and work by hand."));
      var again = el("button", "btn ghost", "Do the word practice again");
      again.type = "button";
      again.style.marginTop = "12px";
      again.addEventListener("click", function () { startSession(); });
      panel.appendChild(again);
      panel.appendChild(el("p", "small", "Passed on " + st.gate + "."));
      return;
    }

    var start = el("button", "btn primary", "Start the word practice");
    start.type = "button";
    start.addEventListener("click", function () { startSession(); });
    panel.appendChild(start);
    panel.appendChild(el("p", "small", "About three minutes. Sound plays on every tap."));

    panel._start = start;
  }

  /* ---------- audio: always on, no switch ---------- */
  var speaker = null;
  function play(stage, file) {
    try {
      if (speaker) { speaker.pause(); speaker = null; }
      speaker = new Audio("audio/" + stage + "/" + file);
      speaker.volume = 1;
      var pr = speaker.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function head(panel, title, note) {
    clear(panel);
    var row = el("div", "panel-head");
    var left = el("div");
    left.appendChild(el("h2", null, title));
    if (note) left.appendChild(el("p", "note", note));
    row.appendChild(left);
    panel.appendChild(row);
  }
  function itemAudio(stage, it, lang) {
    return it.id + "-" + lang + ".mp3";
  }

  /* ---------- session entry ---------- */
  function startSession() {
    var panel = document.getElementById("panel");
    var m = location.hash.match(/#\/ws\/(\d+)/);
    var n = m ? parseInt(m[1], 10) : 0;
    var sheet = DATA.sheets.filter(function (s) { return s.n === n; })[0];
    if (!sheet) return;
    panel.dataset.started = "1";
    if (sheet.kind === "sort") renderSort(panel, sheet, 0, 0);
    else renderMatch(panel, sheet);
  }

  /* ---------- pair: match ---------- */
  function renderMatch(panel, sheet) {
    var items = sheet.items;
    var total = items.length;
    head(panel, "Step 1 — Match", "Tap an English word, then its Korean meaning. Every tap plays the sound.");
    panel.appendChild(stageBar(sheet, 1));
    play("match", "ph1.mp3");

    var rand = mulberry32(sheet.n * 104729 + Date.now() % 100000);
    var lefts = shuffle(items, rand);
    var rights = shuffle(items, rand);
    var sel = null, done = 0, wrong = 0;

    var prog = el("div", "progress");
    var fill = el("div", "progress-fill");
    prog.appendChild(fill);
    panel.appendChild(prog);
    var status = el("div", "status", "0 of " + total + " pairs");
    panel.appendChild(status);

    var cols = el("div", "match-cols");
    var colL = el("div", "mcol");
    var colR = el("div", "mcol");
    colL.appendChild(el("div", "mcol-title", "English"));
    colR.appendChild(el("div", "mcol-title", "한국어"));

    function refresh() {
      fill.style.width = (done / total) * 100 + "%";
      if (done < total) status.textContent = done + " of " + total + " pairs";
    }
    function finish() {
      status.className = "status ok";
      status.textContent = "All matched." + (wrong ? " " + wrong + " wrong tries." : " No mistakes.");
      play("match", "ph3.mp3");
      stepRow(sheet, "match", total, total, { wrong: wrong });
      setTimeout(function () { renderMemory(panel, sheet); }, 1400);
    }

    function tap(btn, it, side) {
      if (btn.disabled) return;
      play("match", itemAudio("match", it, side));
      if (!sel) { sel = { btn: btn, it: it, side: side }; btn.classList.add("sel"); return; }
      if (sel.btn === btn) { btn.classList.remove("sel"); sel = null; return; }
      if (sel.side === side) {
        sel.btn.classList.remove("sel");
        sel = { btn: btn, it: it, side: side };
        btn.classList.add("sel");
        return;
      }
      if (sel.it.id === it.id) {
        var a = sel.btn;
        a.classList.remove("sel"); a.classList.add("ok"); a.disabled = true;
        btn.classList.add("ok"); btn.disabled = true;
        sel = null; done++; refresh();
        if (done === total) finish();
      } else {
        wrong++;
        var was = sel.btn;
        btn.classList.add("bad");
        was.classList.remove("sel");
        was.classList.add("bad");
        sel = null;
        setTimeout(function () {
          btn.classList.remove("bad");
          was.classList.remove("bad");
        }, 620);
      }
    }

    lefts.forEach(function (it) {
      var b = el("button", "mbtn mbtn-en", it.en);
      b.type = "button";
      b.addEventListener("click", function () { tap(b, it, "e"); });
      colL.appendChild(b);
    });
    rights.forEach(function (it) {
      var b = el("button", "mbtn mbtn-ko", it.ko);
      b.type = "button";
      b.addEventListener("click", function () { tap(b, it, "k"); });
      colR.appendChild(b);
    });
    cols.appendChild(colL);
    cols.appendChild(colR);
    panel.appendChild(cols);
    refresh();
  }

  /* ---------- pair: memory ---------- */
  function renderMemory(panel, sheet) {
    var total = sheet.items.length;
    head(panel, "Step 2 — Memory", "Turn two cards. Match each English word with its Korean meaning.");
    panel.appendChild(stageBar(sheet, 2));
    play("memory", "ph1.mp3");

    var rand = mulberry32(sheet.n * 7919 + Date.now() % 100000);
    var cards = [];
    sheet.items.forEach(function (it) {
      cards.push({ id: it.id, label: it.en, it: it, side: "e" });
      cards.push({ id: it.id, label: it.ko, it: it, side: "k" });
    });
    cards = shuffle(cards, rand);

    var grid = el("div", "mem-grid");
    var open = [], matched = 0, moves = 0, locked = false;
    var status = el("div", "status", "0 of " + total + " pairs");
    var prog = el("div", "progress");
    var fill = el("div", "progress-fill");
    prog.appendChild(fill);

    cards.forEach(function (c) {
      var card = el("div", "mcard");
      var inner = el("div", "mcard-inner");
      var back = el("div", "mcard-face mcard-back");
      back.appendChild(el("span", "mcard-mark", "?"));
      var front = el("div", "mcard-face mcard-front " + (c.side === "k" ? "is-ko" : "is-en"), c.label);
      inner.appendChild(back);
      inner.appendChild(front);
      card.appendChild(inner);
      card.addEventListener("click", function () {
        if (locked || card.classList.contains("matched") || card.classList.contains("open")) return;
        card.classList.add("open");
        play("memory", itemAudio("memory", c.it, c.side));
        open.push({ card: card, id: c.id, it: c.it });
        if (open.length < 2) return;
        moves++;
        var a = open[0], b = open[1];
        if (a.id === b.id) {
          a.card.classList.add("matched");
          b.card.classList.add("matched");
          open = [];
          matched++;
          status.textContent = matched + " of " + total + " pairs";
          fill.style.width = (matched / total) * 100 + "%";
          if (matched === total) {
            status.className = "status ok";
            status.textContent = "All pairs found in " + moves + " tries.";
            play("memory", "ph3.mp3");
            stepRow(sheet, "memory", total, total, { moves: moves });
            setTimeout(function () { renderGate(panel, sheet); }, 1400);
          }
        } else {
          locked = true;
          setTimeout(function () {
            a.card.classList.remove("open");
            b.card.classList.remove("open");
            open = [];
            locked = false;
          }, 750);
        }
      });
      grid.appendChild(card);
    });

    panel.appendChild(status);
    panel.appendChild(prog);
    panel.appendChild(grid);
  }

  /* ---------- sort sheets (01, 02, 05) ---------- */
  function renderSort(panel, sheet, roundIndex, stageNum) {
    var round = sheet.rounds[roundIndex];
    var total = round.items.length;
    head(panel, "Step " + (roundIndex + 1) + " — " + (roundIndex === 0 ? "Sort" : "Sort again"), round.ask);
    panel.appendChild(stageBar(sheet, roundIndex + 1));
    play(round.voice, roundIndex === 0 ? "ph1.mp3" : "ph4.mp3");

    var queue = shuffle(round.items, mulberry32(roundIndex * 31 + 7));
    var done = 0, wrong = 0, locked = false;

    var prog = el("div", "progress");
    var fill = el("div", "progress-fill");
    prog.appendChild(fill);
    var status = el("div", "status", "0 of " + total);
    panel.appendChild(prog);
    panel.appendChild(status);

    var card = el("div", "sortcard");
    var word = el("div", "sortword", "");
    card.appendChild(word);
    panel.appendChild(card);

    var opts = el("div", "sortopts");
    var buttons = round.options.map(function (o, j) {
      var b = el("button", "btn sortbtn", o.label);
      b.type = "button";
      b.addEventListener("click", function () {
        if (locked) return;
        play(round.voice, round.audio + "-opt" + j + ".mp3");
        answer(o.key, b);
      });
      opts.appendChild(b);
      return { b: b, key: o.key };
    });
    panel.appendChild(opts);

    function show() {
      var it = queue[0];
      word.textContent = it.q;
      card.classList.remove("bad");
      status.textContent = done + " of " + total + "  ·  " + round.ask;
      play(round.voice, it.id + ".mp3");
    }

    function answer(key, btn) {
      var it = queue[0];
      if (key === it.a) {
        done++;
        fill.style.width = (done / total) * 100 + "%";
        queue.shift();
        btn.classList.add("ok");
        setTimeout(function () { btn.classList.remove("ok"); }, 320);
        if (!queue.length) return finish();
        show();
      } else {
        wrong++;
        locked = true;
        card.classList.add("bad");
        btn.classList.add("bad");
        play(round.voice, "ph2.mp3");
        setTimeout(function () {
          btn.classList.remove("bad");
          locked = false;
          queue.push(queue.shift());
          show();
        }, 900);
      }
    }

    function finish() {
      status.className = "status ok";
      status.textContent = "Round done." + (wrong ? " " + wrong + " wrong tries." : " No mistakes.");
      play(round.voice, "ph3.mp3");
      stepRow(sheet, "sort" + (roundIndex + 1), total, total, { wrong: wrong });
      setTimeout(function () {
        if (roundIndex + 1 < sheet.rounds.length) renderSort(panel, sheet, roundIndex + 1, roundIndex + 2);
        else renderGate(panel, sheet);
      }, 1400);
    }

    show();
  }

  /* ---------- quiz ---------- */
  function norm(s) {
    return String(s || "")
      .replace(/[\u2018\u2019]/g, "'")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[.!?]+$/, "")
      .replace(/\s*'\s*/g, "'");
  }
  var CONTRACTIONS = [
    ["do not", "don't"], ["does not", "doesn't"], ["did not", "didn't"],
    ["is not", "isn't"], ["are not", "aren't"], ["cannot", "can't"],
    ["will not", "won't"], ["has not", "hasn't"], ["have not", "haven't"],
    ["let us", "let's"], ["i am", "i'm"], ["it is", "it's"]
  ];
  function variants(s) {
    var u = norm(s), out = [u];
    CONTRACTIONS.forEach(function (p) {
      if (u.indexOf(p[0]) >= 0) out.push(u.split(p[0]).join(p[1]));
      if (u.indexOf(p[1]) >= 0) out.push(u.split(p[1]).join(p[0]));
    });
    return out;
  }
  function matches(input, accept) {
    var u = norm(input);
    var got = variants(u);
    return (accept || []).some(function (a) {
      var want = variants(a);
      return got.some(function (g) { return want.indexOf(g) >= 0; });
    });
  }

  function pickThree(sheet) {
    var bag = sheet.quiz.slice();
    var picks = [];
    while (picks.length < 3 && bag.length) {
      picks.push(bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
    }
    return picks;
  }

  function renderGate(panel, sheet) {
    head(panel, "Step 3 — Three questions", sheet.kind === "sort"
      ? "Choose the right label. Three correct answers in a row let you start the paper."
      : "Read the Korean. Type the English. Three correct answers in a row let you start the paper.");
    panel.appendChild(stageBar(sheet, 3));
    play("quiz", "ph1.mp3");

    var qs = pickThree(sheet);
    var streak = 0, attempts = 0;
    var bar = el("div", "status", "");
    var host = el("div", "gate-host");
    panel.appendChild(host);
    panel.appendChild(bar);

    function draw() {
      clear(host);
      var q = qs[streak];
      var box = el("div", "q");

      if (sheet.kind === "sort") {
        box.appendChild(el("div", "qtext", "‘" + q.q + "’"));
        var row = el("div", "answer-row");
        q.options.forEach(function (o) {
          var b = el("button", "btn", o.label);
          b.type = "button";
          b.addEventListener("click", function () {
            if (b.disabled) return;
            q.options.forEach(function (_, j) { row.children[j].disabled = true; });
            if (o.key === q.a) {
              streak++;
              play("quiz", "ph2.mp3");
              bar.className = "status ok";
              bar.textContent = streak + " of 3 correct.";
              if (streak === 3) { finishPass(attempts); return; }
              setTimeout(draw, 500);
            } else {
              attempts++;
              play("quiz", "ph3.mp3");
              bar.className = "status bad";
              bar.textContent = "The three start again.";
              streak = 0;
              setTimeout(draw, 1200);
            }
          });
          row.appendChild(b);
        });
        box.appendChild(row);
        host.appendChild(box);
        play("quiz", q.id + ".mp3");
        return;
      }

      box.appendChild(el("div", "qtext", "‘" + q.ko + "’"));
      var row2 = el("div", "answer-row");
      var inp = document.createElement("input");
      inp.type = "text";
      inp.autocomplete = "off";
      inp.spellcheck = false;
      inp.placeholder = "Type the English";
      inp.setAttribute("aria-label", "English for " + q.ko);
      var go = el("button", "btn primary", "Check");
      go.type = "button";
      row2.appendChild(inp);
      row2.appendChild(go);
      box.appendChild(row2);
      host.appendChild(box);
      inp.focus();
      play("quiz", q.id + "-k.mp3");

      function check() {
        if (go.disabled) return;
        attempts++;
        if (matches(inp.value, q.accept)) {
          go.disabled = true;
          inp.disabled = true;
          streak++;
          play("quiz", "ph2.mp3");
          bar.className = "status ok";
          bar.textContent = streak + " of 3 correct.";
          if (streak === 3) { finishPass(attempts); return; }
          setTimeout(draw, 450);
        } else {
          go.disabled = true;
          inp.disabled = true;
          play("quiz", "ph3.mp3");
          bar.className = "status bad";
          bar.textContent = "‘" + q.ko + "’ is “" + q.en + "”. The three start again.";
          streak = 0;
          setTimeout(draw, 1600);
        }
      }
      go.addEventListener("click", check);
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); check(); }
      });
    }

    function finishPass(tries) {
      head(panel, "Word practice complete");
      panel.appendChild(stageBar(sheet, 4));
      panel.appendChild(el("div", "unlock",
        "You may start Worksheet " + pad2(sheet.n) + " on paper. Print it and work by hand."));
      play("quiz", "ph4.mp3");
      var when = new Date().toISOString().slice(0, 10);
      setSheetState(sheet.n, { gate: when, attempts: tries });
      gateRow(sheet, true, tries);
      var btn = el("a", "btn primary", "Print the sheet");
      if (sheet.pdf) {
        btn.href = sheet.pdf;
        btn.target = "_blank";
        btn.rel = "noopener";
      } else {
        btn.href = "#";
        btn.addEventListener("click", function (e) { e.preventDefault(); printSheet(sheet); });
      }
      btn.style.marginTop = "12px";
      panel.appendChild(btn);
    }

    draw();
  }

  /* ---------- router ---------- */
  function route() {
    if (!DATA) return;
    var m = location.hash.match(/#\/ws\/(\d+)/);
    if (m) renderSheet(parseInt(m[1], 10));
    else renderList();
  }
  window.addEventListener("hashchange", route);

  (window.MRJ_WS_DATA ? Promise.resolve(window.MRJ_WS_DATA) : fetch("data/worksheets.json?v=" + V, { cache: "no-cache" }).then(function (r) { return r.json(); }))
    .then(function (d) { DATA = d; markWho(); route(); })
    .catch(function (e) {
      app.textContent = "Could not load the worksheet list.";
      console.error(e);
    });
})();
