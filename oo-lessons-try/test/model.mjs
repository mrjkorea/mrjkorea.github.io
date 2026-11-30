/* Shared line model for the Operation Override curriculum.
   A line is items. Each item is one spoken prompt and one or more keys.
   Display matches the approved Oslo lesson: tokens joined by spaces, space shown as ␣. */

export const LETTER_NAME = new Set(["b", "d", "g", "j", "w", "y"]);

export const PHON = {
  f: { say: "[f]", phon: "sounds/01-f.mp3" },
  a: { say: "[short a]", phon: "sounds/02-short-a.mp3" },
  t: { say: "[t]", phon: "sounds/03-t.mp3" },
  c: { say: "[k]", phon: "sounds/04-c.mp3" },
  h: { say: "[h]", phon: "sounds/06-h.mp3" },
  i: { say: "[short i]", phon: "sounds/07-short-i.mp3" },
  s: { say: "[s]", phon: "sounds/08-s.mp3" },
  k: { say: "[k]", phon: "sounds/09-k.mp3" },
  n: { say: "[n]", phon: "sounds/12-n.mp3" },
  r: { say: "[r]", phon: "sounds/13-r.mp3" },
  e: { say: "[short e]", phon: "sounds/14-short-e.mp3" },
  o: { say: "[short o]", phon: "sounds/20-short-o.mp3" },
  l: { say: "[l]", phon: "sounds/22-l.mp3" },
  p: { say: "[p]", phon: "sounds/23-p.mp3" },
  u: { say: "[short u]", phon: "sounds/24-short-u.mp3" },
  m: { say: "[m]", phon: "sounds/27-m.mp3" },
  v: { say: "[v]", phon: "sounds/31-v.mp3" },
  z: { say: "[z]", phon: "sounds/34-z.mp3" },
  x: { say: "[x]", phon: "sounds/40-x.mp3" }
};

export const DIGRAPH = {
  th: { keys: "th", say: "[th]", phon: "sounds/10-th.mp3" },
  sh: { keys: "sh", say: "[sh]", phon: "sounds/18-sh.mp3" },
  ch: { keys: "ch", say: "[ch]", phon: "sounds/19-ch.mp3" },
  ee: { keys: "ee", say: "[ee]", phon: "sounds/15-ee.mp3" },
  ae: { keys: "ae", say: "[long a]", phon: "sounds/16-long-a.mp3" },
  ie: { keys: "ie", say: "[long i]", phon: "sounds/17-long-i.mp3" },
  oe: { keys: "oe", say: "[long o]", phon: "sounds/21-long-o.mp3" },
  ue: { keys: "ue", say: "[long u]", phon: "sounds/26-long-u.mp3" },
  oo: { keys: "oo", say: "[short oo]", phon: "sounds/35-short-oo.mp3" },
  OO: { keys: "oo", say: "[long oo]", phon: "sounds/36-long-oo.mp3" },
  aw: { keys: "aw", say: "[aw]", phon: "sounds/37-aw.mp3" },
  ou: { keys: "ou", say: "[ou]", phon: "sounds/38-ou.mp3" },
  ow: { keys: "ow", say: "[ow]", phon: "sounds/38-ow.mp3" },
  ng: { keys: "ng", say: "[ng]", phon: "sounds/39-ng.mp3" },
  qu: { keys: "qu", say: "the letter Q", phon: null, letter: true }
};

const VOWEL_DIGRAPHS = ["ee", "oo", "ou", "ow", "aw", "oa", "ai", "ay", "ea", "oi", "oy", "au", "ew"];

export function parseToken(tok) {
  if (tok === "_") return { t: "space", say: "space" };
  if (tok === ".") return { t: "period", say: "period" };
  if (tok === "?") return { t: "question", say: "question mark" };
  const rep = tok.match(/^([a-z])(\d+)$/);
  if (rep) {
    const ch = rep[1];
    const n = Number(rep[2]);
    if (LETTER_NAME.has(ch)) {
      return { t: "letter", ch, n, say: "the letter " + ch.toUpperCase(), id: "letter-" + ch };
    }
    if (PHON[ch]) return { t: "phon", keys: ch, n, say: PHON[ch].say, phon: PHON[ch].phon };
  }
  if (DIGRAPH[tok]) {
    const d = DIGRAPH[tok];
    if (d.letter) return { t: "letter", ch: "qu", keys: "qu", n: 1, say: d.say, id: "letter-q" };
    return { t: "phon", keys: d.keys, n: 1, say: d.say, phon: d.phon };
  }
  if (PHON[tok]) return { t: "phon", keys: tok, n: 1, say: PHON[tok].say, phon: PHON[tok].phon };
  if (LETTER_NAME.has(tok)) {
    return { t: "letter", ch: tok, n: 1, say: "the letter " + tok.toUpperCase(), id: "letter-" + tok };
  }
  return { t: "word", w: tok, say: tok.toLowerCase() };
}

