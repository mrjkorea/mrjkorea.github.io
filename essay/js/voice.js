/* MRJ own voice: Kokoro — Bella and Puck, the same voices as Pronounce.
   Downloaded once into this browser, then it works with no internet.
   Nothing here uses the voices built into the device. */
(function () {
  "use strict";

  var MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
  var LIB = "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";
  var VOICE_IDS = { bella: "af_bella", puck: "am_puck" };

  var tts = null;
  var state = "idle"; // idle | loading | ready | failed
  var loading = null;
  var el = null;
  var token = 0;
  var onState = null;
  var lastError = "";

  function setState(s, extra) {
    state = s;
    if (onState) { try { onState(s, extra || {}); } catch (e) {} }
  }

  function load() {
    if (state === "ready" && tts) return Promise.resolve(true);
    if (loading) return loading;
    setState("loading", { progress: 0 });
    loading = (async function () {
      try {
        var mod = await import(LIB);
        var made = await mod.KokoroTTS.from_pretrained(MODEL, {
          dtype: "q8",
          device: "wasm",
          progress_callback: function (p) {
            if (!p || typeof p.progress !== "number") return;
            setState("loading", { progress: Math.max(0, Math.min(99, Math.round(p.progress))) });
          }
        });
        tts = made;
        loading = null;
        setState("ready", { progress: 100 });
        return true;
      } catch (err) {
        loading = null;
        tts = null;
        lastError = String((err && err.message) || err);
        setState("failed", { error: lastError });
        return false;
      }
    })();
    return loading;
  }

  function floatToWav(samples, sampleRate) {
    var n = samples.length;
    var buf = new ArrayBuffer(44 + n * 2);
    var v = new DataView(buf);
    function w(o, s) { for (var i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); }
    w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data");
    v.setUint32(40, n * 2, true);
    var o = 44;
    for (var i = 0; i < n; i++) {
      var x = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
      o += 2;
    }
    return new Blob([buf], { type: "audio/wav" });
  }

  var audioCache = {}; // "voice|text" -> object URL

  async function makeUrl(text, voiceId) {
    var key = voiceId + "|" + text;
    if (audioCache[key]) return audioCache[key];
    var out = await tts.generate(text, { voice: voiceId });
    var audio = out && out.audio ? out.audio : out;
    var sr = (out && out.sampling_rate) || 24000;
    var data = audio && audio.data ? audio.data : audio;
    var url = URL.createObjectURL(floatToWav(data, sr));
    audioCache[key] = url;
    var keys = Object.keys(audioCache);
    if (keys.length > 80) { try { URL.revokeObjectURL(audioCache[keys[0]]); } catch (e) {} delete audioCache[keys[0]]; }
    return url;
  }

  /* Speak one piece of text. Resolves when it finishes or is stopped. */
  function say(text, opts) {
    opts = opts || {};
    var mine = ++token;
    var voiceId = VOICE_IDS[opts.voice] || VOICE_IDS.bella;
    var clean = String(text || "").trim();
    if (!clean) return Promise.resolve(false);
    return load().then(function (ok) {
      if (!ok || mine !== token) return false;
      return makeUrl(clean, voiceId).then(function (url) {
        if (mine !== token) return false;
        return new Promise(function (resolve) {
          var a = new Audio(url);
          a.playbackRate = Math.max(0.6, Math.min(1.2, Number(opts.rate) || 1));
          el = a;
          a.onended = function () { if (el === a) el = null; resolve(true); };
          a.onerror = function () { if (el === a) el = null; resolve(false); };
          a.play().catch(function () { resolve(false); });
        });
      });
    }).catch(function () { return false; });
  }

  function stop() {
    token += 1;
    if (el) { try { el.pause(); } catch (e) {} el = null; }
  }

  window.EssayVoice = {
    load: load,
    say: say,
    stop: stop,
    state: function () { return state; },
    error: function () { return lastError; },
    onChange: function (fn) { onState = fn; }
  };
})();
