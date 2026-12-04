/* Day 3 listen player.
   Built into the page. Uses the voices already on the device (offline, no download,
   no server, no key). Tap any word to hear it again, tap a sentence to hear it all. */
(function () {
  "use strict";

  var SS = window.speechSynthesis;
  var PREF = "mrj-essay-listen";
  var pref = {};
  try { pref = JSON.parse(localStorage.getItem(PREF) || "{}"); } catch (e) { pref = {}; }

  var GOOD = [
    /samantha/i, /ava/i, /allison/i, /karen/i, /moira/i, /tessa/i, /serena/i,
    /daniel/i, /alex/i, /aria/i, /jenny/i, /zira/i, /google us english/i,
    /google uk english female/i, /microsoft.*natural/i
  ];

  function savePref() {
    try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) {}
  }

  function englishVoices() {
    if (!SS) return [];
    var all = SS.getVoices() || [];
    var en = all.filter(function (v) { return /^en(-|_|$)/i.test(v.lang); });
    if (!en.length) en = all.filter(function (v) { return /en/i.test(v.lang); });
    function score(v) {
      var s = 0;
      if (v.localService) s += 4;
      for (var i = 0; i < GOOD.length; i++) if (GOOD[i].test(v.name)) { s += 6; break; }
      if (/network/i.test(v.name)) s -= 3;
      if (/en-US/i.test(v.lang)) s += 1;
      return s;
    }
    return en.sort(function (a, b) { return score(b) - score(a); });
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

  window.EssayListen = {
    mount: function (host, text, s) {
      if (!host) return function () {};
      var sentences = splitSentences(text);
      if (!SS) {
        host.innerHTML = '<p class="note">' + esc(s.listenOff) + "</p>";
        return function () {};
      }

      var voices = englishVoices();
      var body =
        '<div class="listen">' +
        '<h3 class="listenHead">\u{1F50A} ' + esc(s.listenTitle) + "</h3>" +
        '<div class="player">' +
        '<button class="lbtn play" id="lp-play" aria-label="' + esc(s.play) + '">\u25B6</button>' +
        '<button class="lbtn" id="lp-again" aria-label="' + esc(s.restart) + '">\u21BA</button>' +
        '<span class="bars" id="lp-bars" hidden><i></i><i></i><i></i><i></i></span>' +
        '<label class="lbl2">' + esc(s.speed) +
        '<select id="lp-rate">' +
        [0.6, 0.75, 0.9, 1].map(function (r) {
          var on = Math.abs((pref.rate || 0.9) - r) < 0.01 ? " selected" : "";
          return "<option value=\"" + r + "\"" + on + ">" + r.toFixed(2) + "x</option>";
        }).join("") + "</select></label>" +
        '<label class="lbl2">' + esc(s.voice) +
        '<select id="lp-voice">' +
        voices.map(function (v, i) {
          var on = (pref.voice === v.name) || (!pref.voice && i === 0) ? " selected" : "";
          return "<option" + on + ">" + esc(v.name) + "</option>";
        }).join("") + "</select></label>" +
        "</div>" +
        '<p class="note small">' + esc(s.listenNote) + "</p>" +
        '<div class="essay listenText" id="lp-text">' + window.EssayListen.body(sentences) + "</div>" +
        "</div>";

      host.innerHTML = body;

      var playBtn = host.querySelector("#lp-play");
      var againBtn = host.querySelector("#lp-again");
      var rateSel = host.querySelector("#lp-rate");
      var voiceSel = host.querySelector("#lp-voice");
      var bars = host.querySelector("#lp-bars");
      var textBox = host.querySelector("#lp-text");
      var spans = Array.prototype.slice.call(textBox.querySelectorAll(".w"));
      var sents = Array.prototype.slice.call(textBox.querySelectorAll(".s"));
      var queue = 0;
      var playing = false;
      var paused = false;
      var timer = null;
      var pos = 0;
      var started = 0;

      function voice() {
        var want = pref.voice;
        var list = englishVoices();
        for (var i = 0; i < list.length; i++) if (list[i].name === want) return list[i];
        return list[0] || null;
      }

      function rate() { return Number(pref.rate || 0.9); }

      function clearMarks() {
        spans.forEach(function (el) { el.classList.remove("on"); });
        sents.forEach(function (el) { el.classList.remove("on"); });
      }

      function markWord(el) {
        if (!el) return;
        spans.forEach(function (x) { x.classList.remove("on"); });
        sents.forEach(function (x) { x.classList.remove("on"); });
        el.classList.add("on");
        var box = el.closest(".s");
        if (box) box.classList.add("on");
      }

      function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

      function setBars(on) { bars.hidden = !on; playBtn.textContent = on ? "\u23F8" : "\u25B6"; }

      function finish() {
        playing = false; paused = false; stopTimer(); setBars(false); clearMarks();
      }

      function speakSentence(index, onEnd) {
        var box = sents[index];
        if (!box) return finish();
        var words = Array.prototype.slice.call(box.querySelectorAll(".w"));
        var sentence = box.getAttribute("data-text");
        var u = new SpeechSynthesisUtterance(sentence);
        var v = voice();
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = "en-US"; }
        u.rate = rate();
        u.pitch = 1;
        pos = 0;
        var boundary = false;
        u.onstart = function () {
          started = Date.now();
          stopTimer();
          timer = setInterval(function () {
            if (boundary) return;
            var chars = Math.floor((Date.now() - started) / 1000 * 13 * rate());
            var pick = words[0];
            for (var i = 0; i < words.length; i++) {
              if (Number(words[i].getAttribute("data-at")) <= chars) pick = words[i];
            }
            markWord(pick);
          }, 140);
        };
        u.onboundary = function (e) {
          boundary = true;
          stopTimer();
          var at = e.charIndex || 0;
          var pick = words[0];
          for (var i = 0; i < words.length; i++) {
            if (Number(words[i].getAttribute("data-at")) <= at) pick = words[i];
          }
          markWord(pick);
        };
        u.onend = function () { stopTimer(); if (onEnd) onEnd(); };
        u.onerror = function () { stopTimer(); if (onEnd) onEnd(); };
        SS.speak(u);
      }

      function playFrom(index) {
        SS.cancel();
        clearMarks();
        playing = true; paused = false; setBars(true);
        queue = index;
        step();
      }

      function step() {
        if (!playing || paused) return;
        if (queue >= sents.length) return finish();
        var box = sents[queue];
        queue += 1;
        if (box.scrollIntoView) { try { box.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {} }
        speakSentence(queue - 1, function () { if (playing && !paused) step(); });
      }

      function sayOnce(wordEl) {
        SS.cancel();
        playing = false; paused = false; stopTimer(); setBars(false);
        markWord(wordEl);
        var u = new SpeechSynthesisUtterance(wordEl.textContent);
        var v = voice();
        if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = "en-US"; }
        u.rate = Math.max(0.7, rate() - 0.1);
        u.onend = function () { setTimeout(clearMarks, 250); };
        SS.speak(u);
      }

      playBtn.onclick = function () {
        if (!playing) { playFrom(0); return; }
        if (paused) {
          paused = false; SS.resume(); setBars(true);
          playBtn.textContent = "\u23F8";
          return;
        }
        paused = true; SS.pause(); stopTimer();
        playBtn.textContent = "\u25B6";
      };

      againBtn.onclick = function () { playFrom(0); };

      rateSel.onchange = function () {
        pref.rate = Number(rateSel.value); savePref();
        if (playing) { var next = Math.max(queue - 1, 0); playFrom(next); }
      };

      voiceSel.onchange = function () {
        pref.voice = voiceSel.value; savePref();
      };

      textBox.onclick = function (ev) {
        var el = ev.target;
        while (el && el !== textBox && !el.classList.contains("w") && !el.classList.contains("s")) {
          el = el.parentNode;
        }
        if (!el || el === textBox) return;
        if (el.classList.contains("w")) { sayOnce(el); return; }
        var box = el;
        var idx = sents.indexOf(box);
        if (idx < 0) return;
        SS.cancel();
        playing = false; paused = false; stopTimer(); setBars(false);
        speakSentence(idx, function () { setTimeout(clearMarks, 250); });
      };

      if (SS.addEventListener) {
        SS.addEventListener("voiceschanged", function () {
          var list = englishVoices();
          var keep = pref.voice || (list[0] && list[0].name);
          voiceSel.innerHTML = list.map(function (v) {
            return "<option" + (v.name === keep ? " selected" : "") + ">" + esc(v.name) + "</option>";
          }).join("");
        });
      }

      var stop = function () {
        playing = false; paused = false; stopTimer();
        if (SS) SS.cancel();
      };
      window.__essayListenStop = stop;
      return stop;
    },

    body: function (sentences) {
      return sentences.map(function (sentence) {
        var words = wordsOf(sentence);
        var at = 0;
        var inner = "";
        words.forEach(function (w, i) {
          if (w.at > at) inner += esc(sentence.slice(at, w.at));
          inner += '<span class="w" data-at="' + w.at + '">' + esc(w.text) + "</span>";
          at = w.at + w.text.length;
        });
        if (at < sentence.length) inner += esc(sentence.slice(at));
        return '<span class="s" data-text="' + esc(sentence) + '">' + inner + "</span> ";
      }).join("");
    }
  };
})();