export function parseLine(spec) {
  const parts = spec.trim().split(/\s+/);
  return parts.map(parseToken);
}

export function itemKeys(item) {
  if (item.t === "space") return [" "];
  if (item.t === "period") return ["."];
  if (item.t === "question") return ["?"];
  if (item.t === "letter") {
    if (item.ch === "qu" || item.keys === "qu") return ["q", "u"];
    const n = item.n || 1;
    return Array(n).fill(item.ch);
  }
  if (item.t === "phon") {
    const n = item.n || 1;
    if (item.keys.length === 1) return Array(n).fill(item.keys);
    return item.keys.split("");
  }
  if (item.t === "word") {
    const keys = [];
    for (const ch of item.w) {
      if (ch >= "A" && ch <= "Z") keys.push("Shift", ch.toLowerCase());
      else keys.push(ch);
    }
    return keys;
  }
  return [];
}

export function lineKeys(items) {
  return items.flatMap(itemKeys);
}

export function itemDisplay(item) {
  if (item.t === "space") return "␣";
  if (item.t === "period") return ".";
  if (item.t === "question") return "?";
  if (item.t === "letter") {
    if (item.ch === "qu") return "qu";
    return item.ch.repeat(item.n || 1);
  }
  if (item.t === "phon") {
    if (item.keys.length === 1) return item.keys.repeat(item.n || 1);
    return item.keys;
  }
  if (item.t === "word") return item.w;
  return "";
}

export function lineDisplay(items) {
  return items.map(itemDisplay).join(" ");
}

export function itemSpoken(item) {
  if (item.t === "letter" && item.ch !== "qu") {
    return Array(item.n || 1).fill(item.say);
  }
  if (item.t === "phon" && item.keys.length === 1) {
    return Array(item.n || 1).fill(item.say);
  }
  return [item.say];
}

export function lineSpoken(items) {
  return items.flatMap(itemSpoken);
}

export function meetLetter(tok) {
  return [
    `${tok}`,
    `${tok}3 _ ${tok}`,
    `${tok} _ ${tok} _ ${tok} _ ${tok}`,
    `${tok}2 _ ${tok}2 _ ${tok}`,
    `${tok} _ _ ${tok} _ ${tok}3`
  ].map(parseLine);
}

export function meetDigraph(tok) {
  return [
    `${tok}`,
    `${tok} ${tok} ${tok} _ ${tok}`,
    `${tok} _ ${tok} _ ${tok} _ ${tok}`,
    `${tok} ${tok} _ ${tok} ${tok} _ ${tok}`,
    `${tok} _ _ ${tok} _ ${tok} ${tok}`
  ].map(parseLine);
}

export function lines(specs) {
  return specs.map(parseLine);
}

