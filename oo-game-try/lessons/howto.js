/* How-to-play words in the student's own language (3 Dec 2026).
   The lesson files and the engine write the instructions in English. This file turns
   each English instruction into the chosen language, using the ui.how.* words in
   content/locale/<lang>.ui.json. Typed letters and keys such as Enter stay as they are.
   English is built in, so the English screen never changes. */
(function (root) {
  const EN = {
  "ui.how.listen": "Hear the word. Do not type the word.",
  "ui.how.begin": "If it begins with {sound}, press {keys}. If it does not, press Enter.",
  "ui.how.middle": "If it has {sound} in the middle, press {keys}. If it does not, press Enter.",
  "ui.how.end": "If it ends with {sound}, press {keys}. If it does not, press Enter.",
  "ui.how.sound": "the {x} sound",
  "ui.how.short_o": "the short o sound",
  "ui.how.keys_then": "{a}, then {b}",
  "ui.how.keys_or": "{a}, or {b}",
  "ui.how.hear_word": "Hear the word",
  "ui.how.hear_again": "Hear it again",
  "ui.how.hidden": "Listen, then type. One item at a time. The line stays hidden until a mistake.",
  "ui.how.revealed": "The exact line is on screen. A wrong key waits.",
  "ui.how.no_recording": "That recording is not in the folder yet. The line is on screen so you can still type it.",
  "ui.how.on_to": "On to {name}.",
  "ui.how.way_out": "the way out",
  "ui.how.the_end": "the end",
  "ui.how.progress": "{n} of {total}",
  "ui.how.father_key": "For the {key} key, use your {finger}.",
  "ui.how.fin.left_little": "left little finger",
  "ui.how.fin.left_ring": "left ring finger",
  "ui.how.fin.left_middle": "left middle finger",
  "ui.how.fin.left_pointer": "left pointer finger",
  "ui.how.fin.right_pointer": "right pointer finger",
  "ui.how.fin.right_middle": "right middle finger",
  "ui.how.fin.right_ring": "right ring finger",
  "ui.how.fin.right_little": "right little finger",
  "ui.how.father_two": "For {sound}, type {a} then {b}.",
  "ui.how.father_quiet": "For {sound}, type {a}, then a quiet E.",
  "ui.how.father_ou": "For ou or ow, type O then U, or O then W.",
  "ui.how.father_short_oo": "For short oo, type O then O.",
  "ui.how.father_long_oo": "For long oo, type O then O.",
  "ui.how.msg_wrong_lit": "Wrong key. It waits. The right key is lit.",
  "ui.how.msg_wrong": "Wrong key. It waits. Press the right key.",
  "ui.how.msg_space": "Space is not the answer. Press {yes}, or press Enter.",
  "ui.how.msg_not_enter": "Not Enter for this picture. Press {yes}.",
  "ui.how.msg_not_yes": "Not {yes} for this picture. Press Enter.",
  "ui.how.msg_line_done": "Line done.",
  "ui.how.msg_one_sound": "Those letters are one sound. It plays on the last letter.",
  "ui.how.msg_s_h": "s then h is one /sh/ sound. It plays when you press h.",
  "ui.how.gate_lesson": "One tap starts the music, then the father shows the key. The lesson plays from the beginning to the end.",
  "ui.how.gate_review": "One tap starts the music. The drone zaps the boy and takes him inside. The review plays there. No new key.",
  "ui.how.done_lesson": "Lesson {n} is done. You can tap a stage name to try it again.",
  "ui.how.done_review": "Review {n} is done. The drone put itself back together.",
  "ui.how.lesson_n": "Lesson {n}",
  "ui.how.review_n": "Review {n}",
  "ui.how.inside_drone": "inside the drone",
  "ui.how.stage_meet": "Meet the key",
  "ui.how.stage_practice": "Practice",
  "ui.how.stage_challenge": "Challenge",
  "ui.how.stage_pictures_begin": "Pictures begin",
  "ui.how.stage_pictures_middle": "Pictures middle",
  "ui.how.stage_pictures_end": "Pictures end",
  "ui.how.btn_father": "Father",
  "ui.how.btn_zap": "Zap",
  "ui.how.btn_next": "Next",
  "ui.how.gate_after_prev": "You finished the one before this. Your teacher will open this one.",
  "ui.how.gate_closed": "This one is not open yet. Finish the one before it. Then your teacher will open it.",
  "ui.startLesson": "Start the lesson",
  "ui.startReview": "Start the review",
  "ui.watch": "Watch the drone.",
  "ui.teacherOpensNext": "You finished. Your teacher will open the next one.",
  "ui.index": "Index",
  "ui.leave": "Leave",
  "ui.wait.teacher": "Your teacher will open the next part.",
  "ui.wait.check": "Check again",
  "ui.final.continue": "Continue",
  "ui.final.shown": "The last line. There is no clock.",
  "ui.lesson.loading": "The lesson is opening.",
  "ui.fly.caption": "Dad's balloon",
  "ui.ending.type": "Type the last line. A wrong letter waits. There is no clock.",
  "ui.sound.on": "Sound on",
  "ui.sound.off": "Sound off",
  "ui.back": "Back",
  "ui.how.stage_done": "{name} is done.",
  "ui.how.tap_to_hear": "Tap Hear it again. The browser held the sound until a tap.",
  "ui.how.not_recorded": "No recording yet for {text}.",
  "ui.how.rec_missing": "That recording is not in the folder yet.",
  "ui.how.father_hint": "Listen to Dad. Then you will type the words."
};

  function create(pack) {
    const ui = pack || {};
    function t(key, vars) {
      let text = typeof ui[key] === "string" && ui[key] ? ui[key] : (EN[key] || "");
      if (vars) Object.keys(vars).forEach(function (name) { text = text.split("{" + name + "}").join(String(vars[name])); });
      return text;
    }
    const exact = {};
    function reg(en, key) { exact[en] = key; }
    reg(EN["ui.how.listen"], "ui.how.listen");
    ["hear_word", "hear_again", "hidden", "revealed", "no_recording", "way_out", "the_end", "msg_wrong_lit", "msg_wrong",
      "msg_line_done", "msg_one_sound", "msg_s_h", "gate_lesson", "gate_review", "stage_meet", "stage_practice", "stage_challenge",
      "stage_pictures_begin", "stage_pictures_middle", "stage_pictures_end", "btn_father", "btn_zap", "btn_next",
      "gate_after_prev", "gate_closed", "tap_to_hear", "rec_missing", "father_ou", "father_short_oo", "father_long_oo"
    ].forEach(function (k) { reg(EN["ui.how." + k], "ui.how." + k); });
    reg("Pictures begin", "ui.how.stage_pictures_begin");
    reg("Pictures middle", "ui.how.stage_pictures_middle");
    reg("Pictures end", "ui.how.stage_pictures_end");
    reg("Hear the word", "ui.how.hear_word");
    reg("Hear it again", "ui.how.hear_again");
    reg("Zap", "ui.how.btn_zap");
    reg("Father", "ui.how.btn_father");
    reg("Next", "ui.how.btn_next");
    reg("the way out", "ui.how.way_out");
    reg("the end", "ui.how.the_end");
    reg("One tap starts the music, then the father shows the O key. The lesson plays from the beginning to the end.", "ui.how.gate_lesson");
    reg("Hear the word. Do not type the word.", "ui.how.listen");

    function keysText(raw) {
      const text = String(raw);
      const alts = text.indexOf(", or ") >= 0 ? text.split(", or ") : text.indexOf(" or ") >= 0 ? text.split(" or ") : [text];
      const made = alts.map(function (alt) {
        const steps = alt.split(", then ");
        return steps.length === 2 ? t("ui.how.keys_then", { a: steps[0], b: steps[1] }) : alt;
      });
      return made.length === 2 ? t("ui.how.keys_or", { a: made[0], b: made[1] }) : made[0];
    }
    function soundText(raw) {
      const s = String(raw).trim();
      if (s === "short o") return t("ui.how.short_o");
      const m = s.match(/^the (.+) sound$/);
      return t("ui.how.sound", { x: m ? m[1] : s });
    }
    function stageName(name) {
      const s = String(name);
      if (exact[s]) return t(exact[s]);
      const m = s.match(/^Pictures middle ([AB])$/);
      if (m) return t("ui.how.stage_pictures_middle") + " " + m[1];
      return s;
    }
    function fingerName(raw) {
      const m = String(raw).match(/^(left|right) (little|ring|middle|pointer)(?: finger)?$/);
      return m ? t("ui.how.fin." + m[1] + "_" + m[2]) : String(raw);
    }
    function pad(n) { return String(n).length < 2 ? "0" + n : String(n); }

    function say(text) {
      const en = String(text == null ? "" : text);
      if (!en) return en;
      if (!ui["ui.how.listen"]) return en; /* English: the lesson files already say it */
      if (exact[en]) return t(exact[en]);
      let m;
      if (/^Pictures middle [AB]$/.test(en)) return stageName(en);
      /* picture questions */
      m = en.match(/^Hear the word\. Do not type the word\. If it (begins with|ends with|has in the middle) (.+?), press (.+?)\. If it does not, press Enter\.$/);
      if (m) {
        const kind = m[1] === "begins with" ? "begin" : m[1] === "ends with" ? "end" : "middle";
        return t("ui.how.listen") + " " + t("ui.how." + kind, { sound: soundText(m[2]), keys: keysText(m[3]) });
      }
      m = en.match(/^Hear the word\. Do not type the word\. If (.+?) is in the middle, press (.+?)\. If it is not, press Enter\.$/);
      if (m) return t("ui.how.listen") + " " + t("ui.how.middle", { sound: soundText(m[1]), keys: keysText(m[2]) });
      /* father */
      m = en.match(/^For the ([A-Z]) key, use your (.+)\.$/);
      if (m) return t("ui.how.father_key", { key: m[1], finger: fingerName(m[2]) });
      m = en.match(/^For ([a-z]-e), type ([A-Z]), then a quiet E\.$/);
      if (m) return t("ui.how.father_quiet", { sound: m[1], a: m[2] });
      m = en.match(/^For ([a-z]+), type ([A-Z]) then ([A-Z])\.$/);
      if (m) return t("ui.how.father_two", { sound: m[1], a: m[2], b: m[3] });
      /* messages */
      m = en.match(/^Space is not the answer\. Press (.+), or press Enter\.$/);
      if (m) return t("ui.how.msg_space", { yes: keysText(m[1]) });
      m = en.match(/^Not Enter for this picture\. Press (.+)\.$/);
      if (m) return t("ui.how.msg_not_enter", { yes: keysText(m[1]) });
      m = en.match(/^Not (.+) for this picture\. Press Enter\.$/);
      if (m) return t("ui.how.msg_not_yes", { yes: keysText(m[1]) });
      m = en.match(/^(.+) is done\.$/);
      if (m && !/^(Lesson|Review) \d+/.test(en)) return t("ui.how.stage_done", { name: stageName(m[1]) });
      m = en.match(/^On to (.+)\.$/);
      if (m) return t("ui.how.on_to", { name: stageName(m[1]) });
      m = en.match(/^No recording yet for "(.*)"\.$/) || en.match(/^Not recorded yet: (.*)\.$/);
      if (m) return t("ui.how.not_recorded", { text: m[1] });
      /* lesson pages */
      m = en.match(/^Lesson (\d+) is done\. You can tap a stage name to try it again\.$/);
      if (m) return t("ui.how.done_lesson", { n: Number(m[1]) });
      m = en.match(/^Review (\d+) is done\. The drone put itself back together\.$/);
      if (m) return t("ui.how.done_review", { n: Number(m[1]) });
      m = en.match(/^Lesson (\d+) · ([^·]+?)( · .*)?$/);
      if (m) {
        const place = ui["ui.place." + pad(m[1])] || m[2];
        return t("ui.how.lesson_n", { n: Number(m[1]) }) + " · " + place + (m[3] || "");
      }
      m = en.match(/^Review (\d+) · inside the drone( · .*)?$/);
      if (m) return t("ui.how.review_n", { n: Number(m[1]) }) + " · " + t("ui.how.inside_drone") + (m[2] || "");
      return en;
    }
    function progress(n, total) { return t("ui.how.progress", { n: n, total: total }); }
    return { say: say, t: t, stageName: stageName, progress: progress, keysText: keysText };
  }

  const api = { create: create, EN: EN };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.OOHow = api;
})(typeof window !== "undefined" ? window : globalThis);
