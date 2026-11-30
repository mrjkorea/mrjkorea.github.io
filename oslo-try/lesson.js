/* Lesson 20 try page. Logic is pure so test/logic.test.mjs can run it. */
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
  function phon(ch, url, text) { return { t: "phon", ch: ch, url: url, text: text }; }

  const J = letter("j", "letter-j", "the letter J");
  const D = letter("d", "letter-d", "the letter D");
  const B = letter("b", "letter-b", "the letter B");
  const W = letter("w", "letter-w", "the letter W");
  const G = letter("g", "letter-g", "the letter G");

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

  const LISTEN = [
    {
      id: "A",
      title: "Practice A. Lesson 3, Taiwan, Ting. Sound t.",
      typed: "t ␣ fat ␣ t ␣ at ␣ tat",
      line: [phon("t", PHON.t, "[t]"), sp(), word("fat"), sp(), phon("t", PHON.t, "[t]"), sp(), word("at"), sp(), word("tat")]
    },
    {
      id: "B",
      title: "Practice B. Lesson 20, Oslo, Otto. Short o. Same as Practice line 1.",
      typed: "o ␣ hot ␣ j ␣ jot ␣ d ␣ dot ␣ not ␣ rot",
      line: PRACTICE[0]
    },
    {
      id: "C",
      title: "Practice C. Lesson 35, Cook Islands, Brook. Short oo as in book.",
      typed: "b ␣ book ␣ w ␣ wood ␣ g ␣ good ␣ look",
      line: [B, sp(), word("book"), sp(), W, sp(), word("wood"), sp(), G, sp(), word("good"), sp(), word("look")]
    }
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
    if (tok.t === "phon") return tok.ch;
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
      } else if (tok.t === "phon") steps.push({ key: tok.ch, tok: tok, i: 0 });
    });
    return steps;
  }

  function spokenParts(line) {
    const parts = [];
    line.forEach(function (tok) {
      if (tok.t === "space") parts.push({ kind: "harper", id: "space", text: "space" });
      else if (tok.t === "o") parts.push({ kind: "phonetic", url: PHON.o, text: "[short o]" });
      else if (tok.t === "os") {
        for (let i = 0; i < tok.n; i++) parts.push({ kind: "phonetic", url: PHON.o, text: "[short o]" });
      } else if (tok.t === "letter") parts.push({ kind: "harper", id: tok.id, text: tok.text });
      else if (tok.t === "word") parts.push({ kind: "harper", id: tok.w, text: tok.w });
      else if (tok.t === "phon") parts.push({ kind: "phonetic", url: tok.url, text: tok.text });
    });
    return parts;
  }

  function soundForStep(step) {
    const tok = step.tok;
    if (tok.t === "space") return { kind: "harper", id: "space", text: "space" };
    if (tok.t === "o" || tok.t === "os") return { kind: "phonetic", url: PHON.o, text: "[short o]" };
    if (tok.t === "letter") return { kind: "harper", id: tok.id, text: tok.text };
    if (tok.t === "phon") return { kind: "phonetic", url: tok.url, text: tok.text };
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
      return {
        state: Object.assign({}, state, { keyIndex: keyIndex, message: message, messageKind: messageKind }),
        effects: effects
      };
    }
    const completed = state.completed + 1;
    effects.push({ type: "pose", boy: "happy", drone: "hover" });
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
    effects.push({ type: "hear-line" });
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
          { type: "hear-line" }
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
        : "Wrong key. Here is the exact line. Listen, then try again.";
      return {
        state: Object.assign({}, state, {
          challenge: ch,
          keyIndex: 0,
          message: message,
          messageKind: "bad"
        }),
        effects: [{ type: "shake" }, { type: "replay-line" }]
      };
    }
    return {
      state: Object.assign({}, state, {
        message: "Wrong key. It waits. Press the right key.",
        messageKind: "bad"
      }),
      effects: [{ type: "shake" }]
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
        effects: [{ type: "shake" }, { type: "replay-word" }]
      };
    }
    const completed = state.completed + 1;
    const effects = [{ type: "pose", boy: "happy", drone: "hover" }];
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
    effects.push({ type: "hear-word" });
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
    LISTEN: LISTEN,
    PICTURES_BEGIN: PICTURES_BEGIN,
    PICTURES_END: PICTURES_END,
    lineSpec: lineSpec,
    flatten: flatten,
    spokenParts: spokenParts,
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

    function missingNote(parts, results) {
      const missing = [];
      parts.forEach(function (part, i) {
        if (results[i] === "missing") missing.push(part);
      });
      if (!missing.length) return "";
      if (hiddenNow()) return "Some Harper words are not recorded yet, so this listen is incomplete.";
      const names = missing.map(function (part) {
        if (part.kind === "harper") {
          const clip = clipById(part.id);
          return (clip ? clip.file : part.id) + ' ("' + part.text + '")';
        }
        return part.text;
      });
      return "Not recorded yet: " + names.join(", ") + ".";
    }

    async function playParts(parts) {
      const token = ++lineToken;
      const results = [];
      for (let i = 0; i < parts.length; i++) {
        if (token !== lineToken) return;
        const part = parts[i];
        if (part.kind !== "phonetic" && part.kind !== "harper") {
          results.push("skip");
          continue;
        }
        const url = urlForSound(part);
        const result = await playUrl(url, "line");
        results.push(result);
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
      }
      if (token !== lineToken) return;
      if (state.messageKind === "bad") return;
      const note = missingNote(parts, results);
      const played = results.indexOf("ok") !== -1;
      if (!played && results.length && results.every(function (r) { return r === "missing" || r === "skip"; })) {
        state = Object.assign({}, state, {
          message: hiddenNow()
            ? "Harper recordings for this line are not in the folder yet."
            : (note || "Those recordings are not in the folder yet."),
          messageKind: "info"
        });
        render();
        return;
      }
      if (note) {
        state = Object.assign({}, state, { message: note, messageKind: "info" });
        render();
      }
    }

    function currentParts() {
      const stage = stageOf(state);
      if (stage.kind === "picture") {
        const picture = stage.pictures[state.itemIndex];
        return [{ kind: "harper", id: picture.word, text: picture.word }];
      }
      return spokenParts(stage.lines[state.itemIndex]);
    }

    function hearCurrent() {
      stopLine();
      playParts(currentParts());
    }

    function playKeySound(sound) {
      if (!sound || (sound.kind !== "phonetic" && sound.kind !== "harper")) return;
      const url = urlForSound(sound);
      if (!url || knownMissing(url)) {
        if (!hiddenNow() && sound.kind === "harper") {
          const clip = clipById(sound.id);
          state = Object.assign({}, state, {
            message: 'No recording yet for "' + sound.text + '"' + (clip ? " (" + clip.file + ")." : "."),
            messageKind: "info"
          });
        }
        return;
      }
      if (keyAudio) keyAudio.pause();
      playUrl(url, "key").then(function (result) {
        if (result === "missing" && !hiddenNow()) {
          state = Object.assign({}, state, {
            message: 'No recording yet for "' + sound.text + '".',
            messageKind: "info"
          });
          render();
        }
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
      effects.forEach(function (effect) {
        if (effect.type === "shake") shake = true;
        if (effect.type === "pose") setPose(effect.boy, effect.drone);
        if (effect.type === "key-sound") playKeySound(effect.sound);
        if (effect.type === "hear-line" || effect.type === "replay-line" || effect.type === "hear-word" || effect.type === "replay-word") {
          hearCurrent();
        }
      });
    }

    function press(key) {
      stopLine();
      const out = applyKey(state, key);
      state = out.state;
      if (state.phase === "all-clear") pose = { boy: "win", drone: "hurt" };
      handleEffects(out.effects || []);
      render();
    }

    function goStage(index) {
      stopLine();
      state = newState(index);
      pose = { boy: "idle", drone: "hover" };
      render();
      hearCurrent();
    }

    function goNext() {
      stopLine();
      const wasLast = state.stageIndex >= STAGES.length - 1;
      state = nextStage(state);
      pose = wasLast ? { boy: "win", drone: "hurt" } : { boy: "idle", drone: "hover" };
      render();
      if (!wasLast) hearCurrent();
    }

    function renderLine(line, keyIndex, hidden) {
      if (hidden) {
        return '<p class="prompt hidden-line">Listen, then type the whole line. The line stays hidden until a mistake.</p>';
      }
      let html = '<p class="prompt" data-spec="' + esc(lineSpec(line)) + '">';
      let n = 0;
      line.forEach(function (tok) {
        if (tok.t === "space") {
          const cls = n < keyIndex ? "done" : n === keyIndex ? "now" : "";
          html += '<span class="chip ' + cls + '">space</span>';
          n += 1;
          return;
        }
        const chars = tokenText(tok);
        html += '<span class="chunk">';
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

    function render() {
      const stage = stageOf(state);
      const total = stage.kind === "picture" ? stage.pictures.length : stage.lines.length;
      const p = progressOf(state);
      const hidden = lineHidden(state);
      let body = "";
      body += '<p class="banner">Test only. Short o, sh, f, t, h, s, n, and r are phonetic recordings by margo_heston (Freesound, English Phonemes, 2013), license CC BY-NC 4.0. Fine for this test. Not cleared for the game.</p>';
      body += "<header><p class=\"kicker\">Lesson 20 · Oslo, Norway · friend Otto</p>";
      body += "<h1>Short o as in hot</h1></header>";
      body += '<nav class="stages">';
      STAGES.forEach(function (item, index) {
        body += '<button type="button" class="stage' + (index === state.stageIndex ? " on" : "") + '" data-stage="' + index + '">' + esc(item.name) + "</button>";
      });
      body += "</nav>";

      if (stage.id === "meet") {
        body += '<p class="father">' + esc(FATHER_LINE) + ' <span>Shown as text. No father recording of this sentence was available.</span></p>';
      }

      document.body.classList.toggle("picture-mode", stage.kind === "picture" && state.phase === "play");
      app.dataset.phase = state.phase;
      app.dataset.stage = stage.id;
      app.dataset.hidden = hidden ? "yes" : "no";
      app.dataset.progress = String(p);
      app.dataset.item = String(state.itemIndex);
      app.dataset.key = String(state.keyIndex);
      const boySrc = "sprites/boy-" + pose.boy + ".webp";
      const droneSrc = "sprites/drone-" + pose.drone + ".webp";
      const track = '<div class="track' + (stage.kind === "picture" ? " slim" : "") + (shake ? " shake" : "") + '" style="--p:' + p + '">' +
        '<img class="boy" src="' + boySrc + '" alt="">' +
        '<img class="drone" src="' + droneSrc + '" alt="">' +
        "</div>";
      const where = '<p class="where">' + esc(stage.name) + " · " + Math.min(state.completed + (state.phase === "play" ? 1 : 0), total) + " of " + total + "</p>";
      if (stage.kind !== "picture") body += track + where;

      if (state.phase === "all-clear") {
        body += '<p class="done">Lesson 20 is done. You can tap a stage name to try it again.</p>';
      } else if (stage.kind === "type") {
        const line = stage.lines[state.itemIndex];
        const steps = flatten(line);
        const nextKey = state.keyIndex < steps.length ? steps[state.keyIndex].key : "";
        body += renderLine(line, state.phase === "stage-clear" ? steps.length : state.keyIndex, hidden);
        if (stage.hidden && state.challenge.revealed && state.phase === "play") {
          const left = Math.max(0, RESETS - state.challenge.mistakeResets);
          body += '<p class="hint">The exact line is on screen. Full tries that start this line over: ' + left + " left.</p>";
        }
        if (state.phase === "stage-clear") {
          const nextName = state.stageIndex < STAGES.length - 1 ? STAGES[state.stageIndex + 1].name : "";
          body += '<button type="button" class="next" id="next">' + (nextName ? "Next: " + esc(nextName) : "Finish") + "</button>";
        } else {
          const anyPlayable = spokenParts(line).some(function (part) {
            const url = urlForSound(part);
            return url && have[url] !== false;
          });
          if (anyPlayable) body += '<button type="button" class="hear" id="hear">Hear it again</button>';
          else body += '<p class="hint">Harper recordings for this line are not in the folder yet. The line is on screen so you can still type it.</p>';
          body += renderKeyboard(nextKey, !hidden && state.phase === "play");
        }
      } else {
        const picture = stage.pictures[state.itemIndex];
        body += where;
        if (stage.ask === "begin") {
          body += '<p class="ask">Hear the word. Do not type the word. If it begins with short o, press o. If it does not, press Enter.</p>';
        } else {
          body += '<p class="endnote">Short o does not end these words, so every answer is Enter.</p>';
          body += '<p class="ask">Same pictures game. hot, pot, and dot are not used. They end with t.</p>';
        }
        body += '<div class="frame">';
        body += '<img src="' + esc(picture.file) + '" alt="' + esc(picture.word) + '">';
        if (picture.placeholder) body += '<p class="cap">Placeholder picture. The game had no picture for this word.</p>';
        const wordUrl = "harper/" + (clipById(picture.word) ? clipById(picture.word).file : picture.word + ".mp3");
        if (have[wordUrl] === false) {
          body += '<p class="cap">Harper file missing, so the word is written: ' + esc(picture.word) + "</p>";
        }
        body += "</div>";
        if (state.phase === "stage-clear") {
          const nextName = state.stageIndex < STAGES.length - 1 ? STAGES[state.stageIndex + 1].name : "";
          body += '<button type="button" class="next" id="next">' + (nextName ? "Next: " + esc(nextName) : "Finish") + "</button>";
        } else {
          if (have[wordUrl] !== false) body += '<button type="button" class="hear" id="hear">Hear the word</button>';
          body += '<div class="choices">';
          body += '<button type="button" class="choice o" data-key="o">o</button>';
          body += '<button type="button" class="choice enter" data-key="Enter">Enter</button>';
          body += "</div>";
        }
        body += track;
      }

      if (state.message) body += '<p class="msg ' + esc(state.messageKind) + '">' + esc(state.message) + "</p>";
      body += '<p class="manifest">Voice list: harper/manifest.json (' + esc(manifestSource) + "). Miss Harper only.</p>";

      body += '<section class="listen"><h2>Hear three practice lines</h2>';
      body += "<p>These are listen examples, not extra typing stages. A is lesson 3, B is lesson 20, C is lesson 35. Short a in fat, at, and tat is the apple sound. oo in book, wood, good, and look is the short oo of book.</p>";
      LISTEN.forEach(function (item) {
        const parts = spokenParts(item.line);
        const spoken = parts.map(function (part) { return part.text; }).join(" ");
        body += '<article class="ex"><h3>' + esc(item.title) + "</h3>";
        body += "<p>Typed: " + esc(item.typed) + "</p>";
        body += "<p>Spoken: " + esc(spoken) + "</p>";
        body += '<button type="button" class="hear" data-listen="' + esc(item.id) + '">Hear this line</button></article>';
      });
      body += "</section>";

      app.innerHTML = body;
      shake = false;

      app.querySelectorAll("[data-stage]").forEach(function (button) {
        button.addEventListener("click", function () { goStage(Number(button.getAttribute("data-stage"))); });
      });
      app.querySelectorAll("[data-key]").forEach(function (button) {
        button.addEventListener("click", function () { press(button.getAttribute("data-key")); });
      });
      const next = document.getElementById("next");
      if (next) next.addEventListener("click", goNext);
      const hear = document.getElementById("hear");
      if (hear) hear.addEventListener("click", hearCurrent);
      app.querySelectorAll("[data-listen]").forEach(function (button) {
        button.addEventListener("click", function () {
          const id = button.getAttribute("data-listen");
          const item = LISTEN.filter(function (row) { return row.id === id; })[0];
          if (!item) return;
          stopLine();
          playParts(spokenParts(item.line));
        });
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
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
