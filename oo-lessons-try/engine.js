/* Data-driven lesson engine. Play rules match the approved Oslo try.
   A key sound that is cut off still resolves, so boy-happy and the next
   prompt are not skipped. Stage-clear audio is part of the same queue. */
(function () {
  const RESETS = 3;
  const REVIEW_OPEN = ["zap", "transfer", "inside"];
  const REVIEW_END = ["explode", "pop", "rebuild"];

  function notReadyCopy(id) {
    return id + " is not ready. The file data/" + id + ".json is not in this folder yet.";
  }

  function compileToken(raw, lesson) {
    if (raw && typeof raw === "object") return raw;
    const text = String(raw);
    if (text === " " || text === "space") return { t: "space" };
    const words = lesson.words || {};
    const letters = lesson.letters || {};
    const isolated = lesson.isolated || "";
    if (words[text]) return { t: "word", w: text, digraphs: words[text].digraphs || [] };
    if (letters[text]) return { t: "letter", ch: text, id: letters[text].id, text: letters[text].text };
    if (text.length >= 1 && isolated.indexOf(text.charAt(0)) !== -1 && text.split("").every(function (ch) { return ch === text.charAt(0); })) {
      if (text.length === 1) return { t: "sound", key: text };
      return { t: "os", n: text.length, key: text.charAt(0) };
    }
    if (text.length === 1 || text === "Shift" || text === "Enter") return { t: "key", key: text === "Enter" ? "Enter" : text };
    throw new Error("Unknown item \"" + text + "\". Add it to words, letters, or isolated.");
  }

  function compileLesson(raw) {
    if (!raw || !raw.id || !Array.isArray(raw.stages)) throw new Error("Lesson file is missing id or stages.");
    const lesson = {
      id: raw.id,
      kind: raw.kind === "review" ? "review" : "lesson",
      title: raw.title || raw.id,
      sample: !!raw.sample,
      father: raw.father || null,
      done: raw.done || (raw.title || raw.id) + " is done.",
      gateHint: raw.gateHint || "",
      answerKey: raw.answerKey || "o",
      isolated: raw.isolated || "",
      letters: raw.letters || {},
      words: raw.words || {},
      phonetic: raw.phonetic || {},
      letterNameAlone: raw.letterNameAlone || [],
      pictureAsk: raw.pictureAsk || {},
      pictures: raw.pictures || {},
      harperBase: raw.harperBase || "../oslo-try/harper/",
      allowedLetters: raw.allowedLetters || "",
      stages: []
    };
    if (lesson.kind === "lesson" && (!lesson.father || !lesson.father.text)) {
      throw new Error(lesson.id + " needs one father line.");
    }
    raw.stages.forEach(function (stage) {
      const next = {
        id: stage.id,
        name: stage.name,
        kind: stage.kind,
        pushback: !!stage.pushback,
        hidden: !!stage.hidden,
        ask: stage.ask || ""
      };
      if (stage.kind === "picture") {
        const list = Array.isArray(stage.pictures) ? stage.pictures : lesson.pictures[stage.pictures];
        if (!list) throw new Error(lesson.id + " is missing pictures for " + stage.name);
        next.pictures = list;
      } else {
        next.lines = (stage.lines || []).map(function (line) {
          return line.map(function (token) { return compileToken(token, lesson); });
        });
      }
      lesson.stages.push(next);
    });
    return lesson;
  }

  function createSpeechChain() {
    let chain = Promise.resolve();
    const stops = [];
    function stopKey() {
      const list = stops.splice(0, stops.length);
      list.forEach(function (fn) { fn(); });
    }
    function track(stop) {
      stops.push(stop);
      return function untrack() {
        const i = stops.indexOf(stop);
        if (i >= 0) stops.splice(i, 1);
      };
    }
    function enqueue(task) {
      const run = chain.then(task, task);
      chain = run.then(function () {}, function () {});
      return run;
    }
    function whenIdle() { return chain; }
    return { stopKey: stopKey, track: track, enqueue: enqueue, whenIdle: whenIdle };
  }

  function effectPlan(effects) {
    const plan = { keySound: null, tease: null, happy: null, upset: null, sting: null, hear: false, wrong: "sfx/wrong.mp3" };
    (effects || []).forEach(function (effect) {
      if (effect.type === "key-sound") plan.keySound = effect.sound;
      if (effect.type === "drone-tease") plan.tease = effect.url;
      if (effect.type === "boy-happy") plan.happy = effect.url;
      if (effect.type === "drone-upset") plan.upset = effect.url;
      if (effect.type === "stage-sting") plan.sting = effect.url;
      if (effect.type === "hear-item" || effect.type === "replay-item") plan.hear = true;
    });
    if (plan.tease && (plan.happy || plan.upset)) plan.tease = null;
    return plan;
  }

  function runPlan(chain, plan, io) {
    return chain.enqueue(function () {
      return (async function () {
        if (plan.keySound) await io.key(plan.keySound);
        if (plan.tease) {
          await io.voice(plan.wrong || "sfx/wrong.mp3");
          await io.voice(plan.tease);
        } else {
          const jobs = [];
          if (plan.happy) jobs.push(io.voice(plan.happy));
          if (plan.upset) jobs.push(io.voice(plan.upset));
          if (plan.sting) jobs.push(io.voice(plan.sting));
          if (jobs.length) await Promise.all(jobs);
        }
        if (plan.hear && io.hear) io.hear();
      })();
    });
  }

  function createLesson(lesson) {
    const STAGES = lesson.stages;

    function tokenText(tok) {
      if (tok.t === "space") return "␣";
      if (tok.t === "sound") return tok.key;
      if (tok.t === "os") return tok.key.repeat(tok.n);
      if (tok.t === "letter") return tok.ch;
      if (tok.t === "word") return tok.w;
      if (tok.t === "key") return tok.key;
      return "";
    }

    function lineSpec(line) {
      return line.map(tokenText).join(" ");
    }

    function flatten(line) {
      const steps = [];
      line.forEach(function (tok) {
        if (tok.t === "space") steps.push({ key: " ", tok: tok, i: 0 });
        else if (tok.t === "sound") steps.push({ key: tok.key, tok: tok, i: 0 });
        else if (tok.t === "os") {
          for (let i = 0; i < tok.n; i += 1) steps.push({ key: tok.key, tok: tok, i: i });
        } else if (tok.t === "letter") steps.push({ key: tok.ch, tok: tok, i: 0 });
        else if (tok.t === "word") {
          for (let i = 0; i < tok.w.length; i += 1) steps.push({ key: tok.w.charAt(i), tok: tok, i: i });
        } else if (tok.t === "key") steps.push({ key: tok.key, tok: tok, i: 0 });
      });
      return steps;
    }

    function phonOf(name) {
      return lesson.phonetic[name] || null;
    }

    function partForToken(tok) {
      if (tok.t === "space") return { kind: "harper", id: "space", text: "space" };
      if (tok.t === "sound" || tok.t === "os") {
        const phon = phonOf(tok.phon || tok.key);
        return { kind: "phonetic", url: phon ? phon.url : "", text: phon ? phon.text : tok.key };
      }
      if (tok.t === "letter") return { kind: "harper", id: tok.id, text: tok.text };
      if (tok.t === "word" && tok.loneDigraph) {
        if (tok.w === "qu") return { kind: "harper", id: "letter-q", text: "the letter Q" };
        const phon = phonOf(tok.w);
        return { kind: "phonetic", url: phon ? phon.url : "", text: phon ? phon.text : tok.w };
      }
      if (tok.t === "word") return { kind: "harper", id: tok.w, text: tok.w };
      if (tok.t === "key" && tok.key === "Shift") return { kind: "harper", id: "shift", text: "shift" };
      if (tok.t === "key" && lesson.letters[tok.key]) {
        const letter = lesson.letters[tok.key];
        return { kind: "harper", id: letter.id, text: letter.text };
      }
      return { kind: "none", text: tok.key || "" };
    }

    function spokenItems(line) {
      const items = [];
      line.forEach(function (tok) {
        if (tok.t === "os") {
          for (let i = 0; i < tok.n; i += 1) items.push({ part: partForToken(tok), keys: 1 });
        } else if (tok.t === "word") items.push({ part: partForToken(tok), keys: tok.w.length });
        else items.push({ part: partForToken(tok), keys: 1 });
      });
      return items;
    }

    function spokenParts(line) {
      return spokenItems(line).map(function (item) { return item.part; });
    }

    function itemAtKey(line, keyIndex) {
      const items = spokenItems(line);
      let cursor = 0;
      for (let i = 0; i < items.length; i += 1) {
        const end = cursor + items[i].keys;
        if (keyIndex < end) return { index: i, item: items[i], start: cursor, end: end };
        cursor = end;
      }
      return null;
    }

    function digraphAt(tok, index) {
      const list = tok.digraphs || [];
      for (let i = 0; i < list.length; i += 1) {
        const spell = list[i];
        for (let start = 0; start + spell.length <= tok.w.length; start += 1) {
          if (tok.w.substr(start, spell.length) !== spell) continue;
          if (index >= start && index < start + spell.length) return { spell: spell, start: start, offset: index - start };
        }
      }
      return null;
    }

    function soundForStep(step) {
      const tok = step.tok;
      if (tok.t === "space") return { kind: "none", reason: "space-once", text: "space" };
      if (tok.t === "sound" || tok.t === "os") {
        const phon = phonOf(tok.phon || tok.key);
        return phon
          ? { kind: "phonetic", url: phon.url, text: phon.text }
          : { kind: "none", reason: "no-approved-sound", text: tok.key };
      }
      if (tok.t === "letter") return { kind: "harper", id: tok.id, text: tok.text };
      if (tok.t === "key" && tok.key === "Shift") return { kind: "harper", id: "shift", text: "shift" };
      if (tok.t === "key" && lesson.letters[tok.key]) {
        const named = lesson.letters[tok.key];
        return { kind: "harper", id: named.id, text: named.text };
      }
      if (tok.t === "word") {
        const digraph = digraphAt(tok, step.i);
        if (digraph && digraph.offset === 0) return { kind: "none", reason: "sh-wait", text: digraph.spell.charAt(0) + " of " + digraph.spell };
        if (digraph && digraph.offset === digraph.spell.length - 1) {
          if (digraph.spell === "qu" && tok.loneDigraph) return { kind: "harper", id: "letter-q", text: "the letter Q" };
          const phon = phonOf(digraph.spell);
          return phon
            ? { kind: "phonetic", url: phon.url, text: phon.text }
            : { kind: "none", reason: "no-approved-sound", text: digraph.spell };
        }
        if (digraph) return { kind: "none", reason: "digraph-wait", text: digraph.spell };
        if (lesson.letterNameAlone.indexOf(step.key) !== -1) return { kind: "in-word", id: tok.w, text: tok.w };
        const phon = phonOf(step.key);
        if (!phon) return { kind: "none", reason: "no-approved-sound", text: step.key };
        return { kind: "phonetic", url: phon.url, text: step.key };
      }
      return { kind: "none", reason: "unknown", text: "" };
    }

    function freshChallenge() {
      return { revealed: false, mistakeResets: 0, soft: false };
    }

    function pad2(n) { return (n < 10 ? "0" : "") + n; }

    function boyHappyEffect(index) {
      const n = (index || 0) % 5;
      return { type: "boy-happy", index: n, url: "voice/boy/happy-" + pad2(n + 1) + ".mp3" };
    }

    function droneTeaseEffect(index) {
      const n = (index || 0) % 10;
      return { type: "drone-tease", index: n, url: "voice/drone/tease-" + pad2(n + 1) + ".mp3" };
    }

    function droneUpsetEffect(index) {
      const n = (index || 0) % 10;
      return { type: "drone-upset", index: n, url: "voice/drone/upset-" + pad2(n + 1) + ".mp3" };
    }

    function carryOf(state) {
      return {
        fatherHeard: !!(state && state.fatherHeard),
        teaseIndex: (state && state.teaseIndex) || 0,
        happyIndex: (state && state.happyIndex) || 0,
        upsetIndex: (state && state.upsetIndex) || 0
      };
    }

    function praise(state, effects, stageClear) {
      const happyIndex = (state.happyIndex || 0) + 1;
      effects.push(boyHappyEffect(state.happyIndex || 0));
      let upsetIndex = state.upsetIndex || 0;
      if (stageClear) {
        effects.push(droneUpsetEffect(upsetIndex));
        effects.push({ type: "stage-sting", url: "sfx/win.mp3" });
        upsetIndex += 1;
      }
      return { happyIndex: happyIndex, upsetIndex: upsetIndex };
    }

    function newState(stageIndex, carry) {
      const c = carry || {};
      return {
        stageIndex: stageIndex,
        itemIndex: 0,
        keyIndex: 0,
        completed: 0,
        challenge: freshChallenge(),
        phase: "play",
        film: "",
        beat: "",
        showKeyboard: false,
        picturePrefix: "",
        fatherHeard: !!c.fatherHeard,
        teaseIndex: c.teaseIndex || 0,
        happyIndex: c.happyIndex || 0,
        upsetIndex: c.upsetIndex || 0,
        message: "",
        messageKind: ""
      };
    }

    function startLesson() {
      return {
        stageIndex: 0,
        itemIndex: 0,
        keyIndex: 0,
        completed: 0,
        challenge: freshChallenge(),
        phase: "gate",
        film: "",
        beat: "",
        showKeyboard: false,
        picturePrefix: "",
        fatherHeard: false,
        teaseIndex: 0,
        happyIndex: 0,
        upsetIndex: 0,
        message: "",
        messageKind: ""
      };
    }

    function beginLesson(state) {
      if (!state || state.phase !== "gate") return { state: state, effects: [] };
      if (lesson.kind === "review") {
        return {
          state: Object.assign({}, state, { phase: "film", film: "open", beat: "zap", showKeyboard: false }),
          effects: [{ type: "film-beat", beat: "zap" }]
        };
      }
      return {
        state: Object.assign({}, state, { phase: "father", showKeyboard: true }),
        effects: [{ type: "father-line", url: lesson.father.url, text: lesson.father.text }]
      };
    }

    function stageOf(state) {
      return STAGES[state.stageIndex];
    }

    function keyboardVisible(state) {
      if (!state) return false;
      if (state.phase === "father") return true;
      if (!state.showKeyboard || state.phase !== "play") return false;
      const stage = stageOf(state);
      return !!(stage && stage.kind === "type");
    }

    function itemCount(stage) {
      return stage.kind === "picture" ? stage.pictures.length : stage.lines.length;
    }

    function progressOf(state) {
      const stage = stageOf(state);
      if (!stage) return 0;
      const total = itemCount(stage);
      if (state.phase === "stage-clear" || state.phase === "all-clear") return 1;
      return total ? state.completed / total : 0;
    }

    function boyAtDrone(state) {
      return progressOf(state) >= 1;
    }

    function canReplay(state) {
      return !!(state && state.fatherHeard);
    }

    function lineHidden(state) {
      if (!state || state.phase === "film" || state.phase === "gate" || state.phase === "father") return false;
      const stage = stageOf(state);
      return !!(stage && stage.hidden && state.phase === "play" && !state.challenge.revealed);
    }

    function currentSpeech(state) {
      if (!state || state.phase !== "play") return null;
      const stage = stageOf(state);
      if (!stage) return null;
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

    function nextStage(state) {
      if (state.stageIndex >= STAGES.length - 1) {
        if (lesson.kind === "review") {
          return Object.assign({}, state, {
            phase: "film",
            film: "end",
            beat: "explode",
            showKeyboard: false,
            message: "",
            messageKind: ""
          });
        }
        return Object.assign({}, state, {
          phase: "all-clear",
          film: "",
          beat: "",
          showKeyboard: false,
          message: lesson.done,
          messageKind: "good"
        });
      }
      return newState(state.stageIndex + 1, carryOf(state));
    }

    function continueLesson(state) {
      if (!state) return { state: state, effects: [] };
      if (state.phase === "father") {
        const carry = carryOf(state);
        carry.fatherHeard = true;
        return {
          state: newState(0, carry),
          effects: [{ type: "hear-item" }, { type: "stage-open", name: STAGES[0].name }]
        };
      }
      if (state.phase === "stage-clear") {
        const next = nextStage(state);
        const effects = [];
        if (next.phase === "play") {
          effects.push({ type: "hear-item" });
          effects.push({ type: "stage-open", name: STAGES[next.stageIndex].name });
        } else if (next.phase === "film") {
          effects.push({ type: "film-beat", beat: next.beat });
        }
        return { state: next, effects: effects };
      }
      return { state: state, effects: [] };
    }

    function advanceFilm(state) {
      if (!state || state.phase !== "film") return { state: state, effects: [] };
      const order = state.film === "open" ? REVIEW_OPEN : REVIEW_END;
      const nextBeat = order[order.indexOf(state.beat) + 1];
      if (nextBeat) {
        return {
          state: Object.assign({}, state, { beat: nextBeat }),
          effects: [{ type: "film-beat", beat: nextBeat }]
        };
      }
      if (state.film === "open") {
        const carry = carryOf(state);
        carry.fatherHeard = true;
        return {
          state: newState(0, carry),
          effects: [{ type: "hear-item" }, { type: "stage-open", name: STAGES[0].name }, { type: "enter-inside" }]
        };
      }
      return {
        state: Object.assign({}, state, {
          phase: "all-clear",
          film: "",
          beat: "",
          showKeyboard: false,
          message: lesson.done,
          messageKind: "good"
        }),
        effects: [{ type: "film-done" }]
      };
    }

    function replayOpen(state) {
      if (!canReplay(state)) return { state: state, effects: [] };
      return {
        state: Object.assign({}, startLesson(), {
          phase: "film",
          film: "open",
          beat: "zap",
          fatherHeard: true
        }),
        effects: [{ type: "film-beat", beat: "zap" }]
      };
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
        message = sound.text === "s of sh"
          ? "s then h is one /sh/ sound. It plays when you press h."
          : "Those letters are one sound. It plays on the last letter.";
        messageKind = "info";
      }
      const keyIndex = state.keyIndex + 1;
      if (keyIndex < steps.length) {
        const before = itemAtKey(line, state.keyIndex);
        const after = itemAtKey(line, keyIndex);
        if (before && after && before.index !== after.index) effects.push({ type: "hear-item" });
        effects.push({ type: "pose", boy: "type", drone: "hover" });
        return {
          state: Object.assign({}, state, {
            keyIndex: keyIndex,
            showKeyboard: false,
            message: message,
            messageKind: messageKind
          }),
          effects: effects
        };
      }
      const completed = state.completed + 1;
      const stageClear = state.itemIndex + 1 >= stage.lines.length;
      const voices = praise(state, effects, stageClear);
      effects.push({ type: "pose", boy: stageClear ? "win" : "happy", drone: stageClear ? "hurt" : "hover" });
      if (stageClear) {
        return {
          state: Object.assign({}, state, voices, {
            keyIndex: keyIndex,
            completed: completed,
            phase: "stage-clear",
            showKeyboard: false,
            message: stage.name + " is done.",
            messageKind: "good"
          }),
          effects: effects
        };
      }
      effects.push({ type: "hear-item" });
      return {
        state: Object.assign({}, state, voices, {
          keyIndex: 0,
          itemIndex: state.itemIndex + 1,
          completed: completed,
          challenge: freshChallenge(),
          showKeyboard: false,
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
            showKeyboard: true,
            teaseIndex: (state.teaseIndex || 0) + 1,
            message: "Wrong key. Back to the start of Meet the key. The keyboard is here for this mistake.",
            messageKind: "bad"
          }),
          effects: [
            { type: "shake" },
            { type: "pose", boy: "lose", drone: "angry" },
            droneTeaseEffect(state.teaseIndex || 0),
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
            showKeyboard: true,
            teaseIndex: (state.teaseIndex || 0) + 1,
            message: message,
            messageKind: "bad"
          }),
          effects: [
            { type: "shake" },
            { type: "pose", boy: "lose", drone: "angry" },
            droneTeaseEffect(state.teaseIndex || 0),
            { type: "replay-item" }
          ]
        };
      }
      return {
        state: Object.assign({}, state, {
          showKeyboard: true,
          teaseIndex: (state.teaseIndex || 0) + 1,
          message: "Wrong key. It waits. The right key is lit.",
          messageKind: "bad"
        }),
        effects: [
          { type: "shake" },
          { type: "pose", boy: "lose", drone: "angry" },
          droneTeaseEffect(state.teaseIndex || 0),
          { type: "replay-item" }
        ]
      };
    }

    function spellingsFor(picture, stage) {
      const answer = picture ? picture.answer : "";
      if (answer === "Enter") return ["Enter"];
      const target = stage && stage.target ? String(stage.target) : "";
      if (answer === "ou" || answer === "ow" || target === "ou/ow") {
        if (answer === "ou" || answer === "ow") return ["ou", "ow"];
      }
      return [String(answer || "")];
    }

    function wrongPicture(state, key, yes) {
      let message = "Wrong key. It waits. Press the right key.";
      if (key === " ") message = "Space is not the answer. Press " + yes + ", or press Enter.";
      else if (key === "Enter") message = "Not Enter for this picture. Press " + yes + ".";
      else if (key === yes) message = "Not " + yes + " for this picture. Press Enter.";
      return {
        state: Object.assign({}, state, {
          keyIndex: 0,
          picturePrefix: "",
          showKeyboard: false,
          teaseIndex: (state.teaseIndex || 0) + 1,
          message: message,
          messageKind: "bad"
        }),
        effects: [
          { type: "shake" },
          { type: "pose", boy: "lose", drone: "angry" },
          droneTeaseEffect(state.teaseIndex || 0),
          { type: "replay-item" }
        ]
      };
    }

    function acceptPicture(state, stage) {
      const completed = state.completed + 1;
      const stageClear = state.itemIndex + 1 >= stage.pictures.length;
      const effects = [];
      const voices = stageClear ? praise(state, effects, true) : { happyIndex: state.happyIndex || 0, upsetIndex: state.upsetIndex || 0 };
      effects.push({ type: "pose", boy: stageClear ? "win" : "happy", drone: stageClear ? "hurt" : "hover" });
      if (stageClear) {
        return {
          state: Object.assign({}, state, voices, {
            completed: completed,
            keyIndex: 0,
            picturePrefix: "",
            phase: "stage-clear",
            showKeyboard: false,
            message: stage.name + " is done.",
            messageKind: "good"
          }),
          effects: effects
        };
      }
      effects.push({ type: "hear-item" });
      return {
        state: Object.assign({}, state, voices, {
          completed: completed,
          itemIndex: state.itemIndex + 1,
          keyIndex: 0,
          picturePrefix: "",
          showKeyboard: false,
          message: "",
          messageKind: "good"
        }),
        effects: effects
      };
    }

    function applyPicture(state, stage, key) {
      const picture = stage.pictures[state.itemIndex];
      const spells = spellingsFor(picture, stage);
      const yes = spells[0] === "Enter" ? (lesson.answerKey || "the sound") : spells.join(" or ");
      if (spells[0] === "Enter") {
        if (key !== "Enter") return wrongPicture(state, key, yes);
        return acceptPicture(state, stage);
      }
      const multi = spells.some(function (spell) { return spell.length > 1; });
      if (!multi) {
        if (key !== spells[0]) return wrongPicture(state, key, yes);
        return acceptPicture(state, stage);
      }
      const at = state.keyIndex || 0;
      const prefix = state.picturePrefix || "";
      const live = spells.filter(function (spell) { return spell.length > at && spell.slice(0, at) === prefix; });
      const nexts = [];
      live.forEach(function (spell) {
        const ch = spell.charAt(at);
        if (nexts.indexOf(ch) === -1) nexts.push(ch);
      });
      if (nexts.indexOf(key) === -1) return wrongPicture(state, key, yes);
      const nextPrefix = prefix + key;
      if (spells.indexOf(nextPrefix) === -1) {
        return {
          state: Object.assign({}, state, {
            keyIndex: at + 1,
            picturePrefix: nextPrefix,
            showKeyboard: false,
            message: "",
            messageKind: ""
          }),
          effects: []
        };
      }
      return acceptPicture(Object.assign({}, state, { keyIndex: 0, picturePrefix: "" }), stage);
    }

    function pictureChoices(state) {
      const stage = stageOf(state);
      if (!stage || stage.kind !== "picture") return [];
      const picture = stage.pictures[state.itemIndex];
      if (!picture) return [];
      if (picture.answer === "Enter") {
        const target = String(stage.target || lesson.answerKey || "");
        const decoy = (target === "ou" || target === "ow" || target === "ou/ow") ? "o" : target.charAt(0);
        return decoy ? [decoy] : [];
      }
      const spells = spellingsFor(picture, stage);
      const at = state.keyIndex || 0;
      const prefix = state.picturePrefix || "";
      const keys = [];
      spells.forEach(function (spell) {
        if (spell.length > at && spell.slice(0, at) === prefix) {
          const ch = spell.charAt(at);
          if (keys.indexOf(ch) === -1) keys.push(ch);
        }
      });
      return keys;
    }

    return {
      lesson: lesson,
      FATHER_LINE: lesson.father ? lesson.father.text : "",
      RESETS: RESETS,
      STAGES: STAGES,
      PICTURES_BEGIN: (STAGES.filter(function (s) { return s.ask === "begin"; })[0] || {}).pictures || [],
      PICTURES_MIDDLE: (STAGES.filter(function (s) { return s.ask === "middle"; })[0] || {}).pictures || [],
      lineSpec: lineSpec,
      flatten: flatten,
      spokenItems: spokenItems,
      spokenParts: spokenParts,
      itemAtKey: itemAtKey,
      currentSpeech: currentSpeech,
      soundForStep: soundForStep,
      newState: newState,
      startLesson: startLesson,
      beginLesson: beginLesson,
      continueLesson: continueLesson,
      advanceFilm: advanceFilm,
      replayOpen: replayOpen,
      keyboardVisible: keyboardVisible,
      boyAtDrone: boyAtDrone,
      canReplay: canReplay,
      applyKey: applyKey,
      pictureChoices: pictureChoices,
      nextStage: nextStage,
      progressOf: progressOf,
      lineHidden: lineHidden,
      stageOf: stageOf,
      effectPlan: effectPlan
    };
  }

  const api = {
    RESETS: RESETS,
    REVIEW_OPEN: REVIEW_OPEN,
    REVIEW_END: REVIEW_END,
    notReadyCopy: notReadyCopy,
    compileLesson: compileLesson,
    createLesson: createLesson,
    createSpeechChain: createSpeechChain,
    effectPlan: effectPlan,
    runPlan: runPlan
  };

  if (typeof window !== "undefined") window.OO = api;
  if (typeof globalThis !== "undefined") globalThis.OO = api;
})();
