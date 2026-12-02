/* Teacher gate for this lesson player only.
   Students play the open lesson in stage order.
   The next lesson, including a review, stays closed until a teacher checks the one before it.
   The password is compared after trimming spaces. It is case-sensitive. */
(function () {
  const STORAGE_KEY = "oo-game-try-progress-v1";
  const SESSION_KEY = "oo-game-try-teacher-v1";

  function passwordOk(text) {
    return String(text == null ? "" : text).trim() === "MRJ43";
  }

  function blank() {
    return { teacher: false, finished: {}, checked: {}, reached: {} };
  }

  function copyFlags(src) {
    const out = {};
    if (!src) return out;
    Object.keys(src).forEach(function (key) {
      if (src[key]) out[key] = true;
    });
    return out;
  }

  function copyReached(src) {
    const out = {};
    if (!src) return out;
    Object.keys(src).forEach(function (key) {
      const n = src[key];
      if (typeof n === "number" && n >= 0) out[key] = n;
    });
    return out;
  }

  function copy(progress) {
    const src = progress || {};
    return {
      teacher: !!src.teacher,
      finished: copyFlags(src.finished),
      checked: copyFlags(src.checked),
      reached: copyReached(src.reached)
    };
  }

  function sessionOn(session) {
    if (!session) return false;
    try {
      return session.getItem(SESSION_KEY) === "yes";
    } catch (err) {
      return false;
    }
  }

  function load(storage, session) {
    let progress = blank();
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw) progress = copy(JSON.parse(raw));
      } catch (err) {
        progress = blank();
      }
    }
    progress.teacher = sessionOn(session);
    return progress;
  }

  function save(storage, session, progress) {
    let prior = {};
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw) prior = JSON.parse(raw) || {};
      } catch (err) {
        prior = {};
      }
    }
    const disk = copy(progress);
    const next = Object.assign({}, prior, {
      finished: disk.finished,
      checked: disk.checked,
      reached: disk.reached,
      teacher: false
    });
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (err) {}
    }
    if (!session) return;
    try {
      if (progress && progress.teacher) session.setItem(SESSION_KEY, "yes");
      else session.removeItem(SESSION_KEY);
    } catch (err) {}
  }

  function login(progress, text) {
    const next = copy(progress);
    if (!passwordOk(text)) return { ok: false, progress: next };
    next.teacher = true;
    return { ok: true, progress: next };
  }

  function logout(progress) {
    const next = copy(progress);
    next.teacher = false;
    return next;
  }

  function isTeacher(progress) {
    return !!(progress && progress.teacher);
  }

  function isFinished(progress, id) {
    return !!(progress && progress.finished && progress.finished[id]);
  }

  function isChecked(progress, id) {
    return !!(progress && progress.checked && progress.checked[id]);
  }

  function reachedOf(progress, id) {
    const n = progress && progress.reached ? progress.reached[id] : -1;
    return typeof n === "number" && n >= 0 ? n : -1;
  }

  function noteReached(progress, id, index) {
    const next = copy(progress);
    if (!id || typeof index !== "number" || index < 0) return next;
    const prev = typeof next.reached[id] === "number" ? next.reached[id] : -1;
    if (index > prev) next.reached[id] = index;
    return next;
  }

  function markFinished(progress, id) {
    const next = copy(progress);
    if (!id) return next;
    next.finished[id] = true;
    return next;
  }

  function checkLesson(progress, id) {
    const next = copy(progress);
    if (!next.teacher || !id || !next.finished[id]) return next;
    next.checked[id] = true;
    return next;
  }

  function repeatLesson(progress, id) {
    const next = copy(progress);
    if (!next.teacher || !id) return next;
    delete next.finished[id];
    delete next.checked[id];
    delete next.reached[id];
    return next;
  }

  function previousId(sequence, id) {
    const list = sequence || [];
    const i = list.indexOf(id);
    if (i <= 0) return "";
    return list[i - 1];
  }

  function lessonOpen(progress, id, sequence) {
    if (!id) return false;
    if (isTeacher(progress)) return true;
    const list = sequence || [];
    const i = list.indexOf(id);
    if (i < 0) return true;
    for (let k = 0; k < i; k += 1) {
      if (!isChecked(progress, list[k])) return false;
    }
    return true;
  }

  function frontId(progress, sequence) {
    const list = sequence || [];
    let open = list[0] || "";
    for (let i = 0; i < list.length; i += 1) {
      if (!lessonOpen(progress, list[i], list)) break;
      open = list[i];
    }
    return open;
  }

  function pendingCheckId(progress, sequence) {
    const list = sequence || [];
    for (let i = 0; i < list.length; i += 1) {
      const id = list[i];
      if (!isFinished(progress, id)) return "";
      if (!isChecked(progress, id)) return id;
    }
    return "";
  }

  function stageOpen(progress, id, stageIndex, fatherHeard) {
    if (isTeacher(progress)) return true;
    if (!fatherHeard) return false;
    if (typeof stageIndex !== "number" || stageIndex < 0) return false;
    return stageIndex <= reachedOf(progress, id);
  }

  function waitCopy(progress, id, sequence) {
    const prev = previousId(sequence, id);
    if (prev && isFinished(progress, prev)) return "You finished the one before this. Your teacher will open this one.";
    return "This one is not open yet. Finish the one before it. Then your teacher will open it.";
  }

  function teacherSkip(progress, api, state) {
    const kept = copy(progress);
    if (!isTeacher(progress) || !api || !state || state.phase !== "play") {
      return { state: state, effects: [], progress: kept };
    }
    const held = Object.assign({}, state, { phase: "stage-clear", showKeyboard: false });
    const out = api.continueLesson(held);
    let next = kept;
    if (out.state && out.state.phase === "play") next = noteReached(next, api.lesson.id, out.state.stageIndex);
    if (out.state && out.state.phase === "all-clear") next = markFinished(next, api.lesson.id);
    return { state: out.state, effects: out.effects || [], progress: next };
  }

  function goToStage(progress, api, state, stageIndex) {
    const kept = copy(progress);
    if (!api || !state || typeof stageIndex !== "number") return { state: state, effects: [], progress: kept };
    if (stageIndex < 0 || stageIndex >= api.STAGES.length) return { state: state, effects: [], progress: kept };
    if (!stageOpen(progress, api.lesson.id, stageIndex, !!state.fatherHeard)) {
      return { state: state, effects: [], progress: kept };
    }
    const carry = {
      fatherHeard: true,
      teaseIndex: state.teaseIndex || 0,
      happyIndex: state.happyIndex || 0,
      upsetIndex: state.upsetIndex || 0
    };
    const nextState = api.newState(stageIndex, carry);
    return {
      state: nextState,
      effects: [{ type: "stage-open", name: api.STAGES[stageIndex].name }],
      progress: noteReached(kept, api.lesson.id, stageIndex)
    };
  }

  const api = {
    STORAGE_KEY: STORAGE_KEY,
    SESSION_KEY: SESSION_KEY,
    passwordOk: passwordOk,
    blank: blank,
    copy: copy,
    load: load,
    save: save,
    login: login,
    logout: logout,
    isTeacher: isTeacher,
    isFinished: isFinished,
    isChecked: isChecked,
    reachedOf: reachedOf,
    noteReached: noteReached,
    markFinished: markFinished,
    checkLesson: checkLesson,
    repeatLesson: repeatLesson,
    previousId: previousId,
    lessonOpen: lessonOpen,
    frontId: frontId,
    pendingCheckId: pendingCheckId,
    stageOpen: stageOpen,
    waitCopy: waitCopy,
    teacherSkip: teacherSkip,
    goToStage: goToStage
  };

  if (typeof window !== "undefined") window.OOGate = api;
  if (typeof globalThis !== "undefined") globalThis.OOGate = api;
})();
