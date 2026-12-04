/* Day 3 listen player, using MRJ's own voice: Kokoro — Bella and Puck,
   the same engine as Pronounce. Loaded once into this browser, then offline. */
(function () {
  "use strict";

  var PREF = "mrj-essay-listen";
  var pref = {};
  try { pref = JSON.parse(localStorage.getItem(PREF) || "{}"); } catch (e) { pref = {}; }
  if (pref.voice !== "puck") pref.voice = "bella";

  function savePref() {
    try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) {}
  }

  function splitSentences(text) {
    var flat = String(text || "").replace(/\s+/g, " ").trim();
    return flat.match(/[^.!?]+[.!?]+(?:["'\u201d)]*)|[^.!?]+$/g) || [flat];
  }

  function wordsOf(sentence) {
    var out = [];
    var re = /\S+/g;
    var m;
    while ((m = re.exec(sentence))) out.push({ text: m[0], at: m.index });
    return out;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function bodyHtml(sentences) {
    return sentences.map(function (sentence) {
      var words = wordsOf(sentence);
      var at = 0;
      var inner = "";
      words.forEach(function (w) {
        if (w.at > at) inner += esc(sentence.slice(at, w.at));
        inner += '<span class="w" data-at="' + w.at + '">' + esc(w.text) + "</span>";
        at = w.at + w.text.length;
      });
      if (at < sentence.length) inner += esc(sentence.slice(at));
      return '<span class="s" data-text="' + esc(sentence) + '">' + inner + "</span> ";
    }).join("");
  }

  window.EssayListen = {
    mount: function (host, text, s) {
      if (!host) return function () {};

      var V = window.EssayVoice;
      var sentences = splitSentences(text);
      if (!V) {
        host.innerHTML = '<p class="note">' + esc(s.listenOff) + "</p>";
        return function () {};
      }

      host.innerHTML =
        '<div class="listen">' +
        '<h3 class="listenHead">' + esc(s.listenTitle) + "</h3>" +
        '<div class="player">' +
        '<button class="lbtn play" id="lp-play" aria-label="' + esc(s.play) + '">\u25B6</button>' +
        '<button class="lbtn" id="lp-again" aria-label="' + esc(s.restart) + '">\u21BA</button>' +
        '<span class="bars" id="lp-bars" hidden><i></i><i></i><i></i><i></i></span>' +
        '<span class="voicePick" role="group" aria-label="' + esc(s.voice) + '">' +
        '<button class="vbtn' + (pref.voice === "bella" ? " on" : "") + '" data-voice="bella">\u{1F469} Bella</button>' +
        '<button class="vbtn' + (pref.voice === "puck" ? " on" : "") + '" data-voice="puck">\u{1F468} Puck</button>' +
        "</span>" +
        '<label class="lbl2">' + esc(s.speed) +
        '<select id="lp-rate">' +
        [0.7, 0.85, 1].map(function (r) {
          var on = Math.abs((pref.rate || 1) - r) < 0.01 ? " selected" : "";
          return '<option value="' + r + '"' + on + ">" + r.toFixed(2) + "x</option>";
        }).join("") + "</select></label>" +
        "</div>" +
        '<p class="voiceState" id="lp-state"></p>' +
        '<p class="note small">' + esc(s.listenNote) + "</p>" +
        '<div class="essay listenText" id="lp-text">' + bodyHtml(sentences) + "</div>" +
        "</div>";

      var playBtn = host.querySelector("#lp-play");
      var againBtn = host.querySelector("#lp-again");
      var stateLine = host.querySelector("#lp-state");
      var bars = host.querySelector("#lp-bars");
      var textBox = host.querySelector("#lp-text");
      var rateSel = host.querySelector("#lp-rate");
      var voiceBtns = Array.prototype.slice.call(host.querySelectorAll(".vbtn"));
      var spans = Array.prototype.slice.call(textBox.querySelectorAll(".w"));
      var sents = Array.prototype.slice.call(textBox.querySelectorAll(".s"));
      var playing = false;
      var dead = false;
      var idx = 0;

      function rate() { return Number(pref.rate || 1); }

      function clearMarks() {
        spans.forEach(function (x) { x.classList.remove("on"); });
        sents.forEach(function (x) { x.classList.remove("on"); });
      }

      function markWord(w) {
        spans.forEach(function (x) { x.classList.remove("on"); });
        if (w) w.classList.add("on");
      }

      function paintState(st, extra) {
        if (dead) return;
        if (st === "loading") {
          var p = extra.progress || 0;
          stateLine.textContent = s.voiceLoading.replace("{n}", p);
          stateLine.className = "voiceState loading";
          stateLine.hidden = false;
        } else if (st === "ready") {
          stateLine.textContent = s.voiceReady;
          stateLine.className = "voiceState ready";
          stateLine.hidden = false;
          setTimeout(function () { if (!dead && stateLine.className.indexOf("ready") > -1) stateLine.hidden = true; }, 4000);
        } else if (st === "failed") {
          stateLine.textContent = s.voiceFailed;
          stateLine.className = "voiceState warnline";
          stateLine.hidden = false;
        }
      }

      V.onChange(paintState);
      if (V.state() === "ready") paintState("ready", {}); else V.load();

      function setPlaying(on) {
        playing = on;
        bars.hidden = !on;
        playBtn.textContent = on ? "\u25A0" : "\u25B6";
      }

      function finish() {
        if (dead) return;
        setPlaying(false);
        clearMarks();
      }

      function speakSentence(i, done) {
        if (dead) return;
        var box = sents[i];
        if (!box) { finish(); return; }
        clearMarks();
        box.classList.add("on");
        try { box.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
        V.say(box.getAttribute("data-text"), { voice: pref.voice, rate: rate() }).then(function () {
          if (dead) return;
          if (playing && idx === i) { idx = i + 1; speakSentence(idx); }
          else if (done) done();
        });
      }

      function playFrom(i) {
        if (dead) return;
        V.stop();
        clearMarks();
        idx = i;
        setPlaying(true);
        speakSentence(idx);
      }

      playBtn.onclick = function () {
        if (playing) { V.stop(); finish(); return; }
        playFrom(0);
      };

      againBtn.onclick = function () { playFrom(0); };

      rateSel.onchange = function () {
        pref.rate = Number(rateSel.value); savePref();
        if (playing) playFrom(idx);
      };

      voiceBtns.forEach(function (b) {
        b.onclick = function () {
          pref.voice = b.getAttribute("data-voice") || "bella";
          savePref();
          voiceBtns.forEach(function (x) { x.classList.toggle("on", x === b); });
          if (playing) playFrom(idx);
        };
      });

      textBox.onclick = function (ev) {
        var el = ev.target;
        while (el && el !== textBox && !el.classList.contains("w") && !el.classList.contains("s")) {
          el = el.parentNode;
        }
        if (!el || el === textBox) return;
        if (el.classList.contains("w")) {
          if (playing) { V.stop(); finish(); }
          clearMarks();
          markWord(el);
          V.say(el.textContent, { voice: pref.voice, rate: Math.min(1, rate()) }).then(function () {
            if (!dead) setTimeout(function () { if (!playing) clearMarks(); }, 200);
          });
          return;
        }
        var i = sents.indexOf(el);
        if (i < 0) return;
        V.stop();
        clearMarks();
        setPlaying(false);
        el.classList.add("on");
        V.say(el.getAttribute("data-text"), { voice: pref.voice, rate: rate() }).then(function () {
          if (!dead) setTimeout(function () { if (!playing) clearMarks(); }, 200);
        });
      };

      var stop = function () {
        dead = true;
        V.stop();
        setPlaying(false);
      };
      window.__essayListenStop = stop;
      return stop;
    }
  };
})();
