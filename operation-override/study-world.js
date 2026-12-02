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

    storage.getItem = function (key) {
      if (key === LEGACY_STORY) return null;
      if (key === LEGACY_PROGRESS) {
        var student = String(studentId() || "").trim();
        if (!student) return null;
        return getItem(progressKey(student));
      }
      return getItem(key);
    };
    storage.setItem = function (key, value) {
      if (key === LEGACY_PROGRESS) {
        var student = String(studentId() || "").trim();
        if (!student) return;
        var real = progressKey(student);
        var prev = getItem(real);
        var text = stamp(value);
        setItem(real, text);
        onWrite(text);
        var items = newItemIds(prev, text);
        for (var i = 0; i < items.length; i += 1) {
        if (!claim(items[i])) continue;
        watchNote(onNote(items[i]), items[i], releaseClaim);
        }
        rememberLoss(text);
        return;
      }
      return setItem(key, value);
    };
    storage.removeItem = function (key) {
      if (key === LEGACY_STORY) return;
      if (key === LEGACY_PROGRESS) {
        var student = String(studentId() || "").trim();
        if (student) removeItem(progressKey(student));
        return;
      }
      return removeItem(key);
    };
    try {
      Object.defineProperty(storage, "__ooStudyPatched", { value: true });
    } catch (err) {
      storage.__ooStudyPatched = true;
    }
    return { claim: claim, release: releaseClaim, getItem: getItem, setItem: setItem };
  }

  var api = {
    PROGRAM: PROGRAM,
    LEGACY_PROGRESS: LEGACY_PROGRESS,
    progressKey: progressKey,
    itemIdFor: itemIdFor,
    storyIdFor: storyIdFor,
    preferRemote: preferRemote,
    newItemIds: newItemIds,
    installStorage: installStorage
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

  function scoreAuth() {
    return eachAuth(function (auth) {
      var id = "";
      try { id = typeof auth.student === "function" ? asId(auth.student()) : ""; }
      catch (err) { id = ""; }
      if (!id || typeof auth.noteScore !== "function") return null;
      return auth;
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

  function watchNote(result, itemId, release) {
    function missed(ok) {
      if (ok === false) release(itemId);
    }
    if (result === false) {
      missed(false);
      return;
    }
    if (result && typeof result.then === "function") {
      result.then(missed, function () { missed(false); });
    }
  }

  function noteScore(itemId) {
    var auth = scoreAuth();
    if (!auth) return false;
    try {
      var result = auth.noteScore({
        program: PROGRAM,
        itemId: itemId,
        scoreValue: 1,
        scoreMax: 1,
        scorePct: 100
      });
      if (result && typeof result.then === "function") {
        return result.then(function (data) {
          if (data && (data.ok || data.queued)) return true;
          return false;
        }, function () { return false; });
      }
      if (result && typeof result === "object") return !!(result.ok || result.queued);
      return result !== false;
    } catch (err) {
      return false;
    }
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
      onNote: noteScore,
      onWrite: scheduleSave
    });
    var originalSet = bridge.setItem;
    applyClassTeacher();
    global.addEventListener("storage", function (event) {
      if (!event || event.key !== progressKey(id)) return;
      var items = newItemIds(event.oldValue, event.newValue);
      for (var i = 0; i < items.length; i += 1) {
        if (!bridge.claim(items[i])) continue;
        watchNote(noteScore(items[i]), items[i], bridge.release);
      }
    });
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
  if (global.document.readyState === "loading") {
    global.document.addEventListener("DOMContentLoaded", arm);
  } else {
    arm();
  }
})(typeof window !== "undefined" ? window : globalThis);
