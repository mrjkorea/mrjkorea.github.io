/* Teacher mode for the whole test game (story and lessons).
   Password MRJ43, case-sensitive, trimmed. Tools live in this tab only.
   Progress is saved. The password and the teacher flag are not. */
const STORAGE_KEY = "oo-game-try-progress-v1";
const SESSION_KEY = "oo-game-try-teacher-v1";
const PASSWORD = "MRJ43";

const PLACES = [
  ["L01", "01-france", "France", "f"],
  ["L02", "02-amsterdam", "Amsterdam", "short a"],
  ["L03", "03-taiwan", "Taiwan", "t"],
  ["L04", "04-canada", "Canada", "c"],
  ["L05", "05-japan", "Japan", "j"],
  ["L06", "06-haiti", "Haiti", "h"],
  ["L07", "07-india", "India", "short i"],
  ["L08", "08-singapore", "Singapore", "s"],
  ["L09", "09-korea", "Korea", "k"],
  ["L10", "10-athens", "Athens", "th"],
  ["L11", "11-dubai", "Dubai", "d"],
  ["L12", "12-nigeria", "Nigeria", "n"],
  ["L13", "13-rio-de-janeiro", "Rio de Janeiro", "r"],
  ["L14", "14-denmark", "Denmark", "short e"],
  ["L15", "15-freeport", "Freeport", "ee"],
  ["L16", "16-lake-titicaca", "Lake Titicaca", "a-e"],
  ["L17", "17-iceland", "Iceland", "i-e"],
  ["L18", "18-shanghai", "Shanghai", "sh"],
  ["L19", "19-chile", "Chile", "ch"],
  ["L20", "20-oslo", "Oslo", "short o"],
  ["L21", "21-rome", "Rome", "o-e"],
  ["L22", "22-lisbon", "Lisbon", "l"],
  ["L23", "23-prague", "Prague", "p"],
  ["L24", "24-hungary", "Hungary", "short u"],
  ["L25", "25-ghana", "Ghana", "g"],
  ["L26", "26-cuba", "Cuba", "u-e"],
  ["L27", "27-mexico", "Mexico", "m"],
  ["L28", "28-berlin", "Berlin", "b"],
  ["L29", "29-wellington", "Wellington", "w"],
  ["L30", "30-whitby", "Whitby", "wh"],
  ["L31", "31-vietnam", "Vietnam", "v"],
  ["L32", "32-queensland", "Queensland", "qu"],
  ["L33", "33-yemen", "Yemen", "y"],
  ["L34", "34-zurich", "Zurich", "z"],
  ["L35", "35-cook-islands", "Cook Islands", "short oo"],
  ["L36", "36-waterloo", "Waterloo", "long oo"],
  ["L37", "37-mawlamyine", "Mawlamyine", "aw"],
  ["L38", "38-south-africa", "South Africa", "ou/ow"],
  ["L39", "39-bangkok", "Bangkok", "ng"],
  ["L40", "40-phoenix", "Phoenix", "x"]
];

const LESSON_PARTS = [
  "flight",
  "arrival",
  "greeting",
  "friend",
  "history",
  "meet",
  "practice",
  "pictures-a",
  "pictures-b",
  "challenge",
  "key-won"
];

const REVIEW_PARTS = [
  "review-film",
  "meet",
  "practice",
  "pictures-a",
  "pictures-b",
  "challenge"
];

const LANGS = ["en", "ko", "zh-Hans", "ja", "es", "hi", "de", "vi", "pt-BR", "id", "fr", "ar", "tr", "it", "pl"];

const STRINGS = {
  "teacher.button": "Teacher",
  "teacher.password": "Teacher password",
  "teacher.go": "Go",
  "teacher.back": "Back",
  "teacher.wrong": "That is not the teacher password.",
  "teacher.on": "Teacher is on.",
  "teacher.off": "Teacher off",
  "teacher.skip": "Skip this part",
  "teacher.goto": "Go to",
  "teacher.again": "Do again",
  "teacher.check": "Check",
  "teacher.checked": "Checked. The next one is open.",
  "teacher.checkedLast": "Checked.",
  "teacher.checkedMark": "Checked",
  "teacher.finishFirst": "Finish this one first. Then you can check it.",
  "teacher.againNote": "This one has to be done again.",
  "teacher.waitFinished": "You finished the one before this. Your teacher will open this one.",
  "teacher.waitClosed": "This one is not open yet. Finish the one before it. Then your teacher will open it.",
  "teacher.studentHint": "You finished. Your teacher will open the next one.",
  "teacher.teacherHint": "Tap Check to open the next one.",
  "teacher.oneDay": "One letter a day. The next one opens after you check this one.",
  "teacher.lockOn": "Lock is on. The child waits until you check this place.",
  "teacher.lockOff": "Lock is off. The next place opens when this one is finished.",
  "teacher.lesson": "Lesson",
  "teacher.part": "Part",
  "teacher.now": "Now",
  "teacher.review": "Review {n}",
  "teacher.opening": "Opening",
  "teacher.ending": "Ending",
  "teacher.play": "Play",
  "teacher.done": "Done",
  "teacher.notYet": "Not yet",
  "teacher.partDone": "This part is done",
  "teacher.part.flight": "Balloon flight",
  "teacher.part.arrival": "Arrival",
  "teacher.part.greeting": "Greeting",
  "teacher.part.friend": "The key",
  "teacher.part.history": "History",
  "teacher.part.meet": "Meet the key",
  "teacher.part.practice": "Practice",
  "teacher.part.pictures-a": "Pictures A",
  "teacher.part.pictures-b": "Pictures B",
  "teacher.part.challenge": "Challenge",
  "teacher.part.key-won": "Key won",
  "teacher.part.review-film": "Review film",
  "teacher.part.opening": "Opening",
  "teacher.part.ending": "Ending",
  "teacher.part.final-line": "Final line"
};