const GAME = {
  apple: "L02-apple", attic: "R02-attic", bag: "L02-bag", ball: "L28-ball", balloon: "L36-balloon",
  basket: "R07-basket", bath: "L10-bath", beach: "L15-beach", bear: "L28-bear", bed: "L02-bed",
  bee: "L15-bee", bell: "L03-bell", bench: "L19-bench", bike: "L17-bike", bird: "L11-bird",
  boat: "L01-boat", bone: "L21-bone", book: "L09-book", boot: "L03-boot", box: "L40-box",
  broom: "L36-broom", brush: "L18-brush", bus: "L08-bus", cabin: "L04-cabin", cake: "L07-cake",
  canoe: "L04-canoe", carrot: "L04-carrot", cave: "L16-cave", chair: "L18-chair", cheese: "L19-cheese",
  cherry: "L19-cherry", chest: "R05-chest", "chili-pepper": "L19-chili-pepper", claw: "L37-claw",
  cliff: "R06-cliff", cloud: "L38-cloud", cookie: "L35-cookie", corn: "L04-corn", cow: "L37-cow",
  crab: "L28-crab", crate: "R04-crate", crown: "L38-crown", cube: "L26-cube", cup: "L04-cup",
  desert: "L11-desert", door: "L11-door", duck: "L11-duck", egg: "L09-egg", elephant: "L14-elephant",
  fan: "L01-fan", feather: "L01-feather", fish: "L03-fish", flag: "L25-flag", foot: "L35-foot",
  fork: "L01-fork", fountain: "L01-fountain", fox: "L40-fox", frog: "L01-frog", gate: "L16-gate",
  goat: "L25-goat", gold: "L25-gold", gong: "L39-gong", guitar: "L25-guitar", hand: "L06-hand",
  hat: "L02-hat", hawk: "L37-hawk", hill: "L06-hill", hood: "R09-hood", hook: "L35-hook",
  horse: "L06-horse", house: "L06-house", hut: "R06-hut", ice: "L17-ice", igloo: "R09-igloo",
  inn: "R03-inn", insect: "L07-insect", jacket: "L05-jacket", jam: "L02-jam", jar: "L05-jar",
  jaw: "L37-jaw", jellyfish: "L05-jellyfish", juice: "L05-juice", kettle: "L09-kettle", key: "L09-key",
  kimchi: "L09-kimchi", king: "L39-king", kite: "L08-kite", ladder: "L22-ladder", lake: "L16-lake",
  lamp: "L22-lamp", leaf: "L04-leaf", lemon: "L12-lemon", lips: "L07-lips", macaw: "R10-macaw",
  map: "L02-map", mitten: "L07-mitten", moon: "L01-moon", mop: "L20-mop", moth: "L10-moth",
  mule: "L26-mule", nest: "L12-nest", net: "L12-net", nine: "L17-nine", nose: "L12-nose",
  nut: "L12-nut", octopus: "L20-octopus", ostrich: "R05-ostrich", owl: "L04-owl", ox: "L40-ox",
  pear: "L23-pear", pen: "L39-pen", piano: "L23-piano", pie: "L17-pie", pig: "L02-pig",
  pot: "L20-pot", puppet: "L23-puppet", queen: "L32-queen", quill: "L32-quill", quilt: "L32-quilt",
  raft: "R04-raft", rain: "L09-rain", reed: "R04-reed", rice: "L05-rice", ring: "L13-ring",
  river: "L13-river", rock: "L20-rock", rocket: "L13-rocket", rope: "L07-rope", rose: "L21-rose",
  sandwich: "L08-sandwich", saw: "L37-saw", shed: "R05-shed", sheep: "L15-sheep", shell: "L18-shell",
  ship: "L18-ship", shoe: "L18-shoe", six: "L40-six", sock: "L08-sock", spoon: "L36-spoon",
  squid: "L32-squid", squirrel: "L32-squirrel", star: "L08-star", stone: "L21-stone", straw: "L37-straw",
  string: "R10-string", sun: "L02-sun", swing: "L39-swing", taxi: "L40-taxi", tea: "L03-tea",
  tent: "L03-tent", three: "L10-three", thumb: "L10-thumb", tomato: "L03-tomato", tooth: "L10-tooth",
  tree: "L01-tree", turtle: "L03-turtle", twig: "R08-twig", ukulele: "L26-ukulele", umbrella: "L24-umbrella",
  unicorn: "L26-unicorn", van: "L29-van", vase: "L31-vase", vest: "L31-vest", vine: "R08-vine",
  violin: "L31-violin", volcano: "L31-volcano", wagon: "L32-wagon", wave: "L16-wave", web: "L29-web",
  whale: "L30-whale", wheat: "L30-wheat", wheel: "L30-wheel", whisk: "L30-whisk", whistle: "L30-whistle",
  window: "L29-window", wing: "L39-wing", wool: "L35-wool", worm: "L29-worm", yak: "L33-yak",
  yam: "R09-yam", yarn: "L33-yarn", "yo-yo": "L33-yo-yo", yogurt: "L33-yogurt", yolk: "L33-yolk",
  zebra: "L34-zebra", zero: "L34-zero", zipper: "L34-zipper", zoo: "L34-zoo", zucchini: "L34-zucchini",
  drum: "L07-drum", desert: "L11-desert", bone: "L21-bone", rose: "L21-rose", stone: "L21-stone",
  foot: "L35-foot", hook: "L35-hook", cookie: "L35-cookie", book: "L09-book"
};

export function pic(word, answer) {
  const key = word.toLowerCase().replace(/ /g, "-");
  const id = GAME[key];
  if (id) {
    return {
      word,
      answer,
      file: "operation-override/assets/objects/" + id + ".webp",
      placeholder: false,
      say: word
    };
  }
  const slug = key.replace(/[^a-z0-9-]/g, "");
  return {
    word,
    answer,
    file: "pictures/" + slug + ".webp",
    placeholder: true,
    say: word
  };
}

