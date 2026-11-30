/* Lesson 20 try page. Logic is pure so test/logic.test.mjs can run it.
   Speech is one item at a time. A line is never queued or played straight through. */
(function () {
  const FATHER_LINE = "For the O key, use your right ring finger.";
  const RESETS = 3;
  const PHON = {
    f: "sounds/01-f.mp3",
    t: "sounds/03-t.mp3",
    h: "sounds/06-h.mp3",
    s: "sounds/08-s.mp3",
    n: "sounds/12-n.mp3",
    r: "sounds/13-r.mp3",
    o: "sounds/20-short-o.mp3",
    sh: "sounds/18-sh.mp3"
  };

  function o() { return { t: "o" }; }
  function os(n) { return { t: "os", n: n }; }
  function sp() { return { t: "space" }; }
  function letter(ch, id, text) { return { t: "letter", ch: ch, id: id, text: text }; }
  function word(w, sh) { return { t: "word", w: w, sh: !!sh }; }

  const J = letter("j", "letter-j", "the letter J");
  const D = letter("d", "letter-d", "the letter D");

  const MEET = [
    [o()],
    [os(3), sp(), o()],
    [o(), sp(), o(), sp(), o(), sp(), o()],
    [os(2), sp(), os(2), sp(), o()],
    [o(), sp(), sp(), o(), sp(), os(3)]
  ];

  const PRACTICE = [
    [o(), sp(), word("hot"), sp(), J, sp(), word("jot"), sp(), D, sp(), word("dot"), sp(), word("not"), sp(), word("rot")],
    [o(), sp(), word("not"), sp(), word("dot"), sp(), word("hot"), sp(), o(), sp(), word("jot"), sp(), o(), sp(), word("nod")],
    [word("hot"), sp(), word("not"), sp(), word("dot"), sp(), word("jot"), sp(), word("rot"), sp(), word("nod"), sp(), o()],
    [o(), sp(), word("shot", true), sp(), o(), sp(), word("hot"), sp(), word("not"), sp(), word("dot"), sp(), word("rot")],
    [J, sp(), word("jot"), sp(), D, sp(), word("dot"), sp(), o(), sp(), word("odd"), sp(), word("off"), sp(), word("on")]
  ];

  const CHALLENGE = [
    [o(), sp(), word("hot"), sp(), word("not")],
    [word("hot"), sp(), word("dot"), sp(), word("jot")],
    [o(), sp(), word("dot"), sp(), word("hot")]
  ];

  function pic(wordName, answer, file, placeholder) {
    return { word: wordName, answer: answer, file: file, placeholder: !!placeholder };
  }

  const PICTURES_BEGIN = [
    pic("ox", "o", "pictures/ox.webp", false),
    pic("fish", "Enter", "pictures/fish.webp", false),
    pic("otter", "o", "pictures/otter.svg", true),
    pic("sun", "Enter", "pictures/sun.webp", false),
    pic("octopus", "o", "pictures/octopus.webp", false),
    pic("cat", "Enter", "pictures/cat.svg", true),
    pic("on", "o", "pictures/on.svg", true),
    pic("dog", "Enter", "pictures/dog.svg", true)
  ];

  const PICTURES_END = [
    pic("cat", "Enter", "pictures/cat.svg", true),
    pic("fish", "Enter", "pictures/fish.webp", false),
    pic("sun", "Enter", "pictures/sun.webp", false),
    pic("dog", "Enter", "pictures/dog.svg", true),
    pic("hat", "Enter", "pictures/hat.webp", false),
    pic("net", "Enter", "pictures/net.webp", false),
    pic("leaf", "Enter", "pictures/leaf.webp", false),
    pic("foot", "Enter", "pictures/foot.webp", false)
  ];

  const STAGES = [
    { id: "meet", name: "Meet the key", kind: "type", pushback: true, lines: MEET },
    { id: "practice", name: "Practice", kind: "type", pushback: false, lines: PRACTICE },
    { id: "begin", name: "Pictures begin", kind: "picture", pictures: PICTURES_BEGIN, ask: "begin" },
    { id: "end", name: "Pictures end", kind: "picture", pictures: PICTURES_END, ask: "end" },
    { id: "challenge", name: "Challenge", kind: "type", pushback: false, hidden: true, lines: CHALLENGE }
  ];

  function tokenText(tok) {
    if (tok.t === "space") return "␣";
    if (tok.t === "o") return "o";
    if (tok.t === "os") return "o".repeat(tok.n);
    if (tok.t === "letter") return tok.ch;
    if (tok.t === "word") return tok.w;
    return "";
  }

  function lineSpec(line) {
    return line.map(tokenText).join(" ");
  }

  function flatten(line) {
    const steps = [];
    line.forEach(function (tok) {
      if (tok.t === "space") steps.push({ key: " ", tok: tok, i: 0 });
      else if (tok.t === "o") steps.push({ key: "o", tok: tok, i: 0 });
      else if (tok.t === "os") {
        for (let i = 0; i < tok.n; i++) steps.push({ key: "o", tok: tok, i: i });
      } else if (tok.t === "letter") steps.push({ key: tok.ch, tok: tok, i: 0 });
      else if (tok.t === "word") {
        for (let i = 0; i < tok.w.length; i++) steps.push({ key: tok.w[i], tok: tok, i: i });
      }
    });
    return steps;
  }

  function partForToken(tok, index) {
    if (tok.t === "space") return { kind: "harper", id: "space", text: "space" };
    if (tok.t === "o" || tok.t === "os") return { kind: "phonetic", url: PHON.o, text: "[short o]" };
    if (tok.t === "letter") return { kind: "harper", id: tok.id, text: tok.text };
    if (tok.t === "word") return { kind: "harper", id: tok.w, text: tok.w };
    return { kind: "none", text: "", index: index };
  }

  /* One spoken item is one isolated sound, one "space", one "the letter X", or one whole word.
     A run of o's is one sound per key. A word is one clip, then its letters. */
  function spokenItems(line) {
    const items = [];
    line.forEach(function (tok) {
      if (tok.t === "os") {
        for (let i = 0; i < tok.n; i++) items.push({ part: partForToken(tok, i), keys: 1 });
      } else if (tok.t === "word") {
        items.push({ part: partForToken(tok, 0), keys: tok.w.length });
      } else {
        items.push({ part: partForToken(tok, 0), keys: 1 });
      }
    });
    return items;
  }

  function spokenParts(line) {
    return spokenItems(line).map(function (item) { return item.part; });
  }

  function itemAtKey(line, keyIndex) {
    const items = spokenItems(line);
    let cursor = 0;
    for (let i = 0; i < items.length; i++) {
      const end = cursor + items[i].keys;
      if (keyIndex < end) return { index: i, item: items[i], start: cursor, end: end };
      cursor = end;
    }
    return null;
  }

  function soundForStep(step) {
    const tok = step.tok;
    if (tok.t === "space") return { kind: "harper", id: "space", text: "space" };
    if (tok.t === "o" || tok.t === "os") return { kind: "phonetic", url: PHON.o, text: "[short o]" };
    if (tok.t === "letter") return { kind: "harper", id: tok.id, text: tok.text };
    if (tok.t === "word") {
      if (tok.sh && step.i === 0) return { kind: "none", reason: "sh-wait", text: "s of sh" };
      if (tok.sh && step.i === 1) return { kind: "phonetic", url: PHON.sh, text: "[sh]" };
      if (step.key === "j" || step.key === "d") return { kind: "in-word", id: tok.w, text: tok.w };
      const url = PHON[step.key];
      if (!url) return { kind: "none", reason: "no-approved-sound", text: step.key };
      return { kind: "phonetic", url: url, text: step.key };
    }
    return { kind: "none", reason: "unknown", text: "" };
  }

  function freshChallenge() {
    return { revealed: false, mistakeResets: 0, soft: false };
  }

  function newState(stageIndex) {
    return {
      stageIndex: stageIndex,
      itemIndex: 0,
      keyIndex: 0,
      completed: 0,
      challenge: freshChallenge(),
      phase: "play",
      message: "",
      messageKind: ""
    };
  }

  function stageOf(state) {
    return STAGES[state.stageIndex];
  }

  function itemCount(stage) {
    return stage.kind === "picture" ? stage.pictures.length : stage.lines.length;
  }

  function progressOf(state) {
    const stage = stageOf(state);
    const total = itemCount(stage);
    if (state.phase === "stage-clear" || state.phase === "all-clear") return 1;
    return total ? state.completed / total : 0;
  }

  function lineHidden(state) {
    const stage = stageOf(state);
    return !!(stage.hidden && state.phase === "play" && !state.challenge.revealed);
  }

  function currentSpeech(state) {
    if (!state || state.phase !== "play") return null;
    const stage = stageOf(state);
    if (stage.kind === "picture") {
      const picture = stage.pictures[state.itemIndex];
      if (!picture) return null;
      return { kind: "harper", id: picture.word, text: picture.word };
    }
    const line = stage.lines[state.itemIndex];
    if (!line) return null;
    const at = itemAtKey(line, state.keyIndex);
    return at ? at.item.part : null;
  }

  function applyKey(state, key) {
    if (!state || state.phase !== "play") return { state: state, effects: [] };
    const stage = stageOf(state);
    if (stage.kind === "picture") return applyPicture(state, stage, key);
    return applyType(state, stage, key);
  }

  function applyType(state, stage, key) {
    const line = stage.lines[state.itemIndex];
    const steps = flatten(line);
    const expect = steps[state.keyIndex].key;
    if (key !== expect) return wrongType(state, stage);
    const step = steps[state.keyIndex];
    const sound = soundForStep(step);
    const effects = [];
    if (sound.kind === "phonetic" || sound.kind === "harper") effects.push({ type: "key-sound", sound: sound });
    let message = "";
    let messageKind = "";
    if (sound.reason === "sh-wait") {
      message = "s then h is one /sh/ sound. It plays when you press h.";
      messageKind = "info";
    }
    const keyIndex = state.keyIndex + 1;
    if (keyIndex < steps.length) {
      const before = itemAtKey(line, state.keyIndex);
      const after = itemAtKey(line, keyIndex);
      if (before && after && before.index !== after.index) effects.push({ type: "hear-item" });
      effects.push({ type: "pose", boy: "type", drone: "hover" });
      return {
        state: Object.assign({}, state, { keyIndex: keyIndex, message: message, messageKind: messageKind }),
        effects: effects
      };
    }
    const completed = state.completed + 1;
    effects.push({ type: "pose", boy: "happy", drone: "hurt" });
    if (state.itemIndex + 1 >= stage.lines.length) {
      return {
        state: Object.assign({}, state, {
          keyIndex: keyIndex,
          completed: completed,
          phase: "stage-clear",
          message: stage.name + " is done.",
          messageKind: "good"
        }),
        effects: effects
      };
    }
    effects.push({ type: "hear-item" });
    return {
      state: Object.assign({}, state, {
        keyIndex: 0,
        itemIndex: state.itemIndex + 1,
        completed: completed,
        challenge: freshChallenge(),
        message: "Line done.",
        messageKind: "good"
      }),
      effects: effects
    };
  }

  function wrongType(state, stage) {
    if (stage.pushback) {
      return {
        state: Object.assign({}, state, {
          itemIndex: 0,
          keyIndex: 0,
          completed: 0,
          message: "Wrong key. Back to the start of Meet the key.",
          messageKind: "bad"
        }),
        effects: [
          { type: "shake" },
          { type: "pose", boy: "lose", drone: "angry" },
          { type: "hear-item" }
        ]
      };
    }
    if (stage.hidden && !state.challenge.soft) {
      const ch = {
        revealed: true,
        mistakeResets: state.challenge.mistakeResets + 1,
        soft: state.challenge.mistakeResets + 1 >= RESETS
      };
      const message = ch.soft
        ? "Here is the exact line. A wrong key now waits until the right one."
        : "Wrong key. Here is the exact line. Listen to this item, then try again.";
      return {
        state: Object.assign({}, state, {
          challenge: ch,
          keyIndex: 0,
          message: message,
          messageKind: "bad"
        }),
        effects: [
          { type: "shake" },
          { type: "pose", boy: "lose", drone: "angry" },
          { type: "replay-item" }
        ]
      };
    }
    return {
      state: Object.assign({}, state, {
        message: "Wrong key. It waits. Press the right key.",
        messageKind: "bad"
      }),
      effects: [
        { type: "shake" },
        { type: "pose", boy: "lose", drone: "angry" },
        { type: "replay-item" }
      ]
    };
  }

  function applyPicture(state, stage, key) {
    const picture = stage.pictures[state.itemIndex];
    if (key !== picture.answer) {
      let message = "Wrong key. It waits. Press the right key.";
      if (key === " ") message = "Space is not the answer. Press o, or press Enter.";
      else if (key === "Enter") message = "Not Enter for this picture. Press o.";
      else if (key === "o") message = "Not o for this picture. Press Enter.";
      return {
        state: Object.assign({}, state, { message: message, messageKind: "bad" }),
        effects: [
          { type: "shake" },
          { type: "pose", boy: "lose", drone: "angry" },
          { type: "replay-item" }
        ]
      };
    }
    const completed = state.completed + 1;
    const effects = [{ type: "pose", boy: "happy", drone: "hurt" }];
    if (state.itemIndex + 1 >= stage.pictures.length) {
      return {
        state: Object.assign({}, state, {
          completed: completed,
          phase: "stage-clear",
          message: stage.name + " is done.",
          messageKind: "good"
        }),
        effects: effects
      };
    }
    effects.push({ type: "hear-item" });
    return {
      state: Object.assign({}, state, {
        completed: completed,
        itemIndex: state.itemIndex + 1,
        message: "",
        messageKind: "good"
      }),
      effects: effects
    };
  }

  function nextStage(state) {
    if (state.stageIndex >= STAGES.length - 1) {
      return Object.assign({}, state, {
        phase: "all-clear",
        message: "Lesson 20 is done.",
        messageKind: "good"
      });
    }
    return newState(state.stageIndex + 1);
  }

  const Oslo = {
    FATHER_LINE: FATHER_LINE,
    RESETS: RESETS,
    PHON: PHON,
    STAGES: STAGES,
    PICTURES_BEGIN: PICTURES_BEGIN,
    PICTURES_END: PICTURES_END,
    lineSpec: lineSpec,
    flatten: flatten,
    spokenItems: spokenItems,
    spokenParts: spokenParts,
    itemAtKey: itemAtKey,
    currentSpeech: currentSpeech,
    soundForStep: soundForStep,
    newState: newState,
    applyKey: applyKey,
    nextStage: nextStage,
    progressOf: progressOf,
    lineHidden: lineHidden,
    stageOf: stageOf
  };

  if (typeof window !== "undefined") window.Oslo = Oslo;
  if (typeof document !== "undefined") boot();

  function boot() {
    const app = document.getElementById("app");
    let state = newState(0);
    let pose = { boy: "idle", drone: "hover" };
    let shake = false;
    let manifest = null;
    let manifestSource = "page copy";
    const have = Object.create(null);
    let lineToken = 0;
    let lineAudio = null;
    let keyAudio = null;
    let poseTimer = 0;

    function esc(s) {
      return String(s).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    function clipById(id) {
      if (!manifest) return null;
      for (let i = 0; i < manifest.clips.length; i++) {
        if (manifest.clips[i].id === id) return manifest.clips[i];
      }
      return null;
    }

    function urlForSound(sound) {
      if (!sound) return "";
      if (sound.kind === "phonetic") return sound.url;
      if (sound.kind === "harper") {
        const clip = clipById(sound.id);
        return clip ? "harper/" + clip.file : "";
      }
      return "";
    }

    function knownMissing(url) {
      return url && have[url] === false;
    }

    function stopLine() {
      lineToken += 1;
      if (lineAudio) {
        lineAudio.pause();
        lineAudio = null;
      }
    }

    function stopKey() {
      if (keyAudio) {
        keyAudio.pause();
        keyAudio = null;
      }
    }

    function playUrl(url, which) {
      return new Promise(function (resolve) {
        if (!url || knownMissing(url)) {
          resolve("missing");
          return;
        }
        const audio = new Audio(url);
        audio.setAttribute("playsinline", "");
        if (which === "line") lineAudio = audio;
        else keyAudio = audio;
        let settled = false;
        function finish(v) {
          if (settled) return;
          settled = true;
          if (v === "ok") have[url] = true;
          if (v === "missing" && have[url] !== true) have[url] = false;
          if (v === "missing" && have[url] === true) v = "error";
          resolve(v);
        }
        audio.addEventListener("ended", function () { finish("ok"); });
        audio.addEventListener("error", function () { finish("missing"); });
        const started = audio.play();
        if (started && started.catch) started.catch(function () { finish("blocked"); });
      });
    }

    function hiddenNow() {
      return lineHidden(state);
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
          const name = part.kind === "harper"
            ? ((clipById(part.id) ? clipById(part.id).file : part.id) + ' ("' + part.text + '")')
            : part.text;
          state = Object.assign({}, state, {
            message: hiddenNow()
              ? "That recording is not in the folder yet."
              : "Not recorded yet: " + name + ".",
            messageKind: "info"
          });
          render();
        }
      });
    }

    function hearCurrent() {
      stopLine();
      const part = currentSpeech(state);
      if (!part) return;
      playOne(part);
    }

    function playKeySound(sound) {
      if (!sound || (sound.kind !== "phonetic" && sound.kind !== "harper")) return null;
      const url = urlForSound(sound);
      if (!url || knownMissing(url)) {
        if (!hiddenNow() && sound.kind === "harper") {
          const clip = clipById(sound.id);
          state = Object.assign({}, state, {
            message: 'No recording yet for "' + sound.text + '"' + (clip ? " (" + clip.file + ")." : "."),
            messageKind: "info"
          });
        }
        return null;
      }
      stopKey();
      return playUrl(url, "key").then(function (result) {
        if (result === "missing" && !hiddenNow()) {
          state = Object.assign({}, state, {
            message: 'No recording yet for "' + sound.text + '".',
            messageKind: "info"
          });
          render();
        }
        return result;
      });
    }

    function setPose(boy, drone) {
      pose = { boy: boy, drone: drone };
      window.clearTimeout(poseTimer);
      if (state.phase === "all-clear") return;
      if (boy === "idle" && drone === "hover") return;
      poseTimer = window.setTimeout(function () {
        if (state.phase === "all-clear") return;
        pose = { boy: "idle", drone: "hover" };
        render();
      }, 700);
    }

    function handleEffects(effects) {
      const token = lineToken;
      let hear = false;
      let sound = null;
      effects.forEach(function (effect) {
        if (effect.type === "shake") shake = true;
        if (effect.type === "pose") setPose(effect.boy, effect.drone);
        if (effect.type === "key-sound") sound = effect.sound;
        if (effect.type === "hear-item" || effect.type === "replay-item") hear = true;
      });
      const pending = sound ? playKeySound(sound) : null;
      if (!hear) return;
      if (!pending) {
        hearCurrent();
        return;
      }
      pending.then(function () {
        if (token !== lineToken) return;
        hearCurrent();
      });
    }

    function wakeStage() {
      const video = document.querySelector(".stage-video");
      if (!video || !video.paused) return;
      const started = video.play();
      if (started && started.catch) started.catch(function () {});
    }

    function press(key) {
      wakeStage();
      stopLine();
      stopKey();
      const out = applyKey(state, key);
      state = out.state;
      if (state.phase === "all-clear") pose = { boy: "win", drone: "hurt" };
      handleEffects(out.effects || []);
      render();
    }

    function goStage(index) {
      wakeStage();
      stopLine();
      stopKey();
      state = newState(index);
      pose = { boy: "idle", drone: "hover" };
      render();
      hearCurrent();
    }

    function goNext() {
      wakeStage();
      stopLine();
      stopKey();
      const wasLast = state.stageIndex >= STAGES.length - 1;
      state = nextStage(state);
      pose = wasLast ? { boy: "win", drone: "hurt" } : { boy: "idle", drone: "hover" };
      render();
      if (!wasLast) hearCurrent();
    }

    function renderLine(line, keyIndex, hidden) {
      if (hidden) {
        return '<p class="prompt hidden-line">Listen, then type. One item at a time. The line stays hidden until a mistake.</p>';
      }
      const steps = flatten(line);
      const at = keyIndex < steps.length ? itemAtKey(line, keyIndex) : null;
      let html = '<p class="prompt" data-spec="' + esc(lineSpec(line)) + '">';
      let n = 0;
      line.forEach(function (tok) {
        const count = tok.t === "os" ? tok.n : tok.t === "word" ? tok.w.length : 1;
        const start = n;
        const end = n + count;
        const live = at && start < at.end && end > at.start ? " live" : "";
        if (tok.t === "space") {
          const cls = n < keyIndex ? "done" : n === keyIndex ? "now" : "";
          html += '<span class="chip ' + cls + live + '">space</span>';
          n += 1;
          return;
        }
        const chars = tokenText(tok);
        html += '<span class="chunk' + live + '">';
        for (let i = 0; i < chars.length; i++) {
          const cls = n < keyIndex ? "done" : n === keyIndex ? "now" : "";
          html += '<span class="ch ' + cls + '">' + esc(chars[i]) + "</span>";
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
      let html = '<div class="keyboard">';
      rows.forEach(function (row) {
        html += '<div class="row">';
        row.forEach(function (key) {
          const on = showNext && key === nextKey;
          const finger = key === "o" && stageOf(state).id === "meet" ? '<small>right ring</small>' : "";
          html += '<button type="button" class="key' + (on ? " next" : "") + '" data-key="' + key + '">' + key + finger + "</button>";
        });
        html += "</div>";
      });
      const spaceOn = showNext && nextKey === " ";
      html += '<div class="row"><button type="button" class="key spacebar' + (spaceOn ? " next" : "") + '" data-key=" ">space</button></div>';
      html += "</div>";
      return html;
    }

    function spriteSrc(who, name) {
      return "sprites/" + who + "-stage-" + name + ".webp";
    }

    function setSrc(img, src) {
      if (!img) return;
      if (img.getAttribute("src") !== src) img.setAttribute("src", src);
    }

    function buildShell() {
      app.innerHTML = ''
        + '<div class="stage" id="stage">'
        + '<div class="stage-art" aria-hidden="true"><div class="drift" id="drift"></div></div>'
        + '<header class="top" id="top"></header>'
        + '<div class="arena" id="arena"></div>'
        + '<div class="cast" id="cast" aria-hidden="true">'
        + '<img id="boy" class="sprite sprite-boy" alt="">'
        + '<img id="drone" class="sprite sprite-drone" alt="">'
        + '</div>'
        + '<div class="hud" id="hud"></div>'
        + '</div>';
      const drift = document.getElementById("drift");
      const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduce) {
        const video = document.createElement("video");
        video.className = "stage-video";
        video.muted = true;
        video.defaultMuted = true;
        video.loop = true;
        video.autoplay = true;
        video.playsInline = true;
        video.setAttribute("playsinline", "");
        video.poster = "stages/L20-oslo.webp";
        video.src = "stages/L20-oslo-loop.mp4";
        video.addEventListener("playing", function () { video.classList.add("is-on"); });
        video.addEventListener("error", function () { video.remove(); });
        drift.appendChild(video);
        const started = video.play();
        if (started && started.catch) started.catch(function () {});
      }
    }

    function render() {
      const stage = stageOf(state);
      const total = stage.kind === "picture" ? stage.pictures.length : stage.lines.length;
      const p = progressOf(state);
      const hidden = lineHidden(state);
      const stageEl = document.getElementById("stage");
      const top = document.getElementById("top");
      const arena = document.getElementById("arena");
      const hud = document.getElementById("hud");
      if (!stageEl || !top || !arena || !hud) return;

      document.body.classList.toggle("picture-mode", stage.kind === "picture" && state.phase === "play");
      stageEl.dataset.phase = state.phase;
      stageEl.dataset.stage = stage.id;
      stageEl.dataset.hidden = hidden ? "yes" : "no";
      stageEl.dataset.progress = String(p);
      stageEl.dataset.item = String(state.itemIndex);
      stageEl.dataset.key = String(state.keyIndex);
      const speech = currentSpeech(state);
      if (speech && !hidden) stageEl.dataset.speech = speech.text;
      else delete stageEl.dataset.speech;
      stageEl.style.setProperty("--p", String(p));
      stageEl.classList.remove("shake");
      if (shake) {
        void stageEl.offsetWidth;
        stageEl.classList.add("shake");
      }

      setSrc(document.getElementById("boy"), spriteSrc("boy", pose.boy));
      setSrc(document.getElementById("drone"), spriteSrc("drone", pose.drone));

      let topHtml = '<div class="titlebar"><p class="kicker">Lesson 20 · Oslo · Otto · short o as in hot</p></div>';
      topHtml += '<nav class="stages">';
      STAGES.forEach(function (item, index) {
        topHtml += '<button type="button" class="stage-btn' + (index === state.stageIndex ? " on" : "") + '" data-stage="' + index + '">' + esc(item.name) + "</button>";
      });
      topHtml += "</nav>";
      if (stage.id === "meet" && state.phase !== "all-clear") {
        topHtml += '<p class="father">' + esc(FATHER_LINE) + ' <span>Shown as text. No father recording of this sentence was available.</span></p>';
      }
      top.innerHTML = topHtml;

      let arenaHtml = "";
      if (state.phase !== "all-clear" && stage.kind === "picture" && state.phase === "play") {
        const picture = stage.pictures[state.itemIndex];
        arenaHtml += '<div class="pic">';
        arenaHtml += '<img src="' + esc(picture.file) + '" alt="' + esc(picture.word) + '">';
        if (picture.placeholder) arenaHtml += '<p class="cap">Placeholder picture. The game had no picture for this word.</p>';
        const wordUrl = "harper/" + (clipById(picture.word) ? clipById(picture.word).file : picture.word + ".mp3");
        if (have[wordUrl] === false) {
          arenaHtml += '<p class="cap">Harper file missing, so the word is written: ' + esc(picture.word) + "</p>";
        }
        arenaHtml += "</div>";
      }
      arena.innerHTML = arenaHtml;

      const where = '<p class="where">' + esc(stage.name) + " · " + Math.min(state.completed + (state.phase === "play" ? 1 : 0), total) + " of " + total + "</p>";
      let body = "";

      if (state.phase === "all-clear") {
        body += '<p class="done">Lesson 20 is done. You can tap a stage name to try it again.</p>';
      } else if (stage.kind === "type") {
        const line = stage.lines[state.itemIndex];
        const steps = flatten(line);
        const nextKey = state.keyIndex < steps.length ? steps[state.keyIndex].key : "";
        body += '<div class="linebox">';
        body += where;
        body += renderLine(line, state.phase === "stage-clear" ? steps.length : state.keyIndex, hidden);
        if (stage.hidden && state.challenge.revealed && state.phase === "play") {
          const left = Math.max(0, RESETS - state.challenge.mistakeResets);
          body += '<p class="hint">The exact line is on screen. Full tries that start this line over: ' + left + " left.</p>";
        }
        if (state.phase !== "stage-clear") {
          const part = currentSpeech(state);
          const url = part ? urlForSound(part) : "";
          if (url && have[url] !== false) body += '<button type="button" class="hear" id="hear">Hear it again</button>';
          else body += '<p class="hint">That recording is not in the folder yet. The line is on screen so you can still type it.</p>';
        }
        body += "</div>";
        if (state.phase === "stage-clear") {
          const nextName = state.stageIndex < STAGES.length - 1 ? STAGES[state.stageIndex + 1].name : "";
          body += '<button type="button" class="next" id="next">' + (nextName ? "Next: " + esc(nextName) : "Finish") + "</button>";
        } else {
          body += renderKeyboard(nextKey, !hidden && state.phase === "play");
        }
      } else if (state.phase === "stage-clear") {
        const nextName = state.stageIndex < STAGES.length - 1 ? STAGES[state.stageIndex + 1].name : "";
        body += '<button type="button" class="next" id="next">' + (nextName ? "Next: " + esc(nextName) : "Finish") + "</button>";
      } else {
        body += where;
        const picture = stage.pictures[state.itemIndex];
        if (stage.ask === "begin") {
          body += '<p class="ask">Hear the word. Do not type the word. If it begins with short o, press o. If it does not, press Enter.</p>';
        } else {
          body += '<p class="endnote">Short o does not end these words, so every answer is Enter.</p>';
          body += '<p class="ask">Hear the word. Do not type the word. hot, pot, and dot are not used. They end with t.</p>';
        }
        const wordUrl = "harper/" + (clipById(picture.word) ? clipById(picture.word).file : picture.word + ".mp3");
        if (have[wordUrl] !== false) body += '<button type="button" class="hear" id="hear">Hear the word</button>';
        body += '<div class="choices">';
        body += '<button type="button" class="choice o" data-key="o">o</button>';
        body += '<button type="button" class="choice enter" data-key="Enter">Enter</button>';
        body += "</div>";
      }

      if (state.message) body += '<p class="msg ' + esc(state.messageKind) + '">' + esc(state.message) + "</p>";
      body += '<p class="banner">Test only. Short o, sh, f, t, h, s, n, and r are phonetic recordings by margo_heston (Freesound, English Phonemes, 2013), license CC BY-NC 4.0. Fine for this test. Not cleared for the game.</p>';
      body += '<p class="manifest">Voice list: harper/manifest.json (' + esc(manifestSource) + "). Miss Harper only. One item at a time.</p>";
      hud.innerHTML = body;
      stageEl.style.setProperty("--hud", hud.offsetHeight + "px");
      shake = false;

      app.querySelectorAll("button[data-stage]").forEach(function (button) {
        button.addEventListener("click", function () { goStage(Number(button.getAttribute("data-stage"))); });
      });
      app.querySelectorAll("button[data-key]").forEach(function (button) {
        button.addEventListener("click", function () { press(button.getAttribute("data-key")); });
      });
      const next = document.getElementById("next");
      if (next) next.addEventListener("click", goNext);
      const hear = document.getElementById("hear");
      if (hear) hear.addEventListener("click", function () { wakeStage(); hearCurrent(); });
    }

    document.addEventListener("keydown", function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      const tag = event.target && event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      let key = "";
      if (event.key === "Enter") key = "Enter";
      else if (event.key === " ") key = " ";
      else if (event.key && event.key.length === 1 && /[a-zA-Z]/.test(event.key)) key = event.key.toLowerCase();
      else return;
      event.preventDefault();
      press(key);
    });

    function probeGet(url) {
      return fetch(url, { method: "GET", cache: "force-cache" }).then(function (response) {
        if (!response.ok) return false;
        return response.blob().then(function (blob) { return blob.size > 200; });
      });
    }

    function probe(url) {
      return fetch(url, { method: "HEAD", cache: "no-store" }).then(function (response) {
        if (response.status === 405 || response.status === 501) return probeGet(url);
        if (!response.ok) return false;
        const len = Number(response.headers.get("content-length") || "0");
        if (len > 200) return true;
        return probeGet(url);
      }).catch(function () {
        return null;
      });
    }

    async function loadManifest() {
      const embedded = JSON.parse(document.getElementById("harper-manifest").textContent);
      try {
        const response = await fetch("harper/manifest.json", { cache: "no-store" });
        if (!response.ok) return { data: embedded, source: "page copy" };
        const remote = await response.json();
        if (!remote || !Array.isArray(remote.clips)) return { data: embedded, source: "page copy" };
        return { data: remote, source: "harper/manifest.json" };
      } catch (e) {
        return { data: embedded, source: "page copy" };
      }
    }

    buildShell();
    loadManifest().then(function (loaded) {
      manifest = loaded.data;
      manifestSource = loaded.source;
      const urls = [];
      manifest.clips.forEach(function (clip) { urls.push("harper/" + clip.file); });
      Object.keys(PHON).forEach(function (key) { urls.push(PHON[key]); });
      return Promise.all(urls.map(function (url) {
        return probe(url).then(function (ok) {
          if (ok === true) have[url] = true;
          else if (ok === false) have[url] = false;
        });
      }));
    }).then(function () {
      render();
      hearCurrent();
    }).catch(function () {
      render();
    });
  }
})();
