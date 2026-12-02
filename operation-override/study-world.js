/* Study World door for the published game.
   The shell, the teacher, and the lesson player keep writing oo-game-try-progress-v1.
   On this page that name is only an alias for operation-override-progress-v1:<studentId>.
   The shared oo-game-try-progress-v1 record is never read, copied, or removed.
   The shared oo-game-try-story-v1 record is not copied in and is not deleted. */
(function (global) {
  "use strict";

  var LEGACY_PROGRESS = "oo-game-try-progress-v1";
  var LEGACY_STORY = "oo-game-try-story-v1";
  var PREFIX = "operation-override-progress-v1:";
  var NOTED_PREFIX = "operation-override-noted-v1:";
  var PROGRAM = "operation-override";
  var NOTE_GAP_MS = 15000;
  var TEACHER_SESSION = "oo-game-try-teacher-v1";
  var STUB_SESSION = "oo-game-try-teacher-session";

  function progressKey(studentId) {
    return PREFIX + String(studentId == null ? "" : studentId).trim();
  }

  function itemIdFor(storyId) {
    var id = String(storyId || "");
    var lesson = /^L(\d{2})$/.exec(id);
    if (lesson) return "lesson-" + lesson[1];
    var review = /^R(\d{2})$/.exec(id);
    if (review) return "review-" + review[1];
    if (id === "ending") return "ending";
    return "";
  }

  function storyIdFor(itemId) {
    var lesson = /^lesson-(\d{2})$/.exec(itemId);
    if (lesson) return "L" + lesson[1];
    var review = /^review-(\d{2})$/.exec(itemId);
    if (review) return "R" + review[1];
    if (itemId === "ending") return "ending";
    return "";
  }

  function parseRecord(raw) {
    if (!raw) return null;
    try {
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
      return obj;
    } catch (err) {
      return null;
    }
  }

  function finishedIds(raw) {
    var out = {};
    var obj = parseRecord(raw);
    if (!obj) return out;
    if (obj.finished && typeof obj.finished === "object") {
      for (var key in obj.finished) {
        if (obj.finished[key]) out[key] = true;
      }
    }
    if (Array.isArray(obj.doneIds)) {
      for (var i = 0; i < obj.doneIds.length; i += 1) out[obj.doneIds[i]] = true;
    }
    return out;
  }

  function preferRemote(localRaw, remoteRaw) {
    var remote = parseRecord(remoteRaw);
    if (!remote) return false;
    var local = parseRecord(localRaw);
    if (!local) return true;
    var remoteAt = Number(remote.updatedAt) || 0;
    var localAt = Number(local.updatedAt) || 0;
    if (!remoteAt && !localAt) return false;
    return remoteAt > localAt;
  }

  function stamp(raw) {
    var obj = parseRecord(raw);
    if (!obj) return String(raw == null ? "" : raw);
    obj.updatedAt = Date.now();
    return JSON.stringify(obj);
  }

  function newItemIds(prevRaw, nextRaw) {
    var prev = finishedIds(prevRaw);
    var next = finishedIds(nextRaw);
    var items = [];
    for (var id in next) {
      if (!prev[id]) {
        var item = itemIdFor(id);
        if (item) items.push(item);
      }
    }
    return items;
  }

  function hookStorage(storage, name, wrapped) {
    var proto = Object.getPrototypeOf(storage);
    var raw = proto && proto[name];
    try {
      Object.defineProperty(storage, name, { configurable: true, writable: true, value: wrapped });
      if (storage[name] === wrapped) return;
    } catch (err) { /* Safari ignores an own-property override */ }
    if (!proto || typeof raw !== "function") return;
    Object.defineProperty(proto, name, {
      configurable: true,
      writable: true,
      value: function () {
        if (this !== storage) return raw.apply(this, arguments);
        return wrapped.apply(storage, arguments);
      }
    });
  }

  function installStorage(storage, options) {
    if (!storage || storage.__ooStudyPatched) return { claim: function () { return false; } };
    var opts = options || {};
    var studentId = typeof opts.studentId === "function" ? opts.studentId : function () { return opts.studentId || ""; };
    var onNote = typeof opts.onNote === "function" ? opts.onNote : function () {};
    var onWrite = typeof opts.onWrite === "function" ? opts.onWrite : function () {};
    var getItem = storage.getItem.bind(storage);
    var setItem = storage.setItem.bind(storage);
    var removeItem = storage.removeItem.bind(storage);

    function notedKey() {
      var student = String(studentId() || "").trim();
      return student ? NOTED_PREFIX + student : "";
    }

    function claim(itemId) {
      var key = notedKey();
      if (!key || !itemId) return false;
      var map = parseRecord(getItem(key)) || {};
      var now = Date.now();
      var at = Number(map[itemId]) || 0;
      if (at && now - at < NOTE_GAP_MS) return false;
      map[itemId] = now;
      try { setItem(key, JSON.stringify(map)); } catch (err) { /* the score still sends */ }
      return true;
    }

    function releaseClaim(itemId) {
      var key = notedKey();
      if (!key || !itemId) return;
      var map = parseRecord(getItem(key));
      if (!map || !map[itemId]) return;
      delete map[itemId];
      try { setItem(key, JSON.stringify(map)); } catch (err) {}
    }

    function rememberLoss(nextRaw) {
      var student = String(studentId() || "").trim();
      if (!student) return;
      var key = NOTED_PREFIX + student;
      var map = parseRecord(getItem(key));
      if (!map) return;
      var have = finishedIds(nextRaw);
      var changed = false;
      for (var item in map) {
        var story = storyIdFor(item);
        if (story && !have[story]) {
          delete map[item];
          changed = true;
        }
      }
      if (changed) {
        try { setItem(key, JSON.stringify(map)); } catch (err) {}
      }
    }

    var wrappedGet = function (key) {
      if (key === LEGACY_STORY) return null;
      if (key === LEGACY_PROGRESS) {
        var student = String(studentId() || "").trim();
        if (!student) return null;
        return getItem(progressKey(student));
      }
      return getItem(key);
    };
    var wrappedSet = function (key, value) {
      if (key === LEGACY_PROGRESS) {
        var student = String(studentId() || "").trim();
        if (!student) return;
        var real = progressKey(student);
        var text = stamp(value);
        setItem(real, text);
        onWrite(text);
        return;
      }
      return setItem(key, value);
    };
    var wrappedRemove = function (key) {
      if (key === LEGACY_STORY) return;
      if (key === LEGACY_PROGRESS) {
        var student = String(studentId() || "").trim();
        if (student) removeItem(progressKey(student));
        return;
      }
      return removeItem(key);
    };
    // Safari keeps the native localStorage methods, so an assignment does not
    // stick. Define the method on the object, and on its prototype if needed.
    hookStorage(storage, "getItem", wrappedGet);
    hookStorage(storage, "setItem", wrappedSet);
    hookStorage(storage, "removeItem", wrappedRemove);
    try {
      Object.defineProperty(storage, "__ooStudyPatched", { value: true });
    } catch (err) {
      storage.__ooStudyPatched = true;
    }
    return { claim: claim, release: releaseClaim, getItem: getItem, setItem: setItem };
  }

  var SCORE_SESSION = "operation-override-score-session";

  function localDate(now) {
    var date = now instanceof Date ? now : new Date();
    var month = date.getMonth() + 1;
    var day = date.getDate();
    return date.getFullYear() + "-" + (month < 10 ? "0" : "") + month + "-" + (day < 10 ? "0" : "") + day;
  }

  function startWordScore(stages) {
    var list = stages || [];
    var slots = [];
    list.forEach(function (stage, stageIndex) {
      if (!stage || stage.kind === "picture") return;
      (stage.lines || []).forEach(function (line, itemIndex) {
        var cursor = 0;
        (line || []).forEach(function (tok, tokenIndex) {
          var keys = 1;
          if (tok && tok.t === "os") keys = tok.n;
          else if (tok && tok.t === "word") keys = String(tok.w || "").length;
          if (tok && tok.t === "word" && keys > 0) {
            slots.push({ stageIndex: stageIndex, itemIndex: itemIndex, tokenIndex: tokenIndex, start: cursor, end: cursor + keys });
          }
          cursor += keys;
        });
      });
    });
    var clean = {};
    var dirty = {};
    function slotId(slot) {
      return slot.stageIndex + ":" + slot.itemIndex + ":" + slot.tokenIndex;
    }
    function spanAt(stageIndex, itemIndex, keyIndex) {
      for (var i = 0; i < slots.length; i += 1) {
        var slot = slots[i];
        if (slot.stageIndex === stageIndex && slot.itemIndex === itemIndex && keyIndex >= slot.start && keyIndex < slot.end) return slot;
      }
      return null;
    }
    function wipe(match) {
      Object.keys(clean).forEach(function (key) { if (match(key)) delete clean[key]; });
      Object.keys(dirty).forEach(function (key) { if (match(key)) delete dirty[key]; });
    }
    return {
      total: slots.length,
      reset: function () {
        clean = {};
        dirty = {};
      },
      cleanCount: function () {
        var count = 0;
        for (var i = 0; i < slots.length; i += 1) if (clean[slotId(slots[i])]) count += 1;
        return count;
      },
      observe: function (prev, next) {
        if (!prev || !next || prev.phase !== "play") return;
        var stage = list[prev.stageIndex];
        if (!stage || stage.kind === "picture") return;
        if (next.messageKind === "bad") {
          if (stage.pushback && next.itemIndex === 0 && next.keyIndex === 0) {
            wipe(function (key) { return key.indexOf(prev.stageIndex + ":") === 0; });
            return;
          }
          if (stage.hidden && next.keyIndex === 0 && next.itemIndex === prev.itemIndex) {
            wipe(function (key) { return key.indexOf(prev.stageIndex + ":" + prev.itemIndex + ":") === 0; });
            return;
          }
          var missed = spanAt(prev.stageIndex, prev.itemIndex, prev.keyIndex);
          if (missed) dirty[slotId(missed)] = true;
          return;
        }
        var was = spanAt(prev.stageIndex, prev.itemIndex, prev.keyIndex);
        if (!was) return;
        var moved = next.stageIndex !== prev.stageIndex || next.itemIndex !== prev.itemIndex || next.keyIndex !== prev.keyIndex || next.phase !== "play";
        if (!moved || next.keyIndex < was.end && next.itemIndex === prev.itemIndex && next.stageIndex === prev.stageIndex && next.phase === "play") return;
        var id = slotId(was);
        if (!dirty[id]) clean[id] = true;
        delete dirty[id];
      }
    };
  }

  function readScoreSession(store) {
    if (!store) return {};
    try {
      var parsed = JSON.parse(store.getItem(SCORE_SESSION) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function noteCompletion(itemId, scoreValue, scoreMax, sessionStore) {
    itemId = String(itemId || "");
    if (!/^lesson-\d{2}$/.test(itemId) && itemId !== "ending") return false;
    var store = sessionStore || (typeof sessionStorage !== "undefined" ? sessionStorage : null);
    var seen = readScoreSession(store);
    if (seen[itemId]) return false;
    var auth = typeof window !== "undefined" ? window.MRJ_AUTH : null;
    var student = "";
    try {
      if (auth && typeof auth.student === "function") student = auth.student();
    } catch (err) {
      student = "";
    }
    if (student && typeof student === "object") student = student.id;
    student = String(student || "").trim();
    if (!student || !auth || typeof auth.noteScore !== "function") {
      try {
        if (typeof window !== "undefined" && window.parent && window.parent !== window) {
          window.parent.postMessage({
            type: "oo-score",
            itemId: itemId,
            scoreValue: scoreValue,
            scoreMax: scoreMax
          }, window.location.origin);
        }
      } catch (err) {}
      return false;
    }
    var max = Math.max(0, Number(scoreMax) || 0);
    var value = Math.max(0, Number(scoreValue) || 0);
    if (value > max) value = max;
    seen[itemId] = true;
    if (store) {
      try { store.setItem(SCORE_SESSION, JSON.stringify(seen)); } catch (err) {}
    }
    window.MRJ_AUTH.noteScore({
      program: PROGRAM,
      itemId: itemId,
      scoreValue: value,
      scoreMax: max,
      localDate: localDate()
    });
    return true;
  }

  var api = {
    PROGRAM: PROGRAM,
    LEGACY_PROGRESS: LEGACY_PROGRESS,
    progressKey: progressKey,
    itemIdFor: itemIdFor,
    storyIdFor: storyIdFor,
    preferRemote: preferRemote,
    newItemIds: newItemIds,
    installStorage: installStorage,
    startWordScore: startWordScore,
    noteCompletion: noteCompletion,
    localDate: localDate
  };
  global.OOStudyWorld = api;

  if (!global.document || !global.document.createElement) return;

  var started = false;
  var bootSrc = "";
  var scripts = global.document.getElementsByTagName("script");
  for (var s = scripts.length - 1; s >= 0; s -= 1) {
    var src = scripts[s].getAttribute("src") || "";
    if (src.indexOf("study-world.js") !== -1) {
      bootSrc = scripts[s].getAttribute("data-oo-boot") || "";
      break;
    }
  }

  function asId(value) {
    if (value && typeof value === "object") return String(value.id || "").trim();
    return String(value || "").trim();
  }

  function studentFrom(auth) {
    try {
      if (auth && typeof auth.student === "function") return asId(auth.student());
    } catch (err) {}
    return "";
  }

  function currentStudent() {
    var own = studentFrom(global.MRJ_AUTH);
    if (own) return own;
    try {
      if (global.parent && global.parent !== global) return studentFrom(global.parent.MRJ_AUTH);
    } catch (err) {}
    return "";
  }

  function isEmbed() {
    try { return /(?:^|[?&])embed=1(?:&|$)/.test(global.location.search); }
    catch (err) { return false; }
  }

  function eachAuth(fn) {
    var hosts = [global];
    try {
      if (global.parent && global.parent !== global) hosts.push(global.parent);
    } catch (err) {}
    for (var i = 0; i < hosts.length; i += 1) {
      try {
        var auth = hosts[i].MRJ_AUTH;
        if (auth) {
          var answer = fn(auth);
          if (answer) return answer;
        }
      } catch (err) {}
    }
    return null;
  }

  function classTeacher() {
    return !!eachAuth(function (auth) {
      return typeof auth.isTeacher === "function" && auth.isTeacher();
    });
  }

  function applyClassTeacher() {
    if (!classTeacher()) return;
    try {
      global.sessionStorage.setItem(TEACHER_SESSION, "yes");
      global.sessionStorage.setItem(STUB_SESSION, "yes");
    } catch (err) {}
    var tool = global.OOTeacher;
    if (tool && typeof tool.isOn === "function" && !tool.isOn() && typeof tool.open === "function") {
      try { tool.open("MRJ43"); } catch (err) {}
    }
  }

  function labels() {
    if (global.MRJ_ITEM_LABELS) return;
    var map = { ending: "Ending" };
    var n;
    for (n = 1; n <= 40; n += 1) {
      var nn = (n < 10 ? "0" : "") + n;
      map["lesson-" + nn] = "Lesson " + n;
    }
    for (n = 1; n <= 10; n += 1) {
      var rr = (n < 10 ? "0" : "") + n;
      map["review-" + rr] = "Review " + rr;
    }
    global.MRJ_ITEM_LABELS = map;
  }

  var saveTimer = 0;
  var pending = "";
  function scheduleSave(text) {
    pending = text;
    global.clearTimeout(saveTimer);
    saveTimer = global.setTimeout(flushSave, 400);
  }

  function flushSave() {
    var auth = global.MRJ_AUTH;
    var text = pending;
    if (!auth || !text || typeof auth.savePack !== "function" || typeof auth.loadPack !== "function") return;
    var ready = typeof auth.packReady === "function" && auth.packReady(PROGRAM);
    var chain = ready ? Promise.resolve({ ok: true }) : auth.loadPack(PROGRAM);
    Promise.resolve(chain).then(function (result) {
      if (!result || !result.ok) return null;
      return auth.savePack(PROGRAM, text);
    }).catch(function () {});
  }

  function release() {
    if (bootSrc) {
      var boot = global.document.createElement("script");
      boot.type = "module";
      boot.src = bootSrc;
      global.document.body.appendChild(boot);
      bootSrc = "";
    }
    var held = global.document.getElementById("oo-held-src");
    if (held) {
      var inline = global.document.createElement("script");
      inline.type = "module";
      inline.text = held.textContent;
      held.parentNode.removeChild(held);
      global.document.body.appendChild(inline);
    }
  }

  function begin(id) {
    id = String(id || "").trim();
    if (!id || started) return;
    started = true;
    labels();
    var bridge = installStorage(global.localStorage, {
      studentId: function () { return id; },
      onWrite: scheduleSave
    });
    var originalSet = bridge.setItem;
    applyClassTeacher();
    var auth = global.MRJ_AUTH;
    var local = "";
    try { local = global.localStorage.getItem(progressKey(id)) || ""; } catch (err) { local = ""; }
    var load = auth && typeof auth.loadPack === "function" ? auth.loadPack(PROGRAM) : Promise.resolve({ ok: false });
    var timed = new Promise(function (resolve) {
      var finished = false;
      var timer = global.setTimeout(function () {
        if (finished) return;
        finished = true;
        resolve({ ok: false, error: "timeout" });
      }, 8000);
      Promise.resolve(load).then(function (result) {
        if (finished) return;
        finished = true;
        global.clearTimeout(timer);
        resolve(result || { ok: false });
      }, function () {
        if (finished) return;
        finished = true;
        global.clearTimeout(timer);
        resolve({ ok: false });
      });
    });
    timed.then(function (result) {
      if (result && result.ok && result.progress_json && preferRemote(local, result.progress_json)) {
        try { originalSet(progressKey(id), result.progress_json); } catch (err) {}
      } else if (result && result.ok && local) {
        scheduleSave(local);
      }
      release();
    }, release);
  }

  if (isEmbed()) {
    global.document.documentElement.classList.add("oo-embed");
    var style = global.document.createElement("style");
    style.textContent = "html.oo-embed #mrj-auth-gate{display:none!important}html.oo-embed.mrj-auth-locked{overflow:auto!important}";
    global.document.documentElement.appendChild(style);
  }

  function arm() {
    var id = currentStudent();
    if (id && (isEmbed() || (global.MRJ_AUTH && studentFrom(global.MRJ_AUTH)))) begin(id);
  }

  function onReady(event) {
    var id = "";
    if (event && event.detail && event.detail.id) id = asId(event.detail.id);
    if (!id) id = currentStudent();
    begin(id);
  }

  global.document.addEventListener("mrj-auth-ready", onReady);
  global.document.addEventListener("mrj-teacher", function () { applyClassTeacher(); });
  global.addEventListener("message", function (event) {
    if (!event || event.origin !== global.location.origin) return;
    var data = event.data;
    if (!data || data.type !== "oo-score") return;
    noteCompletion(data.itemId, data.scoreValue, data.scoreMax);
  });
  function endingTyped() {
    var root = global.document;
    var card = root.querySelector("[data-moment='ending'] [data-master]");
    var typed = root.querySelector("[data-moment='ending'] [data-typed]");
    if (!card || !typed) return;
    var line = card.getAttribute("data-master") || "";
    if (line && typed.getAttribute("data-typed") === line) noteCompletion("ending", 1, 1);
  }
  var appNode = global.document.getElementById("app") || global.document.body;
  if (appNode && global.MutationObserver) {
    new global.MutationObserver(endingTyped).observe(appNode, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["data-typed"]
    });
  }
  if (global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", arm);
  } else {
    arm();
  }
})(typeof window !== "undefined" ? window : globalThis);
