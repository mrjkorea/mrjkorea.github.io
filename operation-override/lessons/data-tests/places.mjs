/* Picture place check for the lesson data tests.
   Same rules as oo-lessons-try/test/places.mjs at main 4022a80.
   A yes answer has the sound in that place. Enter means it does not. */

const VOWEL_DIGRAPHS = ["ee", "oo", "ou", "ow", "aw", "oa", "ai", "ay", "ea", "oi", "oy", "au", "ew"];
const SHORT_OO = new Set("book foot hook wool cook look wood good cookie hood stood took shook brook soot".split(" "));
const LONG_OO = new Set("moon spoon broom boot food roof room zoo cool pool tool scoop goose loose moose tooth smooth choose shoot soon noon boom bloom loop hoop root mood too balloon igloo kangaroo bamboo".split(" "));
const LONG_O_OW = new Set("snow low slow grow show know blow throw window yellow bowl own row tow mow".split(" "));
const NOT_SHORT_O = new Set(("gold bold cold hold told folk both boat goat coat road moon food boot book foot look hook wool wood good zoo spoon broom tooth balloon igloo door floor " +
  "open bone rose stone rope nose note cone home joke those hope rode code tone stove vote woke spoke most post snow low slow grow show know blow throw").split(/\s+/));
const NOT_SHORT_A = new Set(("cake gate lake cave wave whale face race made take rake fake date fate rate hate cane snake skate state stake taste apron alien acorn ace ape ate age paint rain day play " +
  "ball tall call fall wall small hall walk talk saw jaw claw straw hawk yawn lawn dawn paw law raw draw fawn crawl awful awesome awning awkward " +
  "star car farm arm barn card hard park").split(/\s+/));
const NOT_SHORT_E = new Set("tree bee see feet feed seed need seen three free teeth cheese sheep wheel queen creek screen sheet green sweet her fern term".split(" "));
const NOT_SHORT_I = new Set("kite bike nine rice ice tie fire bite dice fine ride side hide tide strike pie die bird dirt girl sir ivy iron icicle".split(" "));
const NOT_SHORT_U = new Set("cube mule use cute fuse refuse flute bugle unicorn ukulele uniform unit unicycle music put push full bull".split(" "));

export function spellingPlaces(word, target) {
  const w = String(word).toLowerCase().replace(/[^a-z]/g, "");
  const t = String(target).toLowerCase();
  const places = new Set();
  if (!t || !w) return places;
  if (w.startsWith(t)) places.add("begin");
  const endIdx = w.length - t.length;
  if (w.endsWith(t) && endIdx > 0) places.add("end");
  else if (w.endsWith(t) && w.length === t.length) places.add("begin");
  if (t.length === 1 && w.endsWith("e") && w.length > 2) {
    const before = w[w.length - 2];
    if (before === t && !"aeiou".includes(t)) places.add("end");
  }
  if (t.length === 1 && w.endsWith(t + t)) places.add("end");
  let from = 0;
  while (from < w.length) {
    const at = w.indexOf(t, from);
    if (at < 0) break;
    const atEnd = at === w.length - t.length || (t.length === 1 && w.endsWith("e") && at === w.length - 2 && !"aeiou".includes(t));
    const atBegin = at === 0;
    if (!atBegin && !atEnd) places.add("middle");
    from = at + 1;
  }
  return places;
}

function hasDigraphVowel(w, letter) {
  for (const d of VOWEL_DIGRAPHS) {
    if (d.includes(letter) && w.includes(d)) {
      const stripped = w.split(d).join("");
      if (!stripped.includes(letter)) return true;
    }
  }
  return false;
}

export function soundMatches(word, sound, place, answer) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (answer === "Enter") return !soundMatches(word, sound, place, soundToLetters(sound));
  const letters = answer.toLowerCase();
  const placeSpells = (sound === "ou" || sound === "ow" || sound === "ou/ow") ? ["ou", "ow"] : [letters];
  const places = new Set();
  for (const spell of placeSpells) for (const item of spellingPlaces(word, spell)) places.add(item);
  if (!places.has(place)) return false;
  if (sound === "oo-short") return SHORT_OO.has(w) && w.includes("oo");
  if (sound === "oo-long") return LONG_OO.has(w) && w.includes("oo");
  if (sound === "ou" || sound === "ow" || sound === "ou/ow") return !LONG_O_OW.has(w);
  if (sound === "short-a") return !NOT_SHORT_A.has(w) && !hasDigraphVowel(w, "a");
  if (sound === "long-a") return (NOT_SHORT_A.has(w) || /a[^aeiou]e$/.test(w) || /a[^aeiou]e/.test(w)) && !/^(apple|attic|ant|alligator|ax|and|ask|at|fan|hat)$/.test(w);
  if (sound === "long-i") return NOT_SHORT_I.has(w) || /i[^aeiou]e/.test(w);
  if (sound === "short-e") return !NOT_SHORT_E.has(w);
  if (sound === "short-i") return !NOT_SHORT_I.has(w);
  if (sound === "short-o") return !NOT_SHORT_O.has(w) && !hasDigraphVowel(w, "o");
  if (sound === "long-o") return /o[^aeiou]e/.test(w) || ["open", "oval", "opal", "ogre", "bone", "rose", "stone", "rope", "nose", "note", "cone", "home", "joke", "those", "hope"].includes(w);
  if (sound === "short-u") return !NOT_SHORT_U.has(w);
  if (sound === "long-u") return NOT_SHORT_U.has(w) || /u[^aeiou]e/.test(w);
  if (sound === "hard-c") {
    const idx = w.indexOf("c");
    if (idx < 0) return false;
    return !"eiy".includes(w[idx + 1] || "");
  }
  return true;
}

function soundToLetters(sound) {
  const map = {
    "short-a": "a", "long-a": "a", "short-e": "e", "short-i": "i", "long-i": "i",
    "short-o": "o", "long-o": "o", "short-u": "u", "long-u": "u", "hard-c": "c",
    "oo-short": "oo", "oo-long": "oo", "ou/ow": "ou"
  };
  return map[sound] || sound;
}

const LESSON_SOUND = {
  L01: "f", L02: "short-a", L03: "t", L04: "hard-c", L05: "j", L06: "h", L07: "short-i", L08: "s", L09: "k",
  L10: "th", L11: "d", L12: "n", L13: "r", L14: "short-e", L15: "ee", L16: "long-a", L17: "long-i", L18: "sh", L19: "ch",
  L20: "short-o", L21: "long-o", L22: "l", L23: "p", L24: "short-u", L25: "g", L26: "long-u", L27: "m", L28: "b", L29: "w",
  L30: "wh", L31: "v", L32: "qu", L33: "y", L34: "z", L35: "oo-short", L36: "oo-long", L37: "aw", L38: "ou/ow", L39: "ng", L40: "x"
};

export function soundForStage(lessonId, stage) {
  if (lessonId.startsWith("L") && lessonId !== "L35" && lessonId !== "L36") return LESSON_SOUND[lessonId];
  if (stage.target === "oo") {
    const yes = stage.pictures.filter((p) => p.answer !== "Enter").map((p) => p.word);
    if (yes.length && yes.every((word) => SHORT_OO.has(word))) return "oo-short";
    if (yes.length && yes.every((word) => LONG_OO.has(word))) return "oo-long";
  }
  return LESSON_SOUND[lessonId] || stage.target;
}
