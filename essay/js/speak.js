/* Day 3: listen to one sentence of your own essay, say it, and get a score on
   every word. This uses MRJ's own grader — the HuBERT phoneme model from the
   Pronounce app, the same one Conversation Day 4 uses — loaded once per browser
   (about 118 MB) and cached. The voice is Kokoro (Bella / Puck) from voice.js.
   Nothing here uses the voices built into the device. */
(function () {
  "use strict";

  var SHARED = "https://mrjkorea.github.io/pronounce/src/shared.js";
  var PASS = 70;
  var MAX_TRIES = 5;
  var SILENCE_MS = 1300;
  var SILENCE_GRACE_MS = 900;
  var SILENCE_CHECK_MS = 120;
  var SILENCE_RMS = 0.018;
  var MAX_RECORD_MS = 60000;
  var MIC = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
  var VOICE_PREF = "mrj-essay-listen";

  var grader = null;      // the imported shared.js module
  var graderState = "idle"; // idle | loading | ready | failed
  var graderBoot = null;
  var frac = 0;
  var box = null;         // mounted root
  var dead = false;
  var sents = [];
  var state = [];         // per sentence {tries, best, last}
  var labels = {};
  var hooks = {};
  var runId = Date.now();
  var stopFn = null;      // active recorder stopper
  var recTok = 0;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function splitSentences(text) {
    var flat = String(text || "").replace(/\s+/g, " ").trim();
    return (flat.match(/[^.!?]+[.!?]+(?:["'\u201d)]*)|[^.!?]+$/g) || [flat])
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 1; });
  }

  function voicePref() {
    var out = { voice: "bella", rate: 1 };
    try {
      var p = JSON.parse(localStorage.getItem(VOICE_PREF) || "{}");
      if (p && p.voice === "puck") out.voice = "puck";
      if (p && p.rate) out.rate = Math.max(0.6, Math.min(1.2, Number(p.rate) || 1));
    } catch (e) {}
    return out;
  }

  function L(name) { return labels[name] || name; }

  /* ---------- download bar ---------- */

  function dlHtml() {
    return '<div class="dl" id="dl" hidden>' +
      '<p class="dlText" id="dlText"></p>' +
      '<div class="dlTrack"><i id="dlFill"></i></div>' +
      '<p class="dlRetry" hidden><button type="button" class="ghost" id="dlAgain"></button></p></div>';
  }

  function paintDl() {
    if (!box) return;
    var bar = box.querySelector("#dl");
    var text = box.querySelector("#dlText");
    var fill = box.querySelector("#dlFill");
    if (!bar || !text || !fill) return;
    bar.hidden = false;
    if (graderState === "ready") {
      bar.className = "dl ok";
      text.textContent = L("dlReady");
      fill.style.width = "100%";
    } else if (graderState === "failed") {
      bar.className = "dl bad";
      text.textContent = L("dlFail");
      fill.style.width = "0%";
      bar.querySelector(".dlTrack").hidden = true;
      var retry = bar.querySelector(".dlRetry");
      if (retry) {
        retry.hidden = false;
        var again = retry.querySelector("#dlAgain");
        if (again) {
          again.textContent = L("again");
          again.onclick = function () {
            if (grader && grader.resetSharedBoot) { try { grader.resetSharedBoot(); } catch (e) {} }
            graderBoot = null;
            startGrader();
          };
        }
      }
      return;
    } else {
      bar.className = "dl";
      bar.querySelector(".dlTrack").hidden = false;
      var rt = bar.querySelector(".dlRetry");
      if (rt) rt.hidden = true;
      var p = Math.max(1, Math.min(99, Math.round(frac * 100)));
      text.textContent = L("dlWait").replace("{n}", String(p));
      fill.style.width = p + "%";
    }
  }

  /* ---------- grader ---------- */

  function startGrader() {
    if (graderBoot) return graderBoot;
    graderState = "loading";
    frac = 0;
    paintDl();
    graderBoot = import(SHARED).then(function (mod) {
      grader = mod;
      return mod.bootSharedForUi({
        uiTimeoutMs: 8000,
        downloadStallMs: 20000,
        onProgress: function (f) {
          if (typeof f === "number" && f > frac) {
            frac = Math.max(0, Math.min(1, f));
            paintDl();
          }
        }
      });
    }).then(function (api) {
      return api.ensureModel().then(function () {
        graderState = "ready";
        paintDl();
        return true;
      }, function () { throw new Error("model"); });
    }).catch(function () {
      graderState = "failed";
      graderBoot = null;
      paintDl();
      return false;
    });
    return graderBoot;
  }

  /* ---------- microphone ---------- */

  function encodeWav(chunks, sampleRate) {
    var len = 0;
    var i;
    for (i = 0; i < chunks.length; i++) len += chunks[i].length;
    var samples = new Float32Array(len);
    var o = 0;
    for (i = 0; i < chunks.length; i++) { samples.set(chunks[i], o); o += chunks[i].length; }
    var buf = new ArrayBuffer(44 + samples.length * 2);
    var v = new DataView(buf);
    function w(off, s) { for (var k = 0; k < s.length; k++) v.setUint8(off + k, s.charCodeAt(k)); }
    w(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data");
    v.setUint32(40, samples.length * 2, true);
    var p = 44;
    for (i = 0; i < samples.length; i++) {
      var x = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(p, x < 0 ? x * 0x8000 : x * 0x7fff, true);
      p += 2;
    }
    return new Blob([buf], { type: "audio/wav" });
  }

  /* Record until the student has been quiet for ~1.3 s. Resolves a WAV blob. */
  function record() {
    return navigator.mediaDevices.getUserMedia({ audio: MIC, video: false }).then(function (stream) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      var ctx = new Ctx();
      var src = ctx.createMediaStreamSource(stream);
      var proc = ctx.createScriptProcessor(4096, 1, 1);
      var gain = ctx.createGain();
      var analyser = ctx.createAnalyser();
      var sink = ctx.createGain();
      gain.gain.value = 0;
      sink.gain.value = 0;
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.25;
      var chunks = [];
      proc.onaudioprocess = function (e) {
        if (proc._on) chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
      };
      proc._on = true;
      src.connect(proc);
      proc.connect(gain);
      gain.connect(ctx.destination);
      src.connect(analyser);
      analyser.connect(sink);
      sink.connect(ctx.destination);
      if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }

      return new Promise(function (resolve, reject) {
        var done = false;
        var timer = null;
        var quietMs = 0;
        var totalMs = 0;
        var spoke = false;
        var buf = new Uint8Array(analyser.fftSize);

        function cleanup() {
          if (timer) { clearTimeout(timer); timer = null; }
          try { proc._on = false; } catch (e) {}
          try { proc.disconnect(); } catch (e) {}
          try { gain.disconnect(); } catch (e) {}
          try { src.disconnect(); } catch (e) {}
          try { analyser.disconnect(); } catch (e) {}
          try { sink.disconnect(); } catch (e) {}
          try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        }

        function finish() {
          if (done) return;
          done = true;
          stopFn = null;
          cleanup();
          var rate = ctx.sampleRate || 48000;
          var blob = encodeWav(chunks, rate);
          try { ctx.close(); } catch (e) {}
          resolve(blob);
        }

        stopFn = finish;

        function tick() {
          if (done) return;
          analyser.getByteTimeDomainData(buf);
          var sum = 0;
          for (var i = 0; i < buf.length; i++) {
            var v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          var rms = Math.sqrt(sum / buf.length);
          totalMs += SILENCE_CHECK_MS;
          if (rms >= SILENCE_RMS) { spoke = true; quietMs = 0; }
          else if (totalMs >= SILENCE_GRACE_MS && spoke) quietMs += SILENCE_CHECK_MS;
          if (quietMs >= SILENCE_MS || totalMs >= MAX_RECORD_MS || (!spoke && totalMs >= 8000)) {
            finish();
            return;
          }
          timer = setTimeout(tick, SILENCE_CHECK_MS);
        }
        timer = setTimeout(tick, SILENCE_CHECK_MS);
      });
    });
  }

  function tryStop() {
    if (stopFn) { var s = stopFn; stopFn = null; s(); }
  }

  /* ---------- one sentence ---------- */

  function chipsHtml(words) {
    if (!words || !words.length) return "";
    return words.map(function (w) {
      var band = w.band === "green" || w.band === "yellow" ? w.band : "red";
      return '<span class="chip ' + band + '">' + esc(w.word) +
        (w.scorePct != null ? ' <b>' + Math.round(Number(w.scorePct) || 0) + '</b>' : "") + '</span>';
    }).join("");
  }

  function paint(i) {
    if (!box) return;
    var li = box.querySelector('.sent[data-i="' + i + '"]');
    if (!li) return;
    var st = state[i];
    var chips = li.querySelector(".chips");
    var note = li.querySelector(".sentNote");
    var score = li.querySelector(".sentScore");
    var triesNow = li.querySelector(".sentTries");
    var sayBtn = li.querySelector(".say");
    if (st.words) chips.innerHTML = chipsHtml(st.words);
    if (triesNow) {
      if (st.tries > 0 && !(st.best != null && st.best >= PASS)) {
        triesNow.hidden = false;
        triesNow.textContent = L("tries").replace("{a}", String(st.tries)).replace("{b}", String(MAX_TRIES));
      } else {
        triesNow.hidden = true;
      }
    }
    if (st.last != null) {
      score.hidden = false;
      var passed = st.best != null && st.best >= PASS;
      score.className = "sentScore " + (passed ? "pass" : "fail");
      score.innerHTML = '<b>' + Math.round(passed ? st.best : st.last) + '%</b>' +
        (passed ? ' <span class="ok">\u2713 ' + esc(L("lineOk")) + '</span>' : "");
      li.classList.toggle("done", passed);
      li.classList.toggle("spent", !!st.spent);
      if (sayBtn) sayBtn.disabled = !!st.spent;
    }
    if (st.note) { note.textContent = st.note; note.hidden = false; }
    else note.hidden = true;
    summary();
  }

  function forEachSent(fn) {
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll(".sent"), function (li) {
      fn(li, Number(li.getAttribute("data-i")));
    });
  }

  function summary() {
    var total = sents.length;
    var passed = 0;
    var sum = 0;
    var tried = 0;
    var settled = 0;
    state.forEach(function (st) {
      if (st.best == null) return;
      tried += 1;
      sum += st.best;
      if (st.best >= PASS) { passed += 1; settled += 1; }
      else if (st.spent) { settled += 1; }
    });
    var pct = tried ? Math.round(sum / tried) : 0;
    var done = total > 0 && settled === total;
    if (hooks.onUpdate) {
      try {
        hooks.onUpdate({ runId: runId, total: total, tried: tried, passed: passed, pct: pct, done: done });
      } catch (e) {}
    }
  }

  function setNote(i, text, cls) {
    state[i].note = text || "";
    var li = box.querySelector('.sent[data-i="' + i + '"]');
    var note = li && li.querySelector(".sentNote");
    if (!note) return;
    note.textContent = text || "";
    note.hidden = !text;
    note.className = "sentNote" + (cls ? " " + cls : "");
  }

  function setBusy(i, busy) {
    var li = box.querySelector('.sent[data-i="' + i + '"]');
    if (!li) return;
    var say = li.querySelector(".say");
    var hear = li.querySelector(".hear");
    li.classList.toggle("busy", !!busy);
    if (say) say.disabled = !!busy;
    if (hear) hear.disabled = !!busy;
  }

  async function onSay(i, btn) {
    if (!sents[i] || dead) return;
    var li = box.querySelector('.sent[data-i="' + i + '"]');
    if (!li || li.classList.contains("busy")) return;
    if (window.EssayVoice) window.EssayVoice.stop();
    setBusy(i, true);
    btn.textContent = L("recording");
    setNote(i, L("recording"), "live");

    var tok = ++recTok;
    var blob;
    try {
      blob = await record();
    } catch (err) {
      setBusy(i, false);
      btn.textContent = L("sayBtn");
      setNote(i, L("micNo"), "bad");
      return;
    }
    if (dead || tok !== recTok) return;
    btn.textContent = L("checking");
    setNote(i, L("checking"), "live");

    try {
      if (!grader || graderState !== "ready") await startGrader();
      if (!grader || graderState !== "ready") throw new Error("no grader");
      var pack = await grader.grade(blob, sents[i], "default");
      if (dead || tok !== recTok) return;
      var res = pack && pack.result ? pack.result : (pack || {});
      var pct = Math.round(Number(res.scorePct) || 0);
      var st = state[i];
      st.tries += 1;
      st.last = pct;
      st.best = st.best == null ? pct : Math.max(st.best, pct);
      st.words = res.words || [];
      if (res.doorFail) {
        st.last = 0;
        st.note = L("again");
      } else if (pct >= PASS) {
        st.note = "";
      } else {
        st.note = L("again");
      }
      if (st.tries >= MAX_TRIES && !(st.best != null && st.best >= PASS)) {
        st.spent = true;
        st.note = L("moveOn");
      }
      setBusy(i, false);
      btn.textContent = L("sayBtn");
      paint(i);
      if (i + 1 < sents.length && (st.spent || (!res.doorFail && pct >= PASS))) {
        var next = box.querySelector('.sent[data-i="' + (i + 1) + '"]');
        if (next) { try { next.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {} }
      }
    } catch (err) {
      if (dead || tok !== recTok) return;
      setBusy(i, false);
      btn.textContent = L("sayBtn");
      setNote(i, graderState === "failed" ? L("dlFail") : L("again"), "bad");
    }
  }

  function mount(el, text, opts) {
    opts = opts || {};
    labels = opts.labels || {};
    hooks = opts;
    box = el;
    dead = false;
    sents = splitSentences(text);
    state = sents.map(function () { return { tries: 0, best: null, last: null, words: null, note: "", spent: false }; });
    runId = Date.now();
    if (!sents.length) { box.innerHTML = ""; return null; }

    box.innerHTML = '<div class="readCheck">' +
      '<h3>' + esc(L("readTitle")) + '</h3>' +
      '<p class="readHow">' + esc(L("readHow").replace("{n}", String(PASS))) + '</p>' +
      dlHtml() +
      '<ol class="sentList">' + sents.map(function (s, i) {
        return '<li class="sent" data-i="' + i + '">' +
          '<p class="sentText">' + esc(s) + '</p>' +
          '<div class="sentBtns">' +
            '<button type="button" class="ghost hear">\u25B6 ' + esc(L("hear")) + '</button>' +
            '<button type="button" class="teal say">' + esc(L("sayBtn")) + '</button>' +
          '</div>' +
          '<p class="sentNote" hidden></p>' +
          '<p class="sentTries" hidden></p>' +
          '<p class="sentScore" hidden></p>' +
          '<div class="chips"></div></li>';
      }).join("") + '</ol></div>';

    Array.prototype.forEach.call(box.querySelectorAll(".sent"), function (li) {
      var i = Number(li.getAttribute("data-i"));
      var hear = li.querySelector(".hear");
      var say = li.querySelector(".say");
      hear.onclick = function () {
        if (dead || !window.EssayVoice) return;
        var p = voicePref();
        window.EssayVoice.say(sents[i], { voice: p.voice, rate: p.rate });
      };
      say.onclick = function () { onSay(i, say); };
    });

    paintDl();
    startGrader();
    summary();

    stopFn = null;
    var stop = function () {
      dead = true;
      recTok += 1;
      tryStop();
      if (window.EssayVoice) window.EssayVoice.stop();
      box = null;
    };
    window.__essaySpeakStop = stop;
    return stop;
  }

  window.EssaySpeak = { mount: mount, PASS: PASS };
})();