const PLACE_BY_ID = {};
const ID_BY_ALIAS = {};
PLACES.forEach(function (row) {
  PLACE_BY_ID[row[0]] = { id: row[0], folder: row[1], place: row[2], sound: row[3] };
  ID_BY_ALIAS[row[1]] = row[0];
  ID_BY_ALIAS[row[1].replace(/^\d{2}-/, "")] = row[0];
  ID_BY_ALIAS[row[2].toLowerCase()] = row[0];
});

const SEQUENCE = [];
for (let group = 0; group < 10; group += 1) {
  for (let step = 0; step < 4; step += 1) SEQUENCE.push(PLACES[group * 4 + step][0]);
  SEQUENCE.push("R" + String(group + 1).padStart(2, "0"));
}

function passwordOk(text) {
  return String(text == null ? "" : text).trim() === PASSWORD;
}

function canonical(id) {
  if (id == null) return "";
  const raw = String(id).trim();
  if (!raw) return "";
  const lower = raw.toLowerCase();
  if (lower === "opening" || lower === "ending") return lower;
  if (ID_BY_ALIAS[lower]) return ID_BY_ALIAS[lower];
  const lesson = lower.match(/^l\s*0*(\d{1,2})$/) || lower.match(/^l\s*0*(\d{1,2})-/);
  if (lesson) {
    const n = Number(lesson[1]);
    if (n >= 1 && n <= 40) return "L" + String(n).padStart(2, "0");
  }
  const review = lower.match(/^r\s*0*(\d{1,2})$/);
  if (review) {
    const n = Number(review[1]);
    if (n >= 1 && n <= 10) return "R" + String(n).padStart(2, "0");
  }
  return "";
}

function partsOf(id) {
  const canon = canonical(id);
  if (canon === "opening") return ["opening"];
  if (canon === "ending") return ["ending", "final-line"];
  if (canon.startsWith("R")) return REVIEW_PARTS.slice();
  if (PLACE_BY_ID[canon]) return LESSON_PARTS.slice();
  return [];
}

function normalizeLang(input) {
  const raw = String(input || "").trim().replace(/_/g, "-");
  if (!raw) return "en";
  const lower = raw.toLowerCase();
  if (lower === "zh" || lower.startsWith("zh-hans") || lower === "zh-cn" || lower === "zh-sg") return "zh-Hans";
  if (lower.startsWith("pt")) return "pt-BR";
  const exact = LANGS.find(function (lang) { return lang.toLowerCase() === lower; });
  if (exact) return exact;
  const base = lower.split("-")[0];
  const short = LANGS.find(function (lang) { return lang.toLowerCase() === base; });
  return short || "en";
}

const UI_ALIAS = {
  "ui.action.teacher": "teacher.button",
  "ui.teacher.button": "teacher.button",
  "ui.teacher.password": "teacher.password",
  "ui.teacher.wrong": "teacher.wrong"
};

function pickTeacherStrings(data) {
  const out = {};
  if (!data || typeof data !== "object") return out;
  Object.keys(UI_ALIAS).forEach(function (key) {
    if (typeof data[key] === "string" && data[key].trim()) out[UI_ALIAS[key]] = data[key];
  });
  Object.keys(data).forEach(function (key) {
    if (key.startsWith("teacher.") && typeof data[key] === "string" && data[key].trim()) out[key] = data[key];
  });
  const nested = data.teacher;
  if (nested && typeof nested === "object" && !Array.isArray(nested)) {
    Object.keys(nested).forEach(function (key) {
      if (typeof nested[key] === "string" && nested[key].trim()) out["teacher." + key] = nested[key];
    });
  }
  return out;
}

function blank() {
  return { teacher: false, finished: {}, checked: {}, reached: {}, cursor: null, lock: false };
}

