/* Screen for one lesson or review. Layout and play match the approved Oslo try.
   stopKey resolves the key-sound promise so a fast next key cannot skip
   boy-happy or the next prompt. Stage clear waits for that queue.
   The stage name stays up for 1.6 seconds. Embed mode posts to the parent game. */
(function () {
  const LESSONS = "../../oo-lessons-try/";
  const OSLO = "../../oslo-try/";
  const GAME = "../../operation-override/";
  const BEAT_MS = { zap: 1700, transfer: 1800, inside: 1500, explode: 1600, pop: 1500, rebuild: 2100 };
  const BEAT_LABEL = {
    zap: "Zap",
    transfer: "Into the drone",
    inside: "Inside the drone",
    explode: "Boom",
    pop: "Out",
    rebuild: "Back together"
  };
  const REVIEW_CLIP = {
    zap: "review/zap-transfer.mp4",
    transfer: "review/zap-transfer.mp4",
    explode: "review/explode-pop.mp4",
    pop: "review/explode-pop.mp4",
    rebuild: "review/rebuild.mp4"
  };
  /* 3 Dec 2026: each beat has one voice line and runs on the voice and film clock.
     A beat ends when its voice has finished and its part of the clip has played.
     If the voice is longer, the clip holds on its frame. BEAT_MS is only the shortest beat. */
  const REVIEW_VOICE = {
    zap: "review.zap.01",
    transfer: "review.transfer.01",
    inside: "review.inside.01",
    explode: "review.explode.01",
    pop: "review.pop.01",
    rebuild: "review.rebuild.01"
  };
  /* Where a beat's part of a shared clip ends (seconds). null = the end of the clip. */
  const REVIEW_CLIP_END = { zap: 3.0, transfer: null, explode: 3.0, pop: null, rebuild: null };
  const REVIEW_BEAT_CAP_MS = 15000;
  let voiceMap = {};
  let lineLocale = {};
  const FINGER_OF = {
    q: ["left", "pinky"], a: ["left", "pinky"], z: ["left", "pinky"],
    w: ["left", "ring"], s: ["left", "ring"], x: ["left", "ring"],
    e: ["left", "middle"], d: ["left", "middle"], c: ["left", "middle"],
    r: ["left", "index"], t: ["left", "index"], f: ["left", "index"],
    g: ["left", "index"], v: ["left", "index"], b: ["left", "index"],
    y: ["right", "index"], h: ["right", "index"], n: ["right", "index"],
    u: ["right", "index"], j: ["right", "index"], m: ["right", "index"],
    i: ["right", "middle"], k: ["right", "middle"],
    o: ["right", "ring"], l: ["right", "ring"],
    p: ["right", "pinky"],
    ";": ["right", "pinky"], "'": ["right", "pinky"], "/": ["right", "pinky"],
    "[": ["right", "pinky"], "]": ["right", "pinky"], "\\": ["right", "pinky"],
    ".": ["right", "ring"], ",": ["right", "middle"], "?": ["right", "pinky"],
    enter: ["right", "pinky"], shift: ["left", "pinky"]
  };

  function fingerForKey(raw) {
    const text = String(raw || "");
    if (text === " " || text.toLowerCase() === "space") return { side: "right", finger: "thumb" };
    const key = text.toLowerCase();
    const known = FINGER_OF[key];
    if (known) return { side: known[0], finger: known[1] };
    const first = FINGER_OF[key.charAt(0)];
    if (first) return { side: first[0], finger: first[1] };
    return { side: "right", finger: "index" };
  }

  /* These names exist only under oslo-try. Every other Harper word, picture
     painted for the lessons, phonetic, and father line exists under
     oo-lessons-try or in this folder. One URL is requested, so a missing
     first guess never 404s. L20.json is not rewritten. */
  const OSLO_HARPER = {
    "cat.mp3": 1, "dog.mp3": 1, "dot.mp3": 1, "fish.mp3": 1, "foot.mp3": 1,
    "hat.mp3": 1, "hot.mp3": 1, "jot.mp3": 1, "leaf.mp3": 1, "net.mp3": 1,
    "nod.mp3": 1, "not.mp3": 1, "octopus.mp3": 1, "odd.mp3": 1, "off.mp3": 1,
    "on.mp3": 1, "otter.mp3": 1, "ox.mp3": 1, "pot.mp3": 1, "rock.mp3": 1,
    "rot.mp3": 1, "shot.mp3": 1, "sock.mp3": 1, "space.mp3": 1, "sun.mp3": 1,
    "the-letter-d.mp3": 1, "the-letter-j.mp3": 1
  };
  const OSLO_PICTURES = {
    "fish.webp": 1, "foot.webp": 1, "hat.webp": 1, "leaf.webp": 1, "net.webp": 1,
    "octopus.webp": 1, "ox.webp": 1, "pot.webp": 1, "rock.webp": 1, "sock.webp": 1,
    "sun.webp": 1
  };
  const OSLO_SOUNDS = {
    "01-f.mp3": 1, "03-t.mp3": 1, "06-h.mp3": 1, "08-s.mp3": 1,
    "12-n.mp3": 1, "13-r.mp3": 1, "18-sh.mp3": 1, "20-short-o.mp3": 1
  };
  const HIDDEN_UI = { "ui.final.timer": 1, "ui.final.timeout": 1 };

  function baseName(path) {
    const cut = String(path || "").split("/");
    return cut[cut.length - 1];
  }

  function assetCandidates(url) {
    if (!url) return [];
    let clean = String(url).replace(/^\//, "");
    if (clean.indexOf("http://") === 0 || clean.indexOf("https://") === 0) return [clean];
    const osloMark = clean.indexOf("oslo-try/");
    const gameMark = clean.indexOf("operation-override/");
    const lessonsMark = clean.indexOf("oo-lessons-try/");
    if (osloMark >= 0 && (clean.indexOf("../") === 0 || clean.indexOf("../../") === 0)) {
      clean = clean.slice(osloMark + "oslo-try/".length);
    } else if (gameMark >= 0 && (clean.indexOf("../") === 0 || clean.indexOf("../../") === 0)) {
      return [GAME + clean.slice(gameMark + "operation-override/".length)];
    } else if (lessonsMark >= 0 && (clean.indexOf("../") === 0 || clean.indexOf("../../") === 0)) {
      clean = clean.slice(lessonsMark + "oo-lessons-try/".length);
    }
    const name = baseName(clean);
    if (clean.indexOf("pictures/") === 0) {
      if (OSLO_PICTURES[name]) return [OSLO + "pictures/" + name];
      return ["pictures/" + name];
    }
    if (clean.indexOf("review/") === 0) return [clean];
    if (clean.indexOf("data/") === 0) return ["data/" + name];
    if (clean.indexOf("sounds/") === 0) {
      if (OSLO_SOUNDS[name]) return [OSLO + "sounds/" + name];
      return [LESSONS + "sounds/" + name];
    }
    if (clean.indexOf("harper/") === 0) {
      if (OSLO_HARPER[name]) return [OSLO + "harper/" + name];
      return [LESSONS + "harper/" + name];
    }
    if (clean.indexOf("voice/") === 0) {
      if (clean.indexOf("voice/dad/") === 0 && name !== "father-o.mp3") return [LESSONS + clean];
      return [OSLO + clean];
    }
    if (clean.indexOf("sfx/") === 0 || clean.indexOf("sprites/") === 0) return [OSLO + clean];
    if (clean.indexOf("../") === 0 || clean.indexOf("../../") === 0) return [clean];
    return [OSLO + clean];
  }

  function stripIsolates(text) {
    return String(text == null ? "" : text).replace(/[\u2066\u2067\u2068\u2069]/g, "");
  }

  function captionMatchesKeys(caption, keys) {
    const clean = stripIsolates(caption);
    const typed = Array.isArray(keys) ? keys.join("") : stripIsolates(keys);
    return clean === typed;
  }

  function showUi(key, pack, fallback) {
    if (HIDDEN_UI[key]) return "";
    const value = pack && pack[key];
    return typeof value === "string" && value ? value : (fallback || "");
  }

  function filterUi(data) {
    const out = {};
    if (!data || typeof data !== "object") return out;
    Object.keys(data).forEach(function (key) {
      if (HIDDEN_UI[key]) return;
      out[key] = data[key];
    });
    return out;
  }

  function assetUrl(url) {
    const list = assetCandidates(url);
    return list.length ? list[0] : "";
  }

  function setVoiceMap(map) {
    voiceMap = map && typeof map === "object" ? map : {};
  }

  function publishedMediaUrl(url) {
    const text = String(url || "");
    const marks = ["../../operation-override-media/", "../operation-override-media/"];
    for (let i = 0; i < marks.length; i += 1) {
      if (text.indexOf(marks[i]) === 0) {
        return "https://mrjkorea.github.io/operation-override-media/" + text.slice(marks[i].length);
      }
    }
    return text;
  }

  function resolveVoiceUrl(url) {
    const text = String(url || "");
    const tease = text.match(/(?:^|\/)tease-(\d+)\.mp3$/);
    const upset = text.match(/(?:^|\/)upset-(\d+)\.mp3$/);
    const kind = tease ? "tease" : upset ? "upset" : "";
    const num = tease ? tease[1] : upset ? upset[1] : "";
    if (kind) {
      const entry = voiceMap["lesson." + kind + "." + num];
      let mapped = "";
      let voice = "";
      if (typeof entry === "string") mapped = entry;
      else if (entry && typeof entry === "object") {
        mapped = entry.url || "";
        voice = entry.voice || "";
      }
      if (mapped && voice !== "harper" && mapped.indexOf("harper") === -1) return publishedMediaUrl(mapped);
    }
    return assetUrl(text);
  }

  function shellTeacher(win) {
    const here = win || window;
    const hosts = [here];
    try {
      if (here.parent && here.parent !== here) hosts.push(here.parent);
    } catch (err) { /* a cross-origin parent has no teacher */ }
    for (let i = 0; i < hosts.length; i += 1) {
      let tool = null;
      try { tool = hosts[i] && hosts[i].OOTeacher; } catch (err) { tool = null; }
      if (tool && typeof tool.isOn === "function" && typeof tool.canOpen === "function") return tool;
    }
    return null;
  }

  function chromeFor(opts) {
    const embed = !!(opts && (opts.embed === true || opts.embed === "1" || opts.embed === 1));
    const lang = opts && opts.lang ? String(opts.lang) : "en";
    return {
      embed: embed,
      lang: lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      showIndex: !embed,
      showLessonJump: !embed,
      showLeave: embed
    };
  }

  function postToParent(win, kind, id) {
    const message = {
      type: kind === "leave" ? "oo-lesson-leave" : "oo-lesson-done",
      id: String(id || "")
    };
    const parent = win && win.parent;
    if (parent && parent !== win && typeof parent.postMessage === "function") parent.postMessage(message, "*");
    return message;
  }

  function fetchFirst(urls) {
    let index = 0;
    function attempt() {
      if (index >= urls.length) return Promise.reject(new Error("missing"));
      const url = urls[index];
      index += 1;
      return fetch(url, { cache: "no-store" }).then(function (response) {
        if (!response.ok) return attempt();
        return response;
      }).catch(function () { return attempt(); });
    }
    return attempt();
  }

  function filmStub() {
    return {
      id: "R05",
      kind: "review",
      title: "Review cinematic",
      done: "The drone put itself back together.",
      gateHint: "One tap starts the music, then the drone zaps the boy.",
      answerKey: "o",
      isolated: "o",
      phonetic: { o: { url: "../oslo-try/sounds/20-short-o.mp3", text: "[short o]" } },
      letters: {},
      words: {},
      pictureAsk: { begin: "Press o or Enter.", middle: "Press o or Enter." },
      pictures: {
        begin: [{ word: "ox", answer: "o", file: "../oslo-try/pictures/ox.webp", placeholder: false }],
        middle: [{ word: "pot", answer: "o", file: "../oslo-try/pictures/pot.webp", placeholder: false }]
      },
      stages: [
        { id: "meet", name: "Meet the key", kind: "type", pushback: true, lines: [["o"]] },
        { id: "practice", name: "Practice", kind: "type", lines: [["o"]] },
        { id: "begin", name: "Pictures begin", kind: "picture", ask: "begin", pictures: "begin" },
        { id: "middle", name: "Pictures middle", kind: "picture", ask: "middle", pictures: "middle" },
        { id: "challenge", name: "Challenge", kind: "type", hidden: true, lines: [["o"]] }
      ]
    };
  }

  function boot() {
    const app = document.getElementById("app");
    const Gate = window.OOGate;
    if (!app || !window.OO || !window.OOCatalog || !Gate) return;
    const params = new URLSearchParams(window.location.search);
    const filmOnly = params.get("film") === "1";
    const chainPlay = params.get("chain") === "1";
    const asked = params.get("id") || (filmOnly ? "R05" : "");
    const lang = (params.get("lang") || "en").trim() || "en";
    const embed = params.get("embed") === "1";
    const chrome = chromeFor({ embed: embed ? "1" : "0", lang: lang });
    const ui = {};
    let progress = Gate.load(window.localStorage, window.sessionStorage);
    let passOpen = false;
    let teacherNote = "";
    document.documentElement.lang = lang;
    document.documentElement.dir = chrome.dir;
    if (embed) document.body.classList.add("embed");

    function t(key, fallback) {
      return showUi(key, ui, fallback);
    }

    function externalTeacher() {
      return !!shellTeacher(window);
    }

    function teacherOn() {
      const tool = shellTeacher(window);
      if (tool && tool.isOn()) return true;
      return Gate.isTeacher(progress);
    }

    function lessonIsOpen(id) {
      const tool = shellTeacher(window);
      if (tool) {
        try {
          const allowed = tool.canOpen(id);
          if (typeof allowed === "boolean") return allowed;
        } catch (err) { /* fall through to the local gate */ }
      }
      return Gate.lessonOpen(progress, id, OOCatalog.sequence);
    }

    function asTeacher(blob) {
      const next = Gate.copy(blob || progress);
      if (teacherOn()) next.teacher = true;
      return next;
    }

    function restoreTeacher(next) {
      if (next) next.teacher = !!progress.teacher;
      return next;
    }

    function callTeacher(name, id) {
      const tool = shellTeacher(window);
      if (!tool || typeof tool[name] !== "function") return;
      try { tool[name](id); } catch (err) { /* the shell still moves the lesson */ }
    }

    function page(html) {
      app.innerHTML = html;
      const leave = document.getElementById("leave-lesson");
      if (leave) leave.addEventListener("click", function () { leaveLesson(); });
    }

    function leaveLesson() {
      if (!embed) {
        window.location.href = "index.html";
        return;
      }
      postToParent(window, "leave", asked || "R05");
    }

    function saveProgress() {
      if (externalTeacher()) {
        try {
          window.sessionStorage.setItem("oo-game-try-lesson-reach-v1", JSON.stringify({
            finished: progress.finished || {},
            checked: progress.checked || {},
            reached: progress.reached || {}
          }));
        } catch (err) { /* the teacher module owns the shared progress key */ }
        return;
      }
      Gate.save(window.localStorage, window.sessionStorage, progress);
    }

    function homeLink(label) {
      if (!chrome.showIndex) return '<button type="button" class="stage-btn" id="leave-lesson">' + esc(t("ui.leave", "Leave")) + "</button> ";
      return '<a class="stage-btn menu-link" href="index.html">' + esc(label || t("ui.index", "All lessons")) + "</a> ";
    }

    function filmLink() {
      if (embed) return "";
      if (lessonIsOpen("R05")) {
        return '<a class="stage-btn" href="play.html?film=1">Play the review cinematic</a>';
      }
      return '<span class="stage-btn locked" data-lesson="R05" data-film="1" data-open="no">Play the review cinematic · Not yet</span>';
    }

    function showNotReady(id) {
      const meta = OOCatalog.get(id);
      const next = OOCatalog.nextId(id);
      page('<main class="not-ready"><p class="kicker">Test only</p><h1>' + esc(OO.notReadyCopy(id)) + "</h1>"
        + "<p>The player is ready. This lesson file has not been added yet. Nothing else on the page is broken.</p>"
        + (meta ? "<p>" + esc(OOCatalog.label(id)) + "</p>" : "")
        + "<p>" + homeLink("All lessons")
        + (embed || !next ? "" : '<a class="stage-btn" href="play.html?id=' + next + (chainPlay ? "&chain=1" : "") + '">Next in order</a> ')
        + filmLink() + "</p></main>");
    }

    function showWait(id, note) {
      const front = Gate.frontId(progress, OOCatalog.sequence);
      let html = '<main class="not-ready"><p class="kicker">Test only</p><h1>' + esc(OOCatalog.label(id)) + "</h1>";
      html += '<p class="wait-note">' + esc(Gate.waitCopy(progress, id, OOCatalog.sequence)) + "</p>";
      html += "<p>" + homeLink("All lessons");
      if (!embed) html += '<a class="stage-btn" href="play.html?id=' + front + '">Play the open one</a>';
      html += "</p>";
      html += '<div class="teacher-row">';
      if (!passOpen) html += '<button type="button" class="stage-btn" id="teacher-open">Teacher</button>';
      else {
        html += '<form id="teacher-form"><input type="password" id="teacher-pass" aria-label="Teacher password" autocomplete="off">';
        html += '<button type="submit" class="stage-btn">Go</button></form>';
      }
      html += "</div>";
      if (note) html += '<p class="teacher-note">' + esc(note) + "</p>";
      html += "</main>";
      page(html);
      const openBtn = document.getElementById("teacher-open");
      if (openBtn) openBtn.addEventListener("click", function () {
        passOpen = true;
        showWait(id, "");
        const input = document.getElementById("teacher-pass");
        if (input) input.focus();
      });
      const form = document.getElementById("teacher-form");
      if (form) form.addEventListener("submit", function (event) {
        event.preventDefault();
        const input = document.getElementById("teacher-pass");
        const result = Gate.login(progress, input ? input.value : "");
        if (!result.ok) {
          showWait(id, "That is not the teacher password.");
          const again = document.getElementById("teacher-pass");
          if (again) again.focus();
          return;
        }
        progress = result.progress;
        saveProgress();
        passOpen = false;
        loadLesson();
      });
    }

    function loadLesson() {
      progress = Gate.load(window.localStorage, window.sessionStorage);
      if (externalTeacher()) {
        try {
          const rawReach = window.sessionStorage.getItem("oo-game-try-lesson-reach-v1");
          if (rawReach) progress = Gate.copy(Object.assign({}, progress, JSON.parse(rawReach), { teacher: progress.teacher }));
        } catch (err) { /* reach is optional */ }
      }
      const gateId = filmOnly ? "R05" : asked;
      if (!embed && OOCatalog.get(gateId) && !lessonIsOpen(gateId)) {
        showWait(gateId, "");
        return;
      }
      const urls = (OOCatalog.dataUrls ? OOCatalog.dataUrls(asked) : ["data/" + asked + ".json", "../../oo-lessons-try/data/" + asked + ".json"]);
      fetchFirst(urls).then(function (response) {
        return response.json();
      }).then(function (raw) {
        start(raw);
      }).catch(function () {
        if (filmOnly) start(filmStub());
        else showNotReady(asked);
      });
    }

    if (!asked) {
      page('<main class="not-ready"><h1>Pick a lesson.</h1><p>' + homeLink("All lessons") + "</p></main>");
      return;
    }
    if (!OOCatalog.get(asked) && asked !== "SAMPLE") {
      page('<main class="not-ready"><h1>That lesson is not in the list.</h1><p>' + homeLink("All lessons") + "</p></main>");
      return;
    }
    function preloadPacks() {
      const jobs = [
        fetch("../content/voice-map.json", { cache: "no-store" }).then(function (response) {
          if (!response.ok) return null;
          return response.json();
        }).then(function (data) {
          if (data && typeof data === "object") setVoiceMap(data);
        }).catch(function () {})
      ];
      if (lang !== "en") {
        jobs.push(fetch("../content/locale/" + encodeURIComponent(lang) + ".ui.json", { cache: "no-store" }).then(function (response) {
          if (!response.ok) return null;
          return response.json();
        }).then(function (data) {
          if (data && typeof data === "object") Object.assign(ui, filterUi(data));
        }).catch(function () {}));
        jobs.push(fetch("../content/locale/" + encodeURIComponent(lang) + ".json", { cache: "no-store" }).then(function (response) {
          if (!response.ok) return null;
          return response.json();
        }).then(function (data) {
          if (data && typeof data === "object") lineLocale = data;
        }).catch(function () {}));
      }
      return Promise.all(jobs);
    }
    preloadPacks().then(loadLesson, loadLesson);

    function start(raw) {
      let lesson;
      try {
        lesson = OO.compileLesson(raw);
      } catch (err) {
        page('<main class="not-ready"><h1>' + esc(asked) + ' could not be read.</h1><p>' + esc(err.message) + '</p><p>' + homeLink("All lessons") + "</p></main>");
        return;
      }
      const meta = OOCatalog.get(lesson.id) || { still: "", loop: "", music: { notes: [220, 247, 262, 294], stepMs: 420, bass: 110 }, place: "", friend: "" };
      const api = OO.createLesson(lesson);
      const wordScore = window.OOStudyWorld && lesson.kind === "lesson" && /^L\d{2}$/.test(lesson.id)
        ? window.OOStudyWorld.startWordScore(api.STAGES)
        : null;
      const speech = OO.createSpeechChain();
      let state = api.startLesson();
      let pose = { boy: "talk", drone: "talk", dad: "explain" };
      let shake = false;
      let bounce = "";
      let advanceKey = "";
      let advanceToken = 0;
      let manifest = null;
      const have = Object.create(null);
      let lineToken = 0;
      let lineAudio = null;
      let poseTimer = 0;
      let dadCue = 0;
      let fatherAudioDone = false;
      let fatherHandDone = false;
      let musicStarted = false;
      let lastProgress = -1;
      let bannerTimer = 0;
      let ducks = 0;
      let filmTimer = 0;
      let built = false;
      let toldParent = false;

      function esc(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
      }

      function clipById(id) {
        if (!manifest) return null;
        for (let i = 0; i < manifest.clips.length; i += 1) {
          if (manifest.clips[i].id === id) return manifest.clips[i];
        }
        return null;
      }

      function harperUrl(id) {
        const clip = clipById(id);
        if (clip) return lesson.harperBase + clip.file;
        if (id.indexOf("letter-") === 0) return lesson.harperBase + "the-letter-" + id.slice("letter-".length) + ".mp3";
        return lesson.harperBase + id + ".mp3";
      }

      function urlForSound(sound) {
        if (!sound) return "";
        if (sound.kind === "phonetic") return sound.url || "";
        if (sound.kind === "harper") return harperUrl(sound.id);
        return "";
      }

      function knownMissing(url) {
        const list = assetCandidates(url);
        return !!(url && list.length && list.every(function (item) { return have[item] === false; }));
      }

      function insideVisual() {
        if (lesson.kind !== "review") return false;
        if (state.phase === "play" || state.phase === "stage-clear") return true;
        return state.phase === "film" && state.beat === "inside";
      }

      const music = (function () {
        let ctx = null;
        let master = null;
        let timer = 0;
        let step = 0;
        const tune = meta.music || { notes: [220], stepMs: 420, bass: 110 };
        function context() {
          if (ctx) return ctx;
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
          master = ctx.createGain();
          master.gain.value = 0.04;
          master.connect(ctx.destination);
          return ctx;
        }
        function tone(freq, dur, kind, gain, when) {
          const audio = context();
          if (!audio || !master) return;
          const osc = audio.createOscillator();
          const amp = audio.createGain();
          osc.type = kind;
          osc.frequency.value = freq;
          const start = audio.currentTime + (when || 0);
          amp.gain.setValueAtTime(0.001, start);
          amp.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), start + 0.02);
          amp.gain.exponentialRampToValueAtTime(0.001, start + dur);
          osc.connect(amp);
          amp.connect(master);
          osc.start(start);
          osc.stop(start + dur + 0.02);
        }
        function loud(freq, dur, kind, gain, delay) {
          const audio = context();
          if (!audio) return;
          window.setTimeout(function () {
            const osc = audio.createOscillator();
            const amp = audio.createGain();
            osc.type = kind;
            osc.frequency.value = freq;
            amp.gain.value = gain;
            osc.connect(amp);
            amp.connect(audio.destination);
            osc.start();
            osc.stop(audio.currentTime + dur);
          }, delay || 0);
        }
        function tick() {
          if (!musicStarted) return;
          const note = tune.notes[step % tune.notes.length];
          tone(note, 0.18, "triangle", 0.05);
          if (step % 2 === 0) tone(tune.bass || 110, 0.22, "square", 0.02);
          step += 1;
        }
        return {
          start: function () {
            const audio = context();
            const stageNode = document.getElementById("stage");
            function mark() {
              if (stageNode && audio) stageNode.dataset.audio = audio.state;
            }
            if (audio && audio.state === "suspended" && audio.resume) audio.resume().then(mark);
            else mark();
            musicStarted = true;
            if (!timer) timer = window.setInterval(tick, tune.stepMs || 420);
            tick();
          },
          sting: function () {
            [392, 494, 587, 784].forEach(function (freq, i) {
              window.setTimeout(function () { tone(freq, 0.22, "square", 0.07); }, i * 120);
            });
          },
          cue: function (beat) {
            context();
            if (beat === "zap") {
              for (let i = 0; i < 14; i += 1) loud(980 - i * 55, 0.07, "sawtooth", 0.18, i * 45);
            } else if (beat === "transfer") {
              loud(160, 1.3, "sine", 0.16, 0);
              loud(480, 1.1, "triangle", 0.1, 180);
            } else if (beat === "inside") {
              [523, 659, 784].forEach(function (freq, i) { loud(freq, 0.45, "triangle", 0.14, i * 150); });
            } else if (beat === "explode") {
              loud(70, 0.55, "square", 0.28, 0);
              loud(48, 0.9, "sawtooth", 0.22, 30);
              for (let i = 0; i < 8; i += 1) loud(180 + i * 70, 0.09, "square", 0.16, 80 + i * 35);
            } else if (beat === "pop") {
              loud(880, 0.16, "square", 0.2, 0);
              loud(1320, 0.22, "triangle", 0.16, 90);
            } else if (beat === "rebuild") {
              [330, 392, 494, 659, 784].forEach(function (freq, i) { loud(freq, 0.2, "square", 0.16, i * 320); });
            }
          },
          duck: function (on) {
            ducks += on ? 1 : -1;
            if (ducks < 0) ducks = 0;
            if (!master) return;
            master.gain.value = ducks ? 0.012 : 0.04;
          }
        };
      })();

      function stopLine() {
        lineToken += 1;
        if (lineAudio) {
          lineAudio.pause();
          lineAudio = null;
        }
      }

      function playUrl(url, which) {
        return new Promise(function (resolve) {
          const list = assetCandidates(url);
          let index = 0;
          function attempt() {
            while (index < list.length && have[list[index]] === false) index += 1;
            if (!url || index >= list.length) {
              resolve("missing");
              return;
            }
            const chosen = list[index];
            index += 1;
            const audio = new Audio(chosen);
            audio.setAttribute("playsinline", "");
            let settled = false;
            let untrack = function () {};
            function finish(v) {
              if (settled) return;
              settled = true;
              untrack();
              if (which === "line" && lineAudio === audio) lineAudio = null;
              try { audio.pause(); } catch (err) { /* already ended */ }
              if (v === "ok") have[chosen] = true;
              if (v === "missing") {
                if (have[chosen] !== true) have[chosen] = false;
                attempt();
                return;
              }
              resolve(v === "stopped" ? "ok" : v);
            }
            if (which === "line") lineAudio = audio;
            if (which === "key") untrack = speech.track(function () { finish("stopped"); });
            audio.addEventListener("ended", function () { finish("ok"); });
            audio.addEventListener("error", function () { finish("missing"); });
            const started = audio.play();
            if (started && started.catch) started.catch(function () { finish(audio.error ? "missing" : "blocked"); });
          }
          if (!url || knownMissing(url)) {
            resolve("missing");
            return;
          }
          attempt();
        });
      }

      let heckleOn = false;
      let heckleTease = false;
      function playVoice(url) {
        return new Promise(function (resolve) {
          const list = assetCandidates(url);
          let index = 0;
          let settled = false;
          function finish(value) {
            if (settled) return;
            settled = true;
            music.duck(false);
            resolve(value);
          }
          function attempt() {
            while (index < list.length && have[list[index]] === false) index += 1;
            if (!url || index >= list.length) {
              finish("missing");
              return;
            }
            const chosen = list[index];
            index += 1;
            const audio = new Audio(chosen);
            audio.preload = "auto";
            let moved = false;
            function fail() {
              if (moved || settled) return;
              moved = true;
              if (have[chosen] !== true) have[chosen] = false;
              attempt();
            }
            audio.addEventListener("ended", function () {
              have[chosen] = true;
              finish("ok");
            });
            audio.addEventListener("error", fail);
            const started = audio.play();
            if (started && started.catch) started.catch(function () { if (audio.error) fail(); else finish("blocked"); });
          }
          if (!url) { resolve("missing"); return; }
          music.duck(true);
          attempt();
        });
      }

      function playKeySound(sound) {
        if (!sound || (sound.kind !== "phonetic" && sound.kind !== "harper")) return Promise.resolve("skip");
        const url = urlForSound(sound);
        if (!url || knownMissing(url)) {
          if (!api.lineHidden(state) && sound.kind === "harper") {
            state = Object.assign({}, state, {
              message: 'No recording yet for "' + sound.text + '".',
              messageKind: "info"
            });
          }
          return Promise.resolve("missing");
        }
        speech.stopKey();
        return playUrl(url, "key").then(function (result) {
          if (result === "missing" && !api.lineHidden(state)) {
            state = Object.assign({}, state, {
              message: 'No recording yet for "' + sound.text + '".',
              messageKind: "info"
            });
            render();
          }
          return result;
        });
      }

      function playOne(part) {
        const token = ++lineToken;
        if (!part || (part.kind !== "phonetic" && part.kind !== "harper")) return;
        const url = urlForSound(part);
        playUrl(url, "line").then(function (result) {
          if (token !== lineToken) return;
          if (result === "blocked") {
            if (state.messageKind !== "bad") {
              state = Object.assign({}, state, {
                message: "Tap Hear it again. The browser held the sound until a tap.",
                messageKind: "info"
              });
              render();
            }
            return;
          }
          if (result === "missing" && state.messageKind !== "bad") {
            state = Object.assign({}, state, {
              message: api.lineHidden(state) ? "That recording is not in the folder yet." : "Not recorded yet: " + part.text + ".",
              messageKind: "info"
            });
            render();
          }
        });
      }

      function hearCurrent() {
        stopLine();
        const part = api.currentSpeech(state);
        if (!part) return;
        playOne(part);
      }

      function showBanner(text) {
        const banner = document.getElementById("stage-banner");
        if (!banner) return;
        banner.textContent = text;
        banner.hidden = false;
        window.clearTimeout(bannerTimer);
        bannerTimer = window.setTimeout(function () { banner.hidden = true; }, 1600);
        playVoice(assetUrl("sfx/blip.mp3"));
      }

      function setPose(boy, drone) {
        pose = { boy: boy, drone: drone, dad: pose.dad || "explain" };
        if (boy === "type" || boy === "happy" || boy === "win") bounce = boy === "type" ? "tap" : "step";
        window.clearTimeout(poseTimer);
        if (state.phase === "all-clear" || state.phase === "father" || state.phase === "stage-clear" || state.phase === "film") return;
        if (boy === "idle" && drone === "hover") return;
        poseTimer = window.setTimeout(function () {
          if (state.phase === "all-clear" || state.phase === "father" || state.phase === "stage-clear" || state.phase === "film") return;
          pose = { boy: "idle", drone: "hover", dad: "idle" };
          render();
        }, 700);
      }

      function handleEffects(effects) {
        let opened = "";
        let filmBeat = "";
        (effects || []).forEach(function (effect) {
          if (effect.type === "shake") shake = true;
          if (effect.type === "pose") setPose(effect.boy, effect.drone);
          if (effect.type === "stage-open") opened = effect.name;
          if (effect.type === "film-beat") filmBeat = effect.beat;
        });
        if (opened) showBanner(opened);
        const plan = OO.effectPlan(effects || []);
        if (plan.sting) music.sting();
        const busy = plan.keySound || plan.tease || plan.happy || plan.upset || plan.sting || plan.hear;
        if (busy) {
          OO.runPlan(speech, plan, {
            key: function (sound) { return playKeySound(sound); },
            voice: function (url) {
              const resolved = resolveVoiceUrl(url);
              const isTease = /tease-\d+\.mp3/.test(String(url)) || /tease-\d+\.mp3/.test(resolved);
              const isWrong = /sfx\/wrong\.mp3$/.test(String(url));
              if (isWrong || isTease) {
                if (heckleOn && (isWrong || heckleTease)) return Promise.resolve("busy");
                if (isWrong) {
                  heckleOn = true;
                  heckleTease = false;
                  return playVoice(resolved);
                }
                heckleTease = true;
                return playVoice(resolved).then(function (result) {
                  heckleOn = false;
                  heckleTease = false;
                  return result;
                }, function (err) {
                  heckleOn = false;
                  heckleTease = false;
                  throw err;
                });
              }
              return playVoice(resolved);
            },
            hear: function () { hearCurrent(); }
          });
        }
        if (filmBeat) startFilm(filmBeat);
      }

      function wait(ms) {
        return new Promise(function (resolve) { window.setTimeout(resolve, ms); });
      }

      function armAdvance() {
        if (state.phase !== "stage-clear") {
          advanceToken += 1;
          advanceKey = "";
          return;
        }
        const key = state.phase + ":" + state.stageIndex + ":" + state.completed;
        if (advanceKey === key) return;
        advanceKey = key;
        const token = ++advanceToken;
        const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        Promise.all([wait(reduce ? 1600 : 2800), speech.whenIdle()]).then(function () {
          if (token !== advanceToken) return;
          if (state.phase !== "stage-clear") return;
          runAdvance();
        });
      }

      function runAdvance() {
        advanceKey = "";
        if (state.phase !== "father" && state.phase !== "stage-clear") return;
        const out = api.continueLesson(state);
        state = out.state;
        pose = state.phase === "all-clear"
          ? { boy: "win", drone: "hurt", dad: "idle" }
          : { boy: "idle", drone: "hover", dad: "idle" };
        render();
        handleEffects(out.effects || []);
      }

      function maybeLeaveFather() {
        if (state.phase !== "father") return;
        if (!fatherAudioDone || !fatherHandDone) return;
        runAdvance();
      }

      function playFatherShow() {
        fatherAudioDone = false;
        fatherHandDone = false;
        window.clearTimeout(dadCue);
        pose.dad = "explain";
        dadCue = window.setTimeout(function () {
          if (state.phase !== "father") return;
          pose.dad = "talk";
          const dad = document.getElementById("dad");
          if (dad) dad.setAttribute("src", spriteSrc("dad", "talk"));
          dadCue = window.setTimeout(function () {
            if (state.phase !== "father") return;
            pose.dad = "explain";
            if (dad) dad.setAttribute("src", spriteSrc("dad", "explain"));
          }, 1400);
        }, 1500);
        const hand = document.getElementById("hand");
        if (hand) {
          hand.classList.remove("pressing");
          void hand.offsetWidth;
          hand.classList.add("pressing");
        }
        window.setTimeout(function () {
          fatherHandDone = true;
          maybeLeaveFather();
        }, 3400);
        const fatherUrl = lesson.father && lesson.father.url ? lesson.father.url : "";
        playVoice(fatherUrl).then(function (result) {
          const stageNode = document.getElementById("stage");
          if (stageNode) stageNode.dataset.fatherAudio = result;
          fatherAudioDone = true;
          maybeLeaveFather();
        });
      }

      function reviewLineText(beat) {
        const id = REVIEW_VOICE[beat] || "";
        if (lineLocale[id]) return lineLocale[id];
        const entry = voiceMap[id];
        if (entry && typeof entry === "object" && entry.text) return entry.text;
        return BEAT_LABEL[beat] || "";
      }
      function reviewVoiceUrl(beat) {
        const entry = voiceMap[REVIEW_VOICE[beat] || ""];
        const url = entry && typeof entry === "object" ? entry.url : typeof entry === "string" ? entry : "";
        return url ? publishedMediaUrl(url) : "";
      }

      function startFilm(beat) {
        window.clearTimeout(filmTimer);
        music.cue(beat);
        showReviewClip(beat);
        const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const minMs = reduce ? 800 : (BEAT_MS[beat] || 1400);
        const startedAt = Date.now();
        const stageNode = document.getElementById("stage");
        if (stageNode) stageNode.dataset.reviewBeat = beat;
        let voiceDone = false;
        const voiceUrl = reviewVoiceUrl(beat);
        const voice = voiceUrl ? playVoice(voiceUrl) : Promise.resolve("missing");
        voice.then(function (result) {
          voiceDone = true;
          if (stageNode) stageNode.dataset.reviewVoice = beat + ":" + result;
        }, function () { voiceDone = true; });
        function clipDone() {
          const video = document.getElementById("review-film");
          if (!video || video.hidden || !video.getAttribute("src") || video.error) return true;
          const end = REVIEW_CLIP_END[beat];
          if (end != null) {
            if (video.currentTime >= end - 0.05 || video.ended) {
              if (!voiceDone && !video.paused) video.pause();
              return true;
            }
            return false;
          }
          return video.ended || (video.duration > 0 && video.currentTime >= video.duration - 0.05);
        }
        function check() {
          if (state.phase !== "film" || state.beat !== beat) return;
          const waited = Date.now() - startedAt;
          const ready = (voiceDone && clipDone() && waited >= minMs) || waited >= REVIEW_BEAT_CAP_MS;
          if (!ready) {
            clipDone();
            filmTimer = window.setTimeout(check, 60);
            return;
          }
          const out = api.advanceFilm(state);
          const entered = (out.effects || []).some(function (effect) { return effect.type === "enter-inside"; });
          if (filmOnly && entered) {
            state = Object.assign({}, out.state, { phase: "film", film: "end", beat: "explode", fatherHeard: true });
            pose = { boy: "idle", drone: "hover", dad: "idle" };
            render();
            startFilm("explode");
            return;
          }
          state = out.state;
          if (state.phase === "play") pose = { boy: "idle", drone: "hover", dad: "idle" };
          if (state.phase === "all-clear") pose = { boy: "win", drone: "hover", dad: "idle" };
          render();
          if (state.phase === "film") startFilm(state.beat);
          else {
            hideReviewClip();
            handleEffects(out.effects || []);
          }
        }
        filmTimer = window.setTimeout(check, 60);
      }

      function showReviewClip(beat) {
        const stageNode = document.getElementById("stage");
        const video = document.getElementById("review-film");
        const file = REVIEW_CLIP[beat] || "";
        if (!video || !file) {
          hideReviewClip();
          return;
        }
        const src = "../../operation-override-media/game-try/lessons/" + file;
        video.setAttribute("data-slot", file);
        const same = video.getAttribute("src") === src && !video.ended;
        if (!same) video.setAttribute("src", src);
        video.hidden = false;
        if (stageNode) stageNode.classList.add("film-clip");
        if (same && !video.paused) return;
        const started = video.play();
        if (started && started.catch) {
          started.catch(function () {
            video.hidden = true;
            if (stageNode) stageNode.classList.remove("film-clip");
          });
        }
      }

      function hideReviewClip() {
        const video = document.getElementById("review-film");
        const stageNode = document.getElementById("stage");
        if (stageNode) stageNode.classList.remove("film-clip");
        if (!video) return;
        try { video.pause(); } catch (err) { /* not playing */ }
        video.hidden = true;
        video.removeAttribute("src");
        video.removeAttribute("data-slot");
      }

      function wakeStage() {
        const video = document.querySelector(".stage-video");
        if (!video || !video.paused) return;
        const started = video.play();
        if (started && started.catch) started.catch(function () {});
      }

      function press(key) {
        key = stripIsolates(key);
        if (state.phase === "father" || state.phase === "gate" || state.phase === "film") return;
        wakeStage();
        playVoice(assetUrl("sfx/click.mp3"));
        stopLine();
        speech.stopKey();
        const prevState = state;
        const out = api.applyKey(state, key);
        if (wordScore) wordScore.observe(prevState, out.state);
        state = out.state;
        if (state.phase === "all-clear") pose = { boy: "win", drone: "hurt", dad: "idle" };
        const stage = api.stageOf(state);
        if (stage && stage.kind === "picture" && state.messageKind === "good") playVoice(assetUrl("sfx/right.mp3"));
        if (state.phase === "stage-clear") showBanner(stage.name);
        handleEffects(out.effects || []);
        render();
      }

      function startFromGate() {
        if (state.phase !== "gate") return;
        wakeStage();
        music.start();
        const stageNode = document.getElementById("stage");
        if (stageNode) stageNode.dataset.music = "on";
        const out = api.beginLesson(state);
        state = out.state;
        pose = state.phase === "father"
          ? { boy: "talk", drone: "talk", dad: "explain" }
          : { boy: "idle", drone: "hover", dad: "idle" };
        render();
        if (state.phase === "father") playFatherShow();
        else handleEffects(out.effects || []);
      }

      function goFather() {
        if (!state.fatherHeard || lesson.kind === "review") return;
        if (wordScore) wordScore.reset();
        wakeStage();
        advanceToken += 1;
        advanceKey = "";
        window.clearTimeout(filmTimer);
        stopLine();
        speech.stopKey();
        state = Object.assign(api.startLesson(), { phase: "father", showKeyboard: true, fatherHeard: true });
        pose = { boy: "talk", drone: "talk", dad: "explain" };
        render();
        playFatherShow();
      }

      function goZap() {
        if (!state.fatherHeard || lesson.kind !== "review") return;
        wakeStage();
        advanceToken += 1;
        stopLine();
        speech.stopKey();
        window.clearTimeout(filmTimer);
        const out = api.replayOpen(state);
        state = out.state;
        pose = { boy: "idle", drone: "hover", dad: "idle" };
        render();
        handleEffects(out.effects || []);
      }

      function goStage(index) {
        const out = Gate.goToStage(asTeacher(progress), api, state, index);
        if (out.state === state) return;
        progress = restoreTeacher(out.progress);
        saveProgress();
        wakeStage();
        advanceToken += 1;
        advanceKey = "";
        window.clearTimeout(filmTimer);
        stopLine();
        speech.stopKey();
        state = out.state;
        pose = { boy: "idle", drone: "hover", dad: "idle" };
        render();
        showBanner(api.STAGES[index].name);
        hearCurrent();
      }

      function skipThisPart() {
        if (!teacherOn() || state.phase !== "play") return;
        if (!Gate.isTeacher(progress) && !teacherOn()) return;
        wakeStage();
        advanceToken += 1;
        advanceKey = "";
        window.clearTimeout(filmTimer);
        stopLine();
        speech.stopKey();
        callTeacher("skip", lesson.id);
        const out = Gate.teacherSkip(asTeacher(progress), api, state);
        progress = restoreTeacher(out.progress);
        saveProgress();
        state = out.state;
        pose = state.phase === "all-clear"
          ? { boy: "win", drone: "hurt", dad: "idle" }
          : { boy: "idle", drone: "hover", dad: "idle" };
        render();
        handleEffects(out.effects || []);
      }

      function repeatThisLesson() {
        if (!teacherOn()) return;
        if (wordScore) wordScore.reset();
        callTeacher("doAgain", lesson.id);
        progress = restoreTeacher(Gate.repeatLesson(asTeacher(progress), lesson.id));
        saveProgress();
        advanceToken += 1;
        advanceKey = "";
        window.clearTimeout(filmTimer);
        stopLine();
        speech.stopKey();
        state = api.startLesson();
        pose = { boy: "talk", drone: "talk", dad: "explain" };
        lastProgress = -1;
        teacherNote = "This lesson has to be done again.";
        render();
      }

      function checkThisLesson() {
        if (!teacherOn()) return;
        if (state.phase === "all-clear") progress = Gate.markFinished(progress, lesson.id);
        const next = restoreTeacher(Gate.checkLesson(asTeacher(progress), lesson.id));
        if (!Gate.isChecked(next, lesson.id)) {
          teacherNote = "Finish the lesson, then check it.";
          render();
          return;
        }
        progress = next;
        callTeacher("markChecked", lesson.id);
        saveProgress();
        teacherNote = OOCatalog.nextId(lesson.id) ? "Checked. The next one is open." : "Checked.";
        render();
      }

      function syncProgress() {
        if (filmOnly) return;
        let next = progress;
        if (state.phase === "play") next = Gate.noteReached(next, lesson.id, state.stageIndex);
        if (state.phase === "all-clear") next = Gate.markFinished(next, lesson.id);
        if (wordScore && state.phase === "all-clear" && window.OOStudyWorld) {
          window.OOStudyWorld.noteCompletion("lesson-" + lesson.id.slice(1), wordScore.cleanCount(), wordScore.total);
        }
        if (JSON.stringify(next) === JSON.stringify(progress)) return;
        progress = next;
        saveProgress();
      }

      function tellParentDone() {
        if (!embed || toldParent) return;
        toldParent = true;
        postToParent(window, "done", lesson.id);
      }

      function teacherBar() {
        const teacher = teacherOn();
        let html = '<div class="teacher-row" data-teacher="' + (teacher ? "yes" : "no") + '">';
        if (!teacher && !passOpen) {
          html += '<button type="button" class="stage-btn" id="teacher-open">Teacher</button>';
        } else if (!teacher) {
          html += '<form id="teacher-form"><input type="password" id="teacher-pass" aria-label="Teacher password" autocomplete="off">';
          html += '<button type="submit" class="stage-btn">Go</button>';
          html += '<button type="button" class="stage-btn" id="teacher-cancel">Back</button></form>';
        } else {
          const canSkip = state.phase === "play";
          html += '<button type="button" class="stage-btn" id="skip-stage"' + (canSkip ? "" : " disabled") + ">Skip this part</button>";
          html += '<button type="button" class="stage-btn" id="repeat-lesson">Do this lesson again</button>';
          html += '<button type="button" class="stage-btn" id="check-lesson"' + (Gate.isFinished(progress, lesson.id) ? "" : " disabled") + ">I checked this</button>";
          html += '<label class="jump-lesson"' + (chrome.showLessonJump ? "" : " hidden") + '>Go to <select id="jump-lesson">';
          OOCatalog.sequence.forEach(function (id) {
            html += '<option value="' + id + '"' + (id === lesson.id ? " selected" : "") + ">" + esc(OOCatalog.label(id)) + "</option>";
          });
          html += "</select></label>";
          html += '<button type="button" class="stage-btn" id="teacher-off">Teacher off</button>';
        }
        html += "</div>";
        if (teacherNote) html += '<p class="teacher-note">' + esc(teacherNote) + "</p>";
        return html;
      }

      function spriteSrc(who, name) {
        return OSLO + "sprites/" + who + "-stage-" + name + ".webp";
      }

      function setSrc(img, src) {
        if (!img) return;
        if (img.getAttribute("src") !== src) img.setAttribute("src", src);
      }

      function setStageArt() {
        const drift = document.getElementById("drift");
        if (!drift) return;
        const inside = insideVisual();
        const still = inside ? "review/inside-drone.webp" : meta.still;
        const loop = inside ? "" : meta.loop;
        const stillUrl = assetUrl(still);
        const loopUrl = loop ? assetUrl(loop) : "";
        drift.style.backgroundImage = stillUrl ? 'url("' + stillUrl + '")' : "";
        let video = drift.querySelector("video");
        if (!loopUrl) {
          if (video) video.remove();
          return;
        }
        const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduce) {
          if (video) video.remove();
          return;
        }
        if (video && video.getAttribute("src") === loopUrl) return;
        if (video) video.remove();
        video = document.createElement("video");
        video.className = "stage-video";
        video.muted = true;
        video.defaultMuted = true;
        video.loop = true;
        video.autoplay = true;
        video.playsInline = true;
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.poster = stillUrl;
        video.src = loopUrl;
        video.addEventListener("playing", function () { video.classList.add("is-on"); });
        video.addEventListener("error", function () { video.remove(); });
        drift.appendChild(video);
        const started = video.play();
        if (started && started.catch) started.catch(function () {
          video.addEventListener("canplay", function once() {
            video.removeEventListener("canplay", once);
            const again = video.play();
            if (again && again.catch) again.catch(function () {});
          });
        });
      }

      function keyBox(el) {
        const rect = el.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          w: rect.width,
          h: rect.height,
          left: rect.left
        };
      }

      function keyByName(name) {
        const nodes = document.querySelectorAll(".keyboard .key");
        for (let i = 0; i < nodes.length; i += 1) {
          if ((nodes[i].getAttribute("data-key") || "") === name) return nodes[i];
        }
        return null;
      }

      function homeKeys(side, target, finger) {
        const box = keyBox(target);
        if (side === "left") {
          const a = keyByName("a");
          const s = keyByName("s");
          const d = keyByName("d");
          const f = keyByName("f");
          if (a && s && d && f) return { pinky: keyBox(a), ring: keyBox(s), middle: keyBox(d), index: keyBox(f) };
        } else {
          const j = keyByName("j");
          const k = keyByName("k");
          const l = keyByName("l");
          if (j && k && l) {
            const J = keyBox(j);
            const K = keyBox(k);
            const L = keyBox(l);
            const step = (L.x - K.x) || (J.w + 4);
            return { index: J, middle: K, ring: L, pinky: { x: L.x + step, y: L.y, w: L.w, h: L.h, left: L.left + step } };
          }
        }
        const order = side === "left" ? ["pinky", "ring", "middle", "index"] : ["index", "middle", "ring", "pinky"];
        const at = Math.max(0, order.indexOf(finger));
        const gap = Math.max(4, box.w * 0.08);
        const homes = {};
        order.forEach(function (name, index) {
          homes[name] = { x: box.x + (index - at) * (box.w + gap), y: box.y, w: box.w, h: box.h, left: box.left };
        });
        return homes;
      }

      function fingerStroke(knuckle, tip, width, bend, bright) {
        const dx = tip.x - knuckle.x;
        const dy = tip.y - knuckle.y;
        const len = Math.hypot(dx, dy) || 1;
        const reach = Math.min(width * 0.42, len * 0.45);
        const endX = tip.x - (dx / len) * reach;
        const endY = tip.y - (dy / len) * reach;
        const cx = (knuckle.x + endX) / 2 + (-dy / len) * bend;
        const cy = (knuckle.y + endY) / 2 + (dx / len) * bend * 0.2;
        const stroke = bright ? "rgba(244,255,255,0.96)" : "rgba(198,246,255,0.9)";
        const fill = bright ? "rgba(236,255,255,0.92)" : "rgba(198,246,255,0.78)";
        return '<path d="M ' + knuckle.x.toFixed(1) + " " + knuckle.y.toFixed(1) + " Q " + cx.toFixed(1) + " " + cy.toFixed(1) + " " + endX.toFixed(1) + " " + endY.toFixed(1) + '" fill="none" stroke="' + stroke + '" stroke-width="' + width.toFixed(1) + '" stroke-linecap="round"/>'
          + '<ellipse cx="' + tip.x.toFixed(1) + '" cy="' + tip.y.toFixed(1) + '" rx="' + (width * 0.48).toFixed(1) + '" ry="' + (width * 0.4).toFixed(1) + '" fill="' + fill + '" stroke="#f7feff" stroke-width="2"/>';
      }

      function paintHoloHand(hand, target) {
        const which = fingerForKey(target.getAttribute("data-key") || "");
        const side = which.side;
        const finger = which.finger;
        const homes = homeKeys(side, target, finger);
        const targetBox = keyBox(target);
        const tips = { pinky: homes.pinky, ring: homes.ring, middle: homes.middle, index: homes.index };
        if (finger !== "thumb") tips[finger] = targetBox;
        const sample = homes.index;
        const sign = side === "left" ? 1 : -1;
        const inward = { pinky: 0.2, ring: 0.08, middle: 0, index: -0.1 };
        const knuckles = {};
        ["pinky", "ring", "middle", "index"].forEach(function (name) {
          const home = homes[name];
          knuckles[name] = { x: home.x + inward[name] * home.w * sign, y: home.y + home.h * 2.45 };
        });
        const order = side === "left" ? ["pinky", "ring", "middle", "index"] : ["index", "middle", "ring", "pinky"];
        const width = Math.max(24, sample.w * 0.44);
        const span = Math.abs(knuckles.index.x - knuckles.pinky.x);
        const top = Math.min(knuckles.pinky.y, knuckles.ring.y, knuckles.middle.y, knuckles.index.y);
        const midX = (knuckles.index.x + knuckles.pinky.x) / 2;
        const palm = '<ellipse cx="' + midX.toFixed(1) + '" cy="' + (top + sample.h * 0.85).toFixed(1) + '" rx="' + (span * 0.62).toFixed(1) + '" ry="' + (sample.h * 1.25).toFixed(1) + '" fill="rgba(186,244,255,0.28)" stroke="#f4feff" stroke-width="3"/>';
        const space = keyByName(" ");
        const bar = space ? keyBox(space) : null;
        const thumbReach = sample.w * 1.7;
        const thumbInward = side === "left" ? thumbReach : -thumbReach;
        let thumbTip = {
          x: knuckles.index.x + thumbInward,
          y: bar ? bar.y : knuckles.index.y + sample.h * 0.15
        };
        if (finger === "thumb" && !bar) thumbTip = { x: targetBox.x, y: targetBox.y };
        if (bar) {
          thumbTip.x = Math.max(bar.left + sample.w * 0.4, Math.min(bar.left + bar.w - sample.w * 0.4, thumbTip.x));
          thumbTip.y = bar.y;
        }
        const thumbBase = {
          x: knuckles.index.x + (side === "left" ? sample.w * 0.2 : -sample.w * 0.2),
          y: top + sample.h * 0.05
        };
        let marks = palm;
        const bend = (side === "left" ? 1 : -1) * Math.min(8, sample.w * 0.08);
        order.forEach(function (name) {
          if (name === finger) return;
          marks += fingerStroke(knuckles[name], tips[name], width, bend, false);
        });
        marks += fingerStroke(thumbBase, thumbTip, width * 1.35, (side === "left" ? 1 : -1) * 18, finger === "thumb");
        if (finger !== "thumb") marks += fingerStroke(knuckles[finger], tips[finger], width * 1.02, bend, true);
        const touch = finger === "thumb" ? thumbTip : tips[finger];
        marks += '<circle class="finger-tip" data-finger="' + finger + '" cx="' + touch.x.toFixed(1) + '" cy="' + touch.y.toFixed(1) + '" r="' + Math.max(8, width * 0.28).toFixed(1) + '" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="2"/>';
        const w = window.innerWidth;
        const h = window.innerHeight;
        hand.setAttribute("viewBox", "0 0 " + w + " " + h);
        hand.setAttribute("data-side", side);
        hand.setAttribute("data-finger", finger);
        hand.setAttribute("data-key", target.getAttribute("data-key") || "");
        hand.hidden = false;
        hand.style.width = w + "px";
        hand.style.height = h + "px";
        const parsed = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">' + marks + "</svg>", "image/svg+xml");
        while (hand.firstChild) hand.removeChild(hand.firstChild);
        const drawn = [];
        for (let i = 0; i < parsed.documentElement.childNodes.length; i += 1) drawn.push(parsed.documentElement.childNodes[i]);
        drawn.forEach(function (node) { hand.appendChild(document.importNode(node, true)); });
      }

      function placeHand() {
        const hand = document.getElementById("hand");
        if (!hand) return;
        const target = document.querySelector(".keyboard .key.next") || document.querySelector(".choice.next");
        if (!target) {
          hand.hidden = true;
          hand.removeAttribute("data-side");
          hand.removeAttribute("data-finger");
          return;
        }
        paintHoloHand(hand, target);
      }

      function measureReach() {
        const boy = document.getElementById("boy");
        const cast = document.getElementById("cast");
        const drone = document.getElementById("drone");
        const stageNode = document.getElementById("stage");
        if (!boy || !drone || !cast || !stageNode || !boy.offsetWidth || !drone.offsetWidth) return;
        const beat = stageNode.dataset.filmBeat || "";
        if (beat === "explode" || beat === "pop" || beat === "rebuild") return;
        const boyW = boy.offsetWidth;
        const castBox = cast.getBoundingClientRect();
        const droneBox = drone.getBoundingClientRect();
        if (droneBox.width < drone.offsetWidth * 0.75) return;
        const droneLeft = droneBox.left - castBox.left;
        const goal = Math.round(droneLeft - boyW - 16);
        if (goal > 40) stageNode.style.setProperty("--reach", goal + "px");
        const into = Math.round(droneLeft + droneBox.width / 2 - boyW / 2);
        stageNode.style.setProperty("--into", Math.max(goal + 8, into) + "px");
        stageNode.style.setProperty("--into-x", Math.max(0, into) + "px");
        stageNode.style.setProperty("--boy-w", Math.round(boyW) + "px");
      }

      function renderLine(line, keyIndex, hidden) {
        if (hidden) return '<p class="prompt hidden-line">Listen, then type. One item at a time. The line stays hidden until a mistake.</p>';
        const steps = api.flatten(line);
        const at = keyIndex < steps.length ? api.itemAtKey(line, keyIndex) : null;
        let html = '<p class="prompt" data-spec="' + esc(api.lineSpec(line)) + '">';
        let n = 0;
        line.forEach(function (tok) {
          const count = tok.t === "os" ? tok.n : tok.t === "word" ? tok.w.length : 1;
          const start = n;
          const end = n + count;
          const live = at && start < at.end && end > at.start ? " live" : "";
          if (tok.t === "space") {
            const cls = n < keyIndex ? "done" : n === keyIndex ? "now" : "";
            if (n === keyIndex) html += '<button type="button" class="chip now live" data-key=" ">space</button>';
            else html += '<span class="chip ' + cls + live + '">space</span>';
            n += 1;
            return;
          }
          if (tok.t === "key" && (tok.key === "Shift" || tok.key === "." || tok.key === "?")) {
            const cls = n < keyIndex ? "done" : n === keyIndex ? "now" : "";
            const label = tok.key === "Shift" ? "Shift" : tok.key;
            if (n === keyIndex) html += '<button type="button" class="chip now live" data-key="' + esc(tok.key) + '">' + esc(label) + "</button>";
            else html += '<span class="chip ' + cls + live + '">' + esc(label) + "</span>";
            n += 1;
            return;
          }
          const chars = tok.t === "sound" ? tok.key : tok.t === "os" ? tok.key.repeat(tok.n) : tok.t === "letter" ? tok.ch : tok.t === "word" ? tok.w : tok.key || "";
          html += '<span class="chunk' + live + '">';
          for (let i = 0; i < chars.length; i += 1) {
            const cls = n < keyIndex ? "done" : n === keyIndex ? "now" : "";
            const ch = chars.charAt(i);
            if (n === keyIndex) html += '<button type="button" class="ch now" data-key="' + esc(ch) + '">' + esc(ch) + "</button>";
            else html += '<span class="ch ' + cls + '">' + esc(ch) + "</span>";
            n += 1;
          }
          html += "</span>";
        });
        html += "</p>";
        return html;
      }

      function renderKeyboard(nextKey, showNext) {
        const rows = [
          ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
          ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
          ["z", "x", "c", "v", "b", "n", "m"]
        ];
        const finger = lesson.father ? String(lesson.father.finger || "").replace(" finger", "") : "";
        const demo = lesson.father ? lesson.father.demoKey : "";
        let html = '<div class="keyboard">';
        rows.forEach(function (row) {
          html += '<div class="row">';
          row.forEach(function (key) {
            const on = showNext && key === nextKey;
            const label = finger && key === demo && (state.phase === "father" || (api.stageOf(state) && api.stageOf(state).id === "meet")) ? "<small>" + esc(finger) + "</small>" : "";
            html += '<button type="button" class="key' + (on ? " next" : "") + '" data-key="' + key + '">' + key + label + "</button>";
          });
          html += "</div>";
        });
        const spaceOn = showNext && nextKey === " ";
        html += '<div class="row"><button type="button" class="key spacebar' + (spaceOn ? " next" : "") + '" data-key=" ">space</button></div>';
        if (nextKey === "Shift" || nextKey === "." || nextKey === "?") {
          const label = nextKey === "Shift" ? "Shift" : nextKey;
          html += '<div class="row"><button type="button" class="key next" data-key="' + esc(nextKey) + '">' + esc(label) + "</button></div>";
        }
        html += "</div>";
        return html;
      }

      function buildShell() {
        let shards = "";
        for (let i = 1; i <= 14; i += 1) shards += '<i class="shard s' + i + '"></i>';
        app.innerHTML = ''
          + '<div class="stage" id="stage">'
          + '<div class="stage-art" aria-hidden="true"><div class="drift" id="drift"></div></div>'
          + '<div class="film-layer" id="film" aria-hidden="true"><div class="flash"></div><video id="review-film" class="review-film" playsinline hidden></video></div>'
          + '<div class="cast" id="cast" aria-hidden="true">'
          + '<img id="boy" class="sprite sprite-boy" alt="">'
          + '<img id="dad" class="sprite sprite-dad" alt="" hidden>'
          + '<img id="drone" class="sprite sprite-drone" alt="">'
          + '<div id="core" class="sprite-core"></div>'
          + '<div class="beam"></div><div class="burst"></div>' + shards
          + "</div>"
          + '<p class="stage-banner" id="stage-banner" hidden></p>'
          + '<p class="film-caption" id="film-caption" hidden></p>'
          + '<div class="overlay"><header class="top" id="top"></header><div class="arena" id="arena"></div><div class="hud" id="hud"></div></div>'
          + "</div>";
        if (!document.getElementById("hand")) {
          const hand = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          hand.id = "hand";
          hand.setAttribute("class", "hand over-key");
          hand.setAttribute("aria-hidden", "true");
          hand.setAttribute("hidden", "");
          document.body.appendChild(hand);
          window.addEventListener("resize", placeHand);
        }
        built = true;

        ["boy", "drone"].forEach(function (id) {
          const el = document.getElementById(id);
          if (el) el.addEventListener("load", measureReach);
        });
      }

      function render() {
        if (!built) buildShell();
        syncProgress();
        const stage = api.stageOf(state) || api.STAGES[0];
        const father = state.phase === "father";
        const gate = state.phase === "gate";
        const film = state.phase === "film";
        const total = stage.kind === "picture" ? stage.pictures.length : stage.lines.length;
        const p = father || gate || film ? 0 : api.progressOf(state);
        const hidden = api.lineHidden(state);
        const keysOn = api.keyboardVisible(state);
        const stageEl = document.getElementById("stage");
        const top = document.getElementById("top");
        const arena = document.getElementById("arena");
        const hud = document.getElementById("hud");
        if (!stageEl || !top || !arena || !hud) return;
        const inside = insideVisual();
        stageEl.classList.toggle("picture-mode", !father && !film && stage.kind === "picture" && state.phase === "play");
        stageEl.classList.toggle("is-father", father);
        stageEl.classList.toggle("show-keys", keysOn);
        stageEl.classList.toggle("is-inside", inside);
        stageEl.classList.toggle("is-review", lesson.kind === "review");
        stageEl.dataset.filmBeat = film ? state.beat : "";
        measureReach();
        ["zap", "transfer", "inside", "explode", "pop", "rebuild"].forEach(function (beat) {
          stageEl.classList.toggle("film-" + beat, film && state.beat === beat);
        });
        stageEl.dataset.phase = state.phase;
        stageEl.dataset.stage = father ? "father" : gate ? "gate" : film ? "film" : stage.id;
        stageEl.dataset.fatherHeard = state.fatherHeard ? "yes" : "no";
        stageEl.dataset.music = musicStarted ? "on" : "off";
        stageEl.dataset.hidden = hidden ? "yes" : "no";
        stageEl.dataset.keyboard = keysOn ? "yes" : "no";
        stageEl.dataset.progress = String(p);
        stageEl.dataset.inside = inside ? "yes" : "no";
        stageEl.dataset.teacher = Gate.isTeacher(progress) ? "yes" : "no";
        stageEl.dataset.reached = String(Gate.reachedOf(progress, lesson.id));
        const speechNow = api.currentSpeech(state);
        if (speechNow && !hidden) stageEl.dataset.speech = speechNow.text;
        else delete stageEl.dataset.speech;
        stageEl.style.setProperty("--p", String(film || gate || father ? 0 : p));
        const jumpedBack = lastProgress >= 0 && p < lastProgress && !film;
        if (!film && p > lastProgress && lastProgress >= 0) {
          bounce = "walk";
          playVoice(assetUrl("sfx/step.mp3"));
        }
        if (!film) lastProgress = p;
        if (film && state.beat === "inside") lastProgress = 0;
        stageEl.classList.remove("shake");
        if (shake) {
          void stageEl.offsetWidth;
          stageEl.classList.add("shake");
        }
        setStageArt();
        const boy = document.getElementById("boy");
        const dad = document.getElementById("dad");
        const boyPose = film && state.beat === "explode" ? "lose" : film && (state.beat === "pop" || state.beat === "rebuild") ? "win" : pose.boy;
        setSrc(boy, spriteSrc("boy", boyPose || "idle"));
        setSrc(dad, spriteSrc("dad", pose.dad || "explain"));
        setSrc(document.getElementById("drone"), spriteSrc("drone", state.phase === "film" && state.beat === "zap" ? "angry" : pose.drone || "hover"));
        if (boy) boy.classList.toggle("reset", jumpedBack);
        if (dad) dad.hidden = !father;
        if (boy && bounce) {
          boy.classList.remove("tap", "step", "walk");
          void boy.offsetWidth;
          boy.classList.add(bounce);
          bounce = "";
        }
        const droneEl = document.getElementById("drone");
        if (droneEl && state.phase === "stage-clear") droneEl.classList.add("arrive");
        else if (droneEl) droneEl.classList.remove("arrive");
        const caption = document.getElementById("film-caption");
        if (caption) {
          caption.hidden = !film;
          caption.textContent = film ? reviewLineText(state.beat) : "";
        }
        window.requestAnimationFrame(function () {
          measureReach();
          placeHand();
        });

        const heard = !!state.fatherHeard;
        const replayIntro = heard;
        let topHtml = '<div class="titlebar"><p class="kicker">' + esc(lesson.title) + "</p></div>";
        topHtml += '<nav class="stages" aria-label="Replay a part">';
        if (lesson.kind === "review") topHtml += '<button type="button" class="stage-btn' + (film && state.film === "open" ? " on" : "") + '" data-zap="1"' + (replayIntro ? "" : " disabled") + ">Zap</button>";
        else topHtml += '<button type="button" class="stage-btn' + (father ? " on" : "") + '" data-father="1"' + (replayIntro ? "" : " disabled") + ">Father</button>";
        api.STAGES.forEach(function (item, index) {
          const on = !father && !gate && !film && index === state.stageIndex && state.phase !== "all-clear";
          const open = Gate.stageOpen(asTeacher(progress), lesson.id, index, heard);
          topHtml += '<button type="button" class="stage-btn' + (on ? " on" : "") + '" data-stage="' + index + '"' + (open ? "" : ' disabled title="Not yet"') + ">" + esc(item.name) + "</button>";
        });
        if (chrome.showIndex) topHtml += '<a class="stage-btn menu-link" href="index.html">' + esc(t("ui.index", "Index")) + "</a>";
        else topHtml += '<button type="button" class="stage-btn" id="leave-lesson">' + esc(t("ui.leave", "Leave")) + "</button>";
        topHtml += "</nav>";
        topHtml += teacherBar();
        topHtml += '<p class="banner">This is a test. Short o, sh, f, t, h, s, n, and r are phonetic recordings by margo_heston (Freesound, English Phonemes, 2013), license CC BY-NC 4.0. Fine for this test. Not cleared for the finished game.</p>';
        top.innerHTML = topHtml;

        let arenaHtml = "";
        if (!film && state.phase !== "all-clear" && stage.kind === "picture" && state.phase === "play") {
          const picture = stage.pictures[state.itemIndex];
          arenaHtml += '<button type="button" class="pic" id="pic-word">';
          arenaHtml += '<img src="' + esc(assetUrl(picture.file)) + '" data-fallbacks="' + esc(assetCandidates(picture.file).slice(1).join("|")) + '" alt="' + esc(picture.word) + '">';
          if (picture.placeholder) arenaHtml += '<span class="cap">Placeholder picture. The game had no picture for this word.</span>';
          arenaHtml += "</button>";
        }
        arena.innerHTML = arenaHtml;

        const where = '<p class="where">' + esc(stage.name) + " · " + Math.min(state.completed + (state.phase === "play" ? 1 : 0), total) + " of " + total + "</p>";
        let body = "";
        if (gate) {
          body += '<button type="button" class="start" id="start">' + (lesson.kind === "review" ? t("ui.startReview", "Start the review") : t("ui.startLesson", "Start the lesson")) + "</button>";
          body += '<p class="hint">' + esc(lesson.gateHint || "One tap starts the music.") + "</p>";
          if (filmOnly) body += '<p class="hint">This plays the review cinematic: zap, inside, explode, pop-out, and the drone back together.</p>';
        } else if (father) {
          body += '<div class="linebox father-box"><p class="father">' + esc(lesson.father.text) + "</p>";
          body += "<p class=\"hint\">The holographic hand types that key. The keyboard goes away when he finishes.</p></div>";
          body += renderKeyboard(lesson.father.demoKey || "", true);
        } else if (film) {
          body += '<p class="hint">' + esc(t("ui.watch", "Watch the drone.")) + "</p>";
        } else if (state.phase === "all-clear") {
          if (embed) tellParentDone();
          body += '<p class="done">' + esc(lesson.done) + "</p>";
          const next = OOCatalog.nextId(lesson.id);
          const nextOpen = !!(next && lessonIsOpen(next));
          if (!embed && chainPlay && nextOpen) body += '<p class="hint"><a class="stage-btn" href="play.html?id=' + next + '&chain=1">Next</a></p>';
          else if (!embed && next && !Gate.isChecked(progress, lesson.id) && !teacherOn()) body += '<p class="hint">' + esc(t("ui.teacherOpensNext", "You finished. Your teacher will open the next one.")) + "</p>";
          else if (!embed && next && teacherOn() && !Gate.isChecked(progress, lesson.id)) body += '<p class="hint">Tap I checked this to open the next one.</p>';
        } else if (stage.kind === "type") {
          const line = stage.lines[state.itemIndex];
          const steps = api.flatten(line);
          const nextKey = state.keyIndex < steps.length ? steps[state.keyIndex].key : "";
          body += '<div class="linebox">' + where;
          body += renderLine(line, state.phase === "stage-clear" ? steps.length : state.keyIndex, hidden);
          if (stage.hidden && state.challenge.revealed && state.phase === "play") {
            body += '<p class="hint">The exact line is on screen. A wrong key waits.</p>';
          }
          if (state.phase !== "stage-clear") {
            const part = api.currentSpeech(state);
            const url = part ? urlForSound(part) : "";
            if (url && !knownMissing(url)) body += '<button type="button" class="hear" id="hear">Hear it again</button>';
            else body += '<p class="hint">That recording is not in the folder yet. The line is on screen so you can still type it.</p>';
          }
          body += "</div>";
          if (state.phase === "stage-clear") {
            const nextName = state.stageIndex < api.STAGES.length - 1 ? api.STAGES[state.stageIndex + 1].name : (lesson.kind === "review" ? "the way out" : "the end");
            body += '<p class="hint">On to ' + esc(nextName) + ".</p>";
          } else if (keysOn) body += renderKeyboard(nextKey, true);
        } else if (state.phase === "stage-clear") {
          const nextName = state.stageIndex < api.STAGES.length - 1 ? api.STAGES[state.stageIndex + 1].name : (lesson.kind === "review" ? "the way out" : "the end");
          body += '<p class="hint">On to ' + esc(nextName) + ".</p>";
        } else {
          body += where;
          const picture = stage.pictures[state.itemIndex];
          body += '<p class="ask">' + esc((lesson.pictureAsk && lesson.pictureAsk[stage.ask]) || "Hear the word. Do not type the word.") + "</p>";
          const wordUrl = harperUrl(picture.word);
          if (!knownMissing(wordUrl)) body += '<button type="button" class="hear" id="hear">Hear the word</button>';
          body += '<div class="choices">';
          const answer = String(picture.answer || "");
          const lit = state.messageKind === "bad";
          api.pictureChoices(state).forEach(function (choice) {
            const on = lit && choice === answer;
            body += '<button type="button" class="choice o' + (on ? " next" : "") + '" data-key="' + esc(choice) + '">' + esc(choice) + "</button>";
          });
          body += '<button type="button" class="choice enter' + (lit && answer === "Enter" ? " next" : "") + '" data-key="Enter">Enter</button></div>';

        }
        if (state.message && state.message !== lesson.done) body += '<p class="msg ' + esc(state.messageKind) + '">' + esc(state.message) + "</p>";
        hud.innerHTML = body;
        shake = false;
        armAdvance();
        const startBtn = document.getElementById("start");
        if (startBtn) startBtn.addEventListener("click", startFromGate);
        app.querySelectorAll("button[data-father]").forEach(function (button) {
          button.addEventListener("click", goFather);
        });
        app.querySelectorAll("button[data-zap]").forEach(function (button) {
          button.addEventListener("click", goZap);
        });
        app.querySelectorAll("button[data-stage]").forEach(function (button) {
          button.addEventListener("click", function () { goStage(Number(button.getAttribute("data-stage"))); });
        });
        const teacherOpen = document.getElementById("teacher-open");
        if (teacherOpen) teacherOpen.addEventListener("click", function () {
          if (externalTeacher()) {
            callTeacher("open");
            teacherNote = "";
            render();
            return;
          }
          passOpen = true;
          teacherNote = "";
          render();
          const input = document.getElementById("teacher-pass");
          if (input) input.focus();
        });
        const teacherCancel = document.getElementById("teacher-cancel");
        if (teacherCancel) teacherCancel.addEventListener("click", function () {
          passOpen = false;
          teacherNote = "";
          render();
        });
        const teacherForm = document.getElementById("teacher-form");
        if (teacherForm) teacherForm.addEventListener("submit", function (event) {
          event.preventDefault();
          const input = document.getElementById("teacher-pass");
          const result = Gate.login(progress, input ? input.value : "");
          if (!result.ok) {
            teacherNote = "That is not the teacher password.";
            render();
            const again = document.getElementById("teacher-pass");
            if (again) again.focus();
            return;
          }
          progress = result.progress;
          saveProgress();
          passOpen = false;
          teacherNote = "";
          render();
        });
        const teacherOff = document.getElementById("teacher-off");
        if (teacherOff) teacherOff.addEventListener("click", function () {
          callTeacher("off");
          progress = Gate.logout(progress);
          saveProgress();
          teacherNote = "";
          render();
        });
        const skipBtn = document.getElementById("skip-stage");
        if (skipBtn) skipBtn.addEventListener("click", skipThisPart);
        const repeatBtn = document.getElementById("repeat-lesson");
        if (repeatBtn) repeatBtn.addEventListener("click", repeatThisLesson);
        const checkBtn = document.getElementById("check-lesson");
        if (checkBtn) checkBtn.addEventListener("click", checkThisLesson);
        const jump = document.getElementById("jump-lesson");
        if (jump) jump.addEventListener("change", function () {
          const id = jump.value;
          if (!id || id === lesson.id || !teacherOn()) return;
          const extra = (chainPlay ? "&chain=1" : "") + (embed ? "&embed=1" : "") + (lang && lang !== "en" ? "&lang=" + encodeURIComponent(lang) : "");
          window.location.href = "play.html?id=" + id + extra;
        });
        app.querySelectorAll("button[data-key]").forEach(function (button) {
          button.addEventListener("click", function () {
            const key = stripIsolates(button.getAttribute("data-key") || "");
            const caption = button.getAttribute("data-caption");
            if (caption != null && captionMatchesKeys(caption, key)) press(key);
            else if (caption == null) press(key);
          });
        });
        const hear = document.getElementById("hear");
        if (hear) hear.addEventListener("click", function () { wakeStage(); hearCurrent(); });
        const pic = document.getElementById("pic-word");
        if (pic) pic.addEventListener("click", function () { wakeStage(); hearCurrent(); });
        const leave = document.getElementById("leave-lesson");
        if (leave) leave.addEventListener("click", leaveLesson);
        app.querySelectorAll("img[data-fallbacks]").forEach(function (img) {
          img.addEventListener("error", function () {
            const rest = (img.getAttribute("data-fallbacks") || "").split("|").filter(Boolean);
            if (!rest.length) return;
            img.src = rest[0];
            img.setAttribute("data-fallbacks", rest.slice(1).join("|"));
          });
        });
        if (!film) hideReviewClip();
      }

      document.addEventListener("keydown", function (event) {
        if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
        const tag = event.target && event.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        let key = "";
        if (event.key === "Enter") key = "Enter";
        else if (event.key === " ") key = " ";
        else if (event.key === "?" || event.key === ".") key = event.key;
        else if (event.key === "Shift") key = "Shift";
        else if (event.key && event.key.length === 1 && /[a-zA-Z]/.test(event.key)) key = event.key.toLowerCase();
        else return;
        event.preventDefault();
        press(key);
      });

      buildShell();
      render();
      fetch(OSLO + "harper/manifest.json", { cache: "no-store" }).then(function (response) {
        if (!response.ok) return null;
        return response.json();
      }).then(function (data) {
        manifest = data;
        const urls = [];
        function addProbe(raw) {
          const item = assetUrl(raw);
          if (item && urls.indexOf(item) < 0) urls.push(item);
        }
        if (manifest && Array.isArray(manifest.clips)) {
          manifest.clips.forEach(function (clip) { addProbe(lesson.harperBase + clip.file); });
        }
        Object.keys(lesson.phonetic || {}).forEach(function (key) {
          if (lesson.phonetic[key].url) addProbe(lesson.phonetic[key].url);
        });
        if (lesson.father && lesson.father.url) addProbe(lesson.father.url);
        return Promise.all(urls.map(function (url) {
          return fetch(url, { method: "HEAD", cache: "no-store" }).then(function (response) {
            if (response.ok) have[url] = true;
            else have[url] = false;
          }).catch(function () {});
        }));
      }).then(function () { render(); }).catch(function () { render(); });
    }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  if (typeof window !== "undefined") {
    window.OOAsset = {
      assetUrl: assetUrl,
      assetCandidates: assetCandidates,
      resolveVoiceUrl: resolveVoiceUrl,
      setVoiceMap: setVoiceMap,
      stripIsolates: stripIsolates,
      captionMatchesKeys: captionMatchesKeys,
      showUi: showUi,
      filterUi: filterUi
    };
    window.OOEmbed = { postToParent: postToParent, chromeFor: chromeFor, shellTeacher: shellTeacher };
    window.OOLessonsBoot = boot;
  }
})();