function annotate(item) {
  if (item.t !== "word") return item;
  const w = item.w.toLowerCase();
  const pairs = [];
  for (const pat of ["th", "sh", "ch", "wh", "ng", "qu", "ee", "oo", "aw", "ou", "ow"]) {
    let from = 0;
    while (from < w.length) {
      const at = w.indexOf(pat, from);
      if (at < 0) break;
      pairs.push({ at, letters: pat });
      from = at + pat.length;
    }
  }
  const out = Object.assign({}, item);
  if (pairs.length) out.pairs = pairs;
  if (w.includes("sh")) out.sh = true;
  return out;
}

export function stageType(id, name, itemsLines, extra) {
  return Object.assign({
    id,
    name,
    kind: "type",
    pushback: id === "meet",
    hidden: id === "challenge",
    lines: itemsLines.map((items) => ({
      items: items.map(annotate),
      display: lineDisplay(items),
      keys: lineKeys(items),
      spoken: lineSpoken(items)
    }))
  }, extra || {});
}

export function stagePic(ask, target, sound, pictures, accept) {
  const names = { begin: "Pictures begin", middle: "Pictures middle", end: "Pictures end" };
  return {
    id: ask,
    name: names[ask],
    kind: "picture",
    ask,
    target,
    sound,
    accept: accept || [target],
    pictures
  };
}

/* Spelling place of a letter or digraph. Magic-e and consonant-le count the consonant as the end sound. */
export function spellingPlaces(word, target) {
  const raw = word.toLowerCase();
  const w = raw.replace(/[^a-z]/g, "");
  const t = target.toLowerCase();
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

const OO_SHORT = new Set("book foot hook wool cook look wood good cookie hood stood took shook brook soot oops".split(" "));
const OO_LONG = new Set("moon spoon broom boot food roof room zoo cool pool tool scoop goose loose moose tooth smooth choose shoot soon noon boom bloom loop hoop root mood too balloon igloo kangaroo bamboo".split(" "));
const LONG_O_OW = new Set("snow low slow grow show know blow throw window yellow bowl own row tow mow".split(" "));
const NOT_SHORT_O = new Set(("gold bold cold hold told folk both boat goat coat road moon food boot book foot look hook wool wood good zoo spoon broom tooth balloon igloo door floor " +
  "open bone rose stone rope nose note cone home joke those hope rode code tone stove vote woke spoke most post snow low slow grow show know blow throw").split(/\s+/));
const NOT_SHORT_A = new Set(("cake gate lake cave wave whale face race made take rake fake date fate rate hate cane snake skate state stake taste apron alien acorn ace ape ate age paint rain day play " +
  "ball tall call fall wall small hall walk talk saw jaw claw straw hawk yawn lawn dawn paw law raw draw fawn crawl awful awesome awning awkward " +
  "star car farm arm barn card hard park barn").split(/\s+/));
const NOT_SHORT_E = new Set("tree bee see feet feed seed need seen three free teeth cheese sheep wheel queen creek screen sheet green sweet her fern term".split(" "));
const NOT_SHORT_I = new Set("kite bike nine rice ice tie fire bite dice fine ride side hide tide strike pie die bird dirt girl sir ivy iron icicle".split(" "));
const NOT_SHORT_U = new Set("cube mule use cute fuse refuse flute bugle unicorn ukulele uniform unit music put push full bull".split(" "));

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
  if (answer === "Enter") {
    return !soundMatches(word, sound, place, soundToLetters(sound));
  }
  const letters = answer.toLowerCase();
  const places = spellingPlaces(word, letters);
  if (!places.has(place)) return false;
  if (sound === "oo-short") return OO_SHORT.has(w) && w.includes("oo");
  if (sound === "oo-long") return OO_LONG.has(w) && w.includes("oo");
  if (sound === "ou" || sound === "ow" || sound === "ou/ow") {
    if (LONG_O_OW.has(w)) return false;
    return true;
  }
  if (sound === "short-a") {
    if (NOT_SHORT_A.has(w)) return false;
    if (hasDigraphVowel(w, "a")) return false;
    return true;
  }
  if (sound === "long-a") return (NOT_SHORT_A.has(w) || /a[^aeiou]e/.test(w)) && !/^(apple|attic|ant|alligator|ax|and|ask|at)$/.test(w);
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
    const next = w[idx + 1] || "";
    if ("eiy".includes(next)) return false;
    return true;
  }
  if (sound === "y") {
    return true;
  }
  return true;
}

export function soundToLetters(sound) {
  const map = {
    "short-a": "a", "long-a": "a", "short-e": "e", "short-i": "i", "long-i": "i",
    "short-o": "o", "long-o": "o", "short-u": "u", "long-u": "u", "hard-c": "c",
    "hard-g": "g", "oo-short": "oo", "oo-long": "oo", "ou/ow": "ou"
  };
  return map[sound] || sound;
}