export function createTeacher(options) {
  const opts = options || {};
  const storage = opts.localStorage || null;
  const session = opts.sessionStorage || null;
  const doc = opts.document || null;
  const fetchImpl = opts.fetch === undefined ? (typeof fetch === "function" ? fetch : null) : opts.fetch;
  const location = opts.location || null;
  const target = opts.target || null;
  let progress = blank();
  let strings = {};
  let lang = "en";
  let localeLoaded = false;
  let passOpen = false;
  let panelOpen = false;
  let noteKey = "";
  let hostRedraw = false;
  let focusPass = false;
  let uiLesson = "";
  let uiPart = "";
  let root = null;
  let listeners = [];

  function sessionOn() {
    if (!session) return false;
    try {
      return session.getItem(SESSION_KEY) === "yes";
    } catch (err) {
      return false;
    }
  }

  function sanitize(src) {
    const next = blank();
    if (!src || typeof src !== "object") return next;
    const finished = src.finished || {};
    const checked = src.checked || {};
    const partReached = src.partReached || {};
    Object.keys(finished).forEach(function (key) {
      const id = canonical(key);
      if (id && finished[key]) next.finished[id] = true;
    });
    Object.keys(checked).forEach(function (key) {
      const id = canonical(key);
      if (id && checked[key]) next.checked[id] = true;
    });
    Object.keys(partReached).forEach(function (key) {
      const id = canonical(key);
      const n = partReached[key];
      if (!id || typeof n !== "number" || !Number.isFinite(n) || n < 0) return;
      const max = Math.max(0, partsOf(id).length - 1);
      next.reached[id] = Math.min(Math.floor(n), max);
    });
    if (src.cursor && typeof src.cursor === "object") {
      const id = canonical(src.cursor.id);
      const list = partsOf(id);
      if (id && list.indexOf(src.cursor.part) >= 0) next.cursor = { id: id, part: src.cursor.part };
    }
    if (Array.isArray(src.doneIds)) {
      src.doneIds.forEach(function (id) {
        const canon = canonical(id);
        if (canon) next.finished[canon] = true;
      });
    }
    next.lock = src.lock === true;
    return next;
  }

  function load() {
    let next = blank();
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw) next = sanitize(JSON.parse(raw));
      } catch (err) {
        next = blank();
      }
    }
    next.teacher = sessionOn();
    return next;
  }

  function doneIds() {
    const ids = [];
    order().forEach(function (id) {
      if (progress.finished[id]) ids.push(id);
    });
    return ids;
  }

  function save() {
    let prior = {};
    if (storage) {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw) prior = JSON.parse(raw) || {};
      } catch (err) {
        prior = {};
      }
    }
    const disk = Object.assign({}, prior, {
      version: 1,
      finished: Object.assign({}, progress.finished),
      checked: Object.assign({}, progress.checked),
      doneIds: doneIds(),
      partReached: Object.assign({}, progress.reached),
      cursor: progress.cursor ? { id: progress.cursor.id, part: progress.cursor.part } : null,
      lock: !!progress.lock
    });
    delete disk.teacher;
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(disk));
      } catch (err) {}
    }
    if (!session) return;
    try {
      if (progress.teacher) session.setItem(SESSION_KEY, "yes");
      else session.removeItem(SESSION_KEY);
    } catch (err) {}
  }

  function text(key) {
    if (strings && typeof strings[key] === "string" && strings[key].trim()) return strings[key];
    return Object.prototype.hasOwnProperty.call(STRINGS, key) ? STRINGS[key] : key;
  }

  function partLabel(part) {
    const value = text("teacher.part." + part);
    return value === "teacher.part." + part ? part : value;
  }

  function label(id) {
    const canon = canonical(id);
    if (!canon) return "";
    const custom = text("teacher.place." + canon);
    if (custom !== "teacher.place." + canon) return custom;
    if (canon === "opening") return text("teacher.opening");
    if (canon === "ending") return text("teacher.ending");
    if (canon.charAt(0) === "R") {
      const n = String(Number(canon.slice(1)));
      const pattern = text("teacher.review");
      const name = pattern.indexOf("{n}") >= 0 ? pattern.replace("{n}", n) : (pattern + " " + n);
      return canon + " · " + name;
    }
    const row = PLACE_BY_ID[canon];
    if (!row) return canon;
    return canon + " · " + row.place + " · " + row.sound;
  }

  function isOn() {
    return !!progress.teacher;
  }

  function isFinished(id) {
    const canon = canonical(id);
    return !!(canon && progress.finished[canon]);
  }

  function isChecked(id) {
    const canon = canonical(id);
    return !!(canon && progress.checked[canon]);
  }

  function reachedOf(id) {
    const canon = canonical(id);
    const n = canon ? progress.reached[canon] : -1;
    return typeof n === "number" && n >= 0 ? n : -1;
  }

  function earlierReady(id) {
    if (progress.lock) return !!progress.checked[id];
    return !!(progress.finished[id] || progress.checked[id]);
  }

  function openForStudent(id) {
    const canon = canonical(id);
    if (!canon) return false;
    if (canon === "opening") return true;
    if (canon === "ending") return earlierReady("R10");
    const index = SEQUENCE.indexOf(canon);
    if (index < 0) return false;
    for (let i = 0; i < index; i += 1) {
      if (!earlierReady(SEQUENCE[i])) return false;
    }
    return true;
  }

  function refresh() {
    progress = load();
  }

  function canOpen(id) {
    // The shell writes the same key from this tab, which does not fire a
    // storage event, so the copy loaded at startup can be behind the disk.
    refresh();
    if (!canonical(id)) return false;
    if (progress.teacher) return true;
    return openForStudent(id);
  }

  function partOpen(id, part) {
    const canon = canonical(id);
    const list = partsOf(canon);
    const index = list.indexOf(part);
    if (!canon || index < 0) return false;
    if (progress.teacher) return true;
    if (!canOpen(canon)) return false;
    if (progress.finished[canon]) return true;
    const reached = reachedOf(canon);
    return index === 0 || index <= reached;
  }

  function indexOfId(id) {
    if (id === "opening") return -1;
    if (id === "ending") return SEQUENCE.length;
    return SEQUENCE.indexOf(id);
  }

  function nextId(id) {
    const canon = canonical(id);
    if (!canon || canon === "ending") return "";
    if (canon === "opening") return "L01";
    const index = SEQUENCE.indexOf(canon);
    if (index < 0) return "";
    if (index + 1 < SEQUENCE.length) return SEQUENCE[index + 1];
    return "ending";
  }

  function previousId(id) {
    const canon = canonical(id);
    if (canon === "L01") return "opening";
    if (canon === "ending") return "R10";
    const index = SEQUENCE.indexOf(canon);
    if (index <= 0) return "";
    return SEQUENCE[index - 1];
  }

  function currentId() {
    if (progress.cursor && canonical(progress.cursor.id)) return progress.cursor.id;
    return "L01";
  }

  function cursorPartIndex(canon) {
    const list = partsOf(canon);
    if (!list.length) return -1;
    if (progress.cursor && progress.cursor.id === canon) {
      const index = list.indexOf(progress.cursor.part);
      if (index >= 0) return index;
    }
    const reached = reachedOf(canon);
    if (reached >= 0 && reached < list.length) return reached;
    return 0;
  }

  function frontierIndex(canon) {
    const reached = reachedOf(canon);
    return reached < 0 ? 0 : reached;
  }

  function current() {
    const id = currentId();
    const list = partsOf(id);
    let part = list[0] || "";
    if (progress.cursor && progress.cursor.id === id && list.indexOf(progress.cursor.part) >= 0) {
      part = progress.cursor.part;
    }
    return {
      id: id,
      part: part,
      open: canOpen(id),
      finished: !!progress.finished[id],
      checked: !!progress.checked[id],
      teacher: !!progress.teacher
    };
  }

  function showCursor() {
    const here = current();
    if (!here.id) return;
    uiLesson = here.id;
    uiPart = here.part;
  }

  function emit(detail) {
    const payload = Object.assign({ type: "oo-teacher", source: "oo-game-try-teacher", teacher: !!progress.teacher }, detail);
    listeners.slice().forEach(function (fn) {
      try { fn(payload); } catch (err) {}
    });
    if (target && typeof target.dispatchEvent === "function" && typeof target.CustomEvent === "function") {
      try {
        target.dispatchEvent(new target.CustomEvent("oo-teacher", { detail: payload }));
      } catch (err) {}
    }
    try {
      if (target && target.parent && target.parent !== target && typeof target.parent.postMessage === "function") {
        target.parent.postMessage(payload, "*");
      }
    } catch (err) {}
  }

  function reveal() {
    panelOpen = true;
    if (!progress.teacher) {
      passOpen = true;
      focusPass = true;
    }
    if (doc && doc.body) mount(doc.body);
    render();
  }

  function redrawHost() {
    if (!doc || hostRedraw || typeof doc.getElementById !== "function") return;
    const button = doc.getElementById("teacher-open");
    if (!button || typeof button.click !== "function") return;
    hostRedraw = true;
    try { button.click(); }
    catch (err) {}
    finally { hostRedraw = false; }
  }

  function open(password) {
    if (password == null || hostRedraw) {
      if (!hostRedraw) reveal();
      return isOn();
    }
    if (!passwordOk(password)) {
      noteKey = "teacher.wrong";
      focusPass = true;
      reveal();
      return false;
    }
    if (progress.teacher) {
      panelOpen = true;
      passOpen = false;
      if (doc && doc.body) mount(doc.body);
      render();
      return true;
    }
    progress.teacher = true;
    passOpen = false;
    panelOpen = true;
    noteKey = "";
    save();
    if (doc && doc.body) mount(doc.body);
    render();
    emit({ action: "on" });
    redrawHost();
    return true;
  }

  function studentFront() {
    for (let i = 0; i < SEQUENCE.length; i += 1) {
      const id = SEQUENCE[i];
      if (!openForStudent(id)) break;
      if (!earlierReady(id)) return id;
    }
    if (openForStudent("ending") && !earlierReady("ending")) return "ending";
    return "L01";
  }

  function setLock(on) {
    if (!progress.teacher) return false;
    progress.lock = !!on;
    noteKey = progress.lock ? "teacher.lockOn" : "teacher.lockOff";
    save();
    render();
    return true;
  }

  function restoreStudentCursor() {
    const id = progress.cursor && progress.cursor.id;
    if (id && openForStudent(id)) return;
    const front = studentFront();
    const list = partsOf(front);
    const reached = reachedOf(front);
    const index = reached >= 0 ? Math.min(reached, Math.max(0, list.length - 1)) : 0;
    progress.cursor = { id: front, part: list[index] || "" };
  }

  function off() {
    const was = progress.teacher;
    progress.teacher = false;
    passOpen = false;
    panelOpen = false;
    noteKey = "";
    if (was) restoreStudentCursor();
    save();
    render();
    if (was) {
      emit({ action: "off", id: currentId(), part: current().part });
      redrawHost();
    }
  }

  function markFinished(id) {
    const canon = canonical(id);
    if (!canon) return false;
    refresh();
    if (!progress.teacher && !openForStudent(canon)) return false;
    progress.finished[canon] = true;
    const list = partsOf(canon);
    if (list.length) progress.reached[canon] = list.length - 1;
    save();
    render();
    emit({ action: "finished", id: canon, finished: true, nextId: nextId(canon) });
    return true;
  }

  function markChecked(id) {
    const canon = canonical(id);
    if (!progress.teacher || !canon) return false;
    progress.finished[canon] = true;
    const list = partsOf(canon);
    if (list.length) progress.reached[canon] = list.length - 1;
    progress.checked[canon] = true;
    const next = nextId(canon);
    noteKey = next ? "teacher.checked" : "teacher.checkedLast";
    save();
    render();
    emit({ action: "check", id: canon, nextId: next, finished: true });
    redrawHost();
    return true;
  }

  function doAgain(id) {
    const canon = canonical(id);
    if (!progress.teacher || !canon) return false;
    delete progress.finished[canon];
    delete progress.checked[canon];
    delete progress.reached[canon];
    const cursorId = progress.cursor && progress.cursor.id;
    if (!cursorId || indexOfId(cursorId) >= indexOfId(canon)) {
      progress.cursor = { id: canon, part: partsOf(canon)[0] || "" };
    }
    noteKey = "teacher.againNote";
    save();
    showCursor();
    render();
    emit({ action: "again", id: canon, part: partsOf(canon)[0] || "", nextId: nextId(canon) });
    redrawHost();
    return true;
  }

  function setCursor(id, part) {
    const canon = canonical(id);
    const list = partsOf(canon);
    if (!canon || !list.length) return false;
    const partName = list.indexOf(part) >= 0 ? part : list[0];
    if (!progress.teacher && !partOpen(canon, partName)) return false;
    const index = list.indexOf(partName);
    progress.cursor = { id: canon, part: partName };
    if (index >= 0) progress.reached[canon] = Math.max(reachedOf(canon), index);
    save();
    showCursor();
    render();
    return true;
  }

  function goTo(id, part) {
    if (!progress.teacher) return false;
    const canon = canonical(id);
    const list = partsOf(canon);
    if (!canon || !list.length) return false;
    const partName = list.indexOf(part) >= 0 ? part : list[0];
    const index = list.indexOf(partName);
    progress.cursor = { id: canon, part: partName };
    progress.reached[canon] = Math.max(reachedOf(canon), index);
    uiLesson = canon;
    uiPart = partName;
    noteKey = "";
    panelOpen = true;
    save();
    render();
    emit({ action: "goto", id: canon, part: partName, partIndex: index, finished: !!progress.finished[canon] });
    return true;
  }

  function skip(id) {
    if (!progress.teacher) return false;
    const canon = canonical(id) || currentId();
    const list = partsOf(canon);
    if (!canon || !list.length || progress.finished[canon]) return false;
    const index = cursorPartIndex(canon);
    if (index < 0) return false;
    noteKey = "";
    if (index >= list.length - 1) {
      progress.cursor = { id: canon, part: list[index] };
      progress.reached[canon] = index;
      progress.finished[canon] = true;
      save();
      showCursor();
      render();
      emit({ action: "skip", id: canon, part: list[index], partIndex: index, finished: true, nextId: nextId(canon) });
      return true;
    }
    const nextPart = list[index + 1];
    const nextIndex = index + 1;
    progress.cursor = { id: canon, part: nextPart };
    progress.reached[canon] = Math.max(reachedOf(canon), nextIndex);
    save();
    showCursor();
    render();
    emit({ action: "skip", id: canon, part: nextPart, partIndex: nextIndex, finished: false, nextId: nextId(canon) });
    return true;
  }

  function completePart(id, part) {
    const canon = canonical(id) || currentId();
    const list = partsOf(canon);
    if (!canon || !list.length) return { ok: false, id: canon || "" };
    if (!progress.teacher && !canOpen(canon)) return { ok: false, id: canon };
    const named = part ? list.indexOf(String(part)) : cursorPartIndex(canon);
    if (part && named < 0) return { ok: false, id: canon };
    const index = named < 0 ? 0 : named;
    const frontier = frontierIndex(canon);
    if (index > frontier) return { ok: false, id: canon, part: list[index] };
    if (index < frontier) {
      return { ok: true, id: canon, part: list[index], finished: !!progress.finished[canon], advanced: false };
    }
    if (index >= list.length - 1) {
      progress.finished[canon] = true;
      progress.reached[canon] = index;
      progress.cursor = { id: canon, part: list[index] };
      noteKey = "";
      save();
      showCursor();
      render();
      emit({ action: "part", id: canon, part: list[index], partIndex: index, finished: true, nextId: nextId(canon) });
      return { ok: true, id: canon, part: list[index], finished: true, advanced: true };
    }
    const nextPart = list[index + 1];
    progress.reached[canon] = Math.max(reachedOf(canon), index + 1);
    progress.cursor = { id: canon, part: nextPart };
    noteKey = "";
    save();
    showCursor();
    render();
    emit({ action: "part", id: canon, part: nextPart, partIndex: index + 1, finished: false, nextId: nextId(canon) });
    return { ok: true, id: canon, part: nextPart, finished: false, advanced: true };
  }

  function waitCopy(id) {
    const canon = canonical(id);
    const prev = previousId(canon);
    if (prev && progress.finished[prev] && !progress.checked[prev]) return text("teacher.waitFinished");
    return text("teacher.waitClosed");
  }

  function hint(id) {
    const canon = canonical(id) || currentId();
    if (!canon) return "";
    if (!progress.teacher && !canOpen(canon)) return waitCopy(canon);
    if (progress.finished[canon] && !progress.checked[canon]) {
      return progress.teacher ? text("teacher.teacherHint") : text("teacher.studentHint");
    }
    return "";
  }

  function order() {
    return ["opening"].concat(SEQUENCE, ["ending"]);
  }

  function pendingCheckId() {
    for (let i = 0; i < SEQUENCE.length; i += 1) {
      const id = SEQUENCE[i];
      if (!progress.finished[id]) return "";
      if (!progress.checked[id]) return id;
    }
    if (progress.finished.ending && !progress.checked.ending) return "ending";
    return "";
  }

  function sameOrigin(event) {
    if (!event || !event.origin) return true;
    if (!target || !target.location || !target.location.origin) return true;
    return event.origin === target.location.origin || event.origin === "null";
  }

  function onMessage(event) {
    if (!sameOrigin(event)) return;
    const data = event && event.data;
    if (!data || data.type !== "oo-lesson-done" || typeof data.id !== "string") return;
    markFinished(data.id);
  }

  function onStorage(event) {
    if (!event) return;
    if (event.key !== STORAGE_KEY && event.key !== SESSION_KEY && event.key !== null) return;
    progress = load();
    render();
    emit({ action: "sync", id: currentId(), part: current().part });
  }

  function onKey(event) {
    if (!event || event.key !== "Escape" || !passOpen) return;
    passOpen = false;
    panelOpen = false;
    noteKey = "";
    if (typeof event.preventDefault === "function") event.preventDefault();
    render();
  }

  function detectLang() {
    try {
      if (location && location.search) {
        const query = new URLSearchParams(location.search).get("lang");
        if (query) return query;
      }
    } catch (err) {}
    if (doc && doc.documentElement && doc.documentElement.lang) return doc.documentElement.lang;
    return "en";
  }

  function loadStrings(nextLang) {
    lang = normalizeLang(nextLang);
    strings = {};
    localeLoaded = false;
    if (!fetchImpl) {
      render();
      return Promise.resolve();
    }
    let url = "";
    try {
      url = new URL("../content/locale/" + lang + ".ui.json", import.meta.url).href;
    } catch (err) {
      render();
      return Promise.resolve();
    }
    return Promise.resolve()
      .then(function () { return fetchImpl(url, { cache: "no-store" }); })
      .then(function (res) {
        if (!res || !res.ok || typeof res.json !== "function") return null;
        return res.json();
      })
      .then(function (data) {
        const picked = pickTeacherStrings(data);
        if (Object.keys(picked).length) {
          strings = picked;
          localeLoaded = true;
        }
        render();
      })
      .catch(function () {
        strings = {};
        localeLoaded = false;
        render();
      });
  }

  function button(useDoc, id, labelText, onClick, disabled) {
    const node = useDoc.createElement("button");
    node.type = "button";
    node.className = "oo-teacher-btn";
    node.id = id;
    node.textContent = labelText;
    if (disabled) node.disabled = true;
    node.addEventListener("click", onClick);
    return node;
  }

  function render() {
    if (!root) return;
    const useDoc = root.ownerDocument;
    const active = useDoc.activeElement;
    const typing = !!(active && active.id === "oo-teacher-pass");
    const typed = typing ? active.value : "";
    root.dir = lang === "ar" ? "rtl" : "ltr";
    root.lang = lang;
    root.dataset.teacher = progress.teacher ? "yes" : "no";
    root.dataset.lang = lang;
    root.replaceChildren();

    const fab = button(useDoc, "oo-teacher-open", text("teacher.button"), function () {
      if (!progress.teacher) {
        passOpen = true;
        panelOpen = true;
        noteKey = "";
        focusPass = true;
        render();
        return;
      }
      panelOpen = !panelOpen;
      render();
    });
    fab.className = "oo-teacher-fab";
    fab.setAttribute("aria-expanded", panelOpen ? "true" : "false");
    fab.setAttribute("aria-controls", "oo-teacher-panel");
    root.appendChild(fab);

    if (!panelOpen) return;

    const panel = useDoc.createElement("div");
    panel.className = "oo-teacher-panel";
    panel.id = "oo-teacher-panel";
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-label", text("teacher.button"));

    if (!progress.teacher) {
      const form = useDoc.createElement("form");
      form.id = "oo-teacher-form";
      form.addEventListener("submit", function (event) {
        if (event && typeof event.preventDefault === "function") event.preventDefault();
        const input = useDoc.getElementById("oo-teacher-pass");
        const value = input ? input.value : "";
        if (input) input.value = "";
        if (!open(value)) {
          noteKey = "teacher.wrong";
          focusPass = true;
          render();
        }
      });
      const input = useDoc.createElement("input");
      input.type = "password";
      input.id = "oo-teacher-pass";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("aria-label", text("teacher.password"));
      form.appendChild(input);
      form.appendChild(button(useDoc, "oo-teacher-go", text("teacher.go"), function () {}));
      const go = form.lastChild;
      go.type = "submit";
      form.appendChild(button(useDoc, "oo-teacher-cancel", text("teacher.back"), function () {
        passOpen = false;
        panelOpen = false;
        noteKey = "";
        render();
      }));
      panel.appendChild(form);
    } else {
      const here = current();
      const status = useDoc.createElement("p");
      status.className = "oo-teacher-status";
      status.textContent = text("teacher.on");
      panel.appendChild(status);
      const rule = useDoc.createElement("p");
      rule.className = "oo-teacher-rule";
      rule.textContent = progress.lock ? text("teacher.lockOn") : text("teacher.lockOff");
      panel.appendChild(rule);
      const now = useDoc.createElement("p");
      now.className = "oo-teacher-now";
      now.id = "oo-teacher-now";
      now.textContent = text("teacher.now") + ": " + label(here.id) + " · " + partLabel(here.part);
      panel.appendChild(now);
      panel.appendChild(button(useDoc, "oo-teacher-skip", text("teacher.skip"), function () {
        skip(currentId());
      }, !!progress.finished[here.id]));

      if (!uiLesson || !canonical(uiLesson)) uiLesson = pendingCheckId() || here.id;
      const lessonParts = partsOf(uiLesson);
      if (lessonParts.indexOf(uiPart) < 0) uiPart = lessonParts[0] || "";

      const lessonLabel = useDoc.createElement("label");
      lessonLabel.className = "oo-teacher-field";
      lessonLabel.textContent = text("teacher.lesson");
      const lessonPick = useDoc.createElement("select");
      lessonPick.id = "oo-teacher-lesson";
      order().forEach(function (id) {
        const option = useDoc.createElement("option");
        option.value = id;
        option.textContent = label(id);
        if (id === uiLesson) option.selected = true;
        lessonPick.appendChild(option);
      });
      lessonPick.addEventListener("change", function () {
        uiLesson = lessonPick.value;
        uiPart = partsOf(uiLesson)[0] || "";
        render();
      });
      lessonLabel.appendChild(lessonPick);
      panel.appendChild(lessonLabel);

      const partField = useDoc.createElement("label");
      partField.className = "oo-teacher-field";
      partField.textContent = text("teacher.part");
      const partPick = useDoc.createElement("select");
      partPick.id = "oo-teacher-part";
      lessonParts.forEach(function (part) {
        const option = useDoc.createElement("option");
        option.value = part;
        option.textContent = partLabel(part);
        if (part === uiPart) option.selected = true;
        partPick.appendChild(option);
      });
      partPick.addEventListener("change", function () { uiPart = partPick.value; });
      partField.appendChild(partPick);
      panel.appendChild(partField);

      const actions = useDoc.createElement("div");
      actions.className = "oo-teacher-actions";
      actions.appendChild(button(useDoc, "oo-teacher-goto", text("teacher.goto"), function () {
        goTo(uiLesson, uiPart);
      }));
      actions.appendChild(button(useDoc, "oo-teacher-again", text("teacher.again"), function () {
        doAgain(uiLesson);
      }));
      actions.appendChild(button(useDoc, "oo-teacher-check", text("teacher.check"), function () {
        if (!markChecked(uiLesson)) {
          noteKey = "teacher.finishFirst";
          render();
        }
      }));
      actions.appendChild(button(useDoc, "oo-teacher-lock", progress.lock ? text("teacher.lockOn") : text("teacher.lockOff"), function () {
        setLock(!progress.lock);
      }));
      panel.appendChild(actions);
      panel.appendChild(button(useDoc, "oo-teacher-off", text("teacher.off"), function () { off(); }));
    }

    const message = noteKey ? text(noteKey) : hint(currentId());
    if (message) {
      const note = useDoc.createElement("p");
      note.className = "oo-teacher-note";
      note.id = "oo-teacher-note";
      note.setAttribute("aria-live", "polite");
      note.textContent = message;
      panel.appendChild(note);
    }
    root.appendChild(panel);

    const pass = useDoc.getElementById("oo-teacher-pass");
    if (pass && (typing || focusPass)) {
      if (typing) pass.value = typed;
      pass.focus();
    }
    focusPass = false;
  }

  function ensureCss(useDoc) {
    if (!useDoc || !useDoc.head || typeof useDoc.createElement !== "function") return;
    if (useDoc.querySelector && useDoc.querySelector("link[data-oo-teacher-css]")) return;
    const link = useDoc.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("./teacher.css", import.meta.url).href;
    link.setAttribute("data-oo-teacher-css", "1");
    useDoc.head.appendChild(link);
  }

  function mount(host) {
    const parent = host || (doc && doc.body);
    if (!parent) return null;
    const useDoc = parent.ownerDocument || doc;
    if (!useDoc) return null;
    if (root && root.isConnected) {
      if (root.parentNode !== parent) parent.appendChild(root);
      return root;
    }
    ensureCss(useDoc);
    root = useDoc.createElement("div");
    root.className = "oo-teacher";
    root.setAttribute("data-oo-teacher", "1");
    parent.appendChild(root);
    render();
    return root;
  }

  if (target && typeof target.addEventListener === "function") {
    target.addEventListener("storage", onStorage);
    target.addEventListener("message", onMessage);
    target.addEventListener("keydown", onKey);
  }

  progress = load();
  if (!progress.cursor) progress.cursor = { id: "L01", part: "flight" };
  const ready = loadStrings(opts.lang || detectLang());

  return {
    source: "oo-game-try-teacher",
    STORAGE_KEY: STORAGE_KEY,
    SESSION_KEY: SESSION_KEY,
    ready: ready,
    isOn: isOn,
    open: open,
    off: off,
    canOpen: canOpen,
    openForStudent: openForStudent,
    markChecked: markChecked,
    doAgain: doAgain,
    skip: skip,
    mount: mount,
    markFinished: markFinished,
    setLock: setLock,
    get lock() { return !!progress.lock; },
    completePart: completePart,
    partOpen: partOpen,
    goTo: goTo,
    setCursor: setCursor,
    current: current,
    on: function (fn) {
      if (typeof fn !== "function") return function () {};
      listeners.push(fn);
      return function () {
        listeners = listeners.filter(function (item) { return item !== fn; });
      };
    },
    get sequence() { return SEQUENCE.slice(); },
    order: order,
    parts: function (id) { return partsOf(id); },
    label: label,
    partLabel: partLabel,
    nextId: nextId,
    previousId: previousId,
    waitCopy: waitCopy,
    hint: hint,
    text: text,
    isFinished: isFinished,
    isChecked: isChecked,
    setLang: loadStrings,
    get lang() { return lang; },
    get usingLocale() { return localeLoaded; }
  };
}

export function install(win) {
  if (!win) return null;
  const api = createTeacher({
    localStorage: win.localStorage,
    sessionStorage: win.sessionStorage,
    document: win.document,
    fetch: typeof win.fetch === "function" ? win.fetch.bind(win) : null,
    location: win.location,
    target: win
  });
  win.OOTeacher = api;
  return api;
}

export { STORAGE_KEY, SESSION_KEY, SEQUENCE };

if (typeof window !== "undefined" && window.document) install(window);
