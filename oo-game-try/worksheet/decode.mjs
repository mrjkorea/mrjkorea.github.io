/* Five words a child can sound out with only the letters taught
   up to and including this lesson. Patterns follow the game's
   lesson order. Early lessons fill the rest with made-up words.
   Once five real words exist, only real words are used. */

const BLOCK = new Set(`
as is his has was of to do go no so he we me be she the her my by
put push pull full bull bush wolf word work worm world from son ton won
love some come done gone give live one once two who what want wash wand
wasp swan swap said are were where there their you your they
move prove lose whose shoe do does none glove
find kind mind child wild mild bind grind blind
most post both host ghost roll poll toll cold gold hold sold told fold bolt colt folk
been wind have comb tomb womb sew
tech chef chord chorus ache
whole who whom whose whoever
yale vol von val vas vag
rise wise guise
az id ad od ok el em ex ix ux
ist est oct int san jan tel las sep mon biz liz zen eng ing
chad chen tee dee cee gee jee vee pee kee lee
jun vip quad node wan max old non ide
hist chan con del les com volt kong
stat dan sin don lan hong jon cal min
ave ron lat tom tim sam ben kim alt
off sol ell lol
that this them then than thus those these though with hath kith cath sith
nat ind des ref res ken def dos hon dod cos col len til nil
ext sox tex pix prix
june rule gun
`.split(/\s+/).filter(Boolean));

/* Real words that are rare, old-fashioned, or not for young children.
   They are never chosen for the five words at the bottom of a page. */
export const NOT_FOR_KIDS = new Set(`
tact hash duke yen wit cod mid lit ill vat fax tax hood ass gang jim dave tom tim sam ben kim dan don ron jon max
`.split(/\s+/).filter(Boolean));

/* Common child-friendly real words with plain short-vowel spelling that the
   pattern maker would otherwise miss (they are not in the frequency list rank). */
const EXTRA_REAL = "yak yap yum yelp".split(" ");

const SHORT_OO = new Set("book cook foot good hook look wood wool hood took stood brook crook".split(" "));
const LONG_OO = new Set("moon food room spoon cool boot zoo broom pool tool roof tooth noon soon hoop loop mood boom coop doom loom toot zoom".split(" "));

const ONSETS = [
  ["", 1],
  ["b", 28], ["c", 4], ["d", 11], ["f", 1], ["g", 25], ["h", 6], ["j", 5],
  ["k", 9], ["l", 22], ["m", 27], ["n", 12], ["p", 23], ["r", 13], ["s", 8],
  ["t", 3], ["v", 31], ["w", 29], ["y", 33], ["z", 34],
  ["bl", 28], ["br", 28], ["cl", 22], ["cr", 13], ["dr", 13], ["fl", 22],
  ["fr", 13], ["gl", 25], ["gr", 25], ["pl", 23], ["pr", 23],
  ["sc", 8], ["sk", 9], ["sl", 22], ["sm", 27], ["sn", 12], ["sp", 23],
  ["st", 8], ["sw", 29], ["tr", 13], ["tw", 29],
  ["scr", 13], ["spl", 23], ["spr", 23], ["str", 13],
  ["ch", 19], ["sh", 18], ["th", 10], ["wh", 30], ["qu", 32]
];

const TWO_OK = new Set("at it if in an on up us ox ax am".split(" "));

const CODAS = [
  ["b", 28], ["d", 11], ["f", 1], ["ff", 1], ["g", 25], ["k", 9], ["ck", 9],
  ["l", 22], ["ll", 22], ["m", 27], ["n", 12], ["p", 23], ["s", 8], ["ss", 8],
  ["t", 3], ["x", 40], ["z", 34], ["zz", 34],
  ["ch", 19], ["sh", 18], ["th", 10], ["ng", 39],
  ["ct", 4], ["ft", 3], ["ld", 22], ["lf", 22], ["lk", 22], ["lp", 23],
  ["lt", 22], ["mp", 27], ["nd", 12], ["nt", 12], ["pt", 23], ["sk", 9],
  ["sp", 23], ["st", 8], ["xt", 40], ["nch", 19]
];

const SHORT = [["a", 2], ["e", 14], ["i", 7], ["o", 20], ["u", 24]];

function known(list, lesson) {
  return list.filter((item) => item[1] <= lesson).map((item) => item[0]);
}

function badSoft(onset, vowel) {
  if ((onset === "c" || onset.endsWith("c")) && (vowel === "e" || vowel === "i")) return true;
  if ((onset === "g" || onset.endsWith("g")) && (vowel === "e" || vowel === "i")) return true;
  if (onset === "sc" && (vowel === "e" || vowel === "i")) return true;
  return false;
}

function pushWord(out, text, lesson) {
  if (!text || text.length < 2 || text.length > 7) return;
  if (BLOCK.has(text)) return;
  if (text.length === 2 && !TWO_OK.has(text)) return;
  if (/ll$/.test(text) && text.endsWith("all")) return;
  out.add(text);
}

function extraFake(lesson, dict) {
  const out = [];
  const vowels = known(SHORT, lesson);
  const onsets = known(ONSETS, lesson).filter((onset) => onset && onset.length <= 2);
  const codas = known(CODAS, lesson).filter((coda) => coda.length === 1 && coda !== "x");
  const push = (text) => {
    if (!text || text.length < 3 || text.length > 6) return;
    if (dict.has(text) || BLOCK.has(text)) return;
    if (/^(.)\1+$/.test(text)) return;
    out.push(text);
  };
  for (const onset of onsets) {
    for (const vowel of vowels) {
      if (badSoft(onset, vowel)) continue;
      for (const coda of codas) {
        push(onset + vowel + coda + vowel);
        push(onset + vowel + coda + vowel + coda);
        push(vowel + coda + vowel);
        push(vowel + coda + vowel + coda);
      }
    }
  }
  return out;
}

function addClosed(out, lesson) {
  const onsets = known(ONSETS, lesson);
  const codas = known(CODAS, lesson);
  const vowels = known(SHORT, lesson);
  for (const onset of onsets) {
    for (const vowel of vowels) {
      if (badSoft(onset, vowel)) continue;
      for (const coda of codas) {
        if (coda === "ck" && lesson < 9) continue;
        if ((coda === "ff" || coda === "ll" || coda === "ss" || coda === "zz") && !vowel) continue;
        pushWord(out, onset + vowel + coda, lesson);
      }
    }
  }
}

function addTeam(out, lesson, team, from, codaOk) {
  if (lesson < from) return;
  const onsets = known(ONSETS, lesson);
  const codas = codaOk ? known(CODAS, lesson).filter((coda) => coda.length === 1 || ["st", "nt", "nd", "th", "sh", "ch", "ng"].includes(coda)) : [""];
  for (const onset of onsets) {
    if (badSoft(onset, team[0])) continue;
    pushWord(out, onset + team, lesson);
    for (const coda of codas) {
      if (!coda || coda === "ck" || coda === "ng" || coda === "x") continue;
      pushWord(out, onset + team + coda, lesson);
    }
  }
}

function addMagic(out, lesson, vowel, from) {
  if (lesson < from) return;
  const onsets = known(ONSETS, lesson);
  const mids = known(CODAS, lesson).filter((coda) => /^[bdfklmnpstz]$/.test(coda) || ["st", "nt", "sk"].includes(coda));
  if (lesson >= 31) mids.push("v");
  for (const onset of onsets) {
    if (badSoft(onset, vowel)) continue;
    for (const mid of mids) {
      if (mid === "s" && vowel === "o") continue;
      pushWord(out, onset + vowel + mid + "e", lesson);
    }
  }
}

function addListed(out, lesson, words, from, letters) {
  if (lesson < from) return;
  for (const word of words) {
    if ([...word].every((ch) => letters(ch, lesson))) pushWord(out, word, lesson);
  }
}

function letterReady(ch, lesson) {
  const at = {
    a: 2, b: 28, c: 4, d: 11, e: 14, f: 1, g: 25, h: 6, i: 7, j: 5,
    k: 9, l: 22, m: 27, n: 12, o: 20, p: 23, q: 32, r: 13, s: 8, t: 3,
    u: 24, v: 31, w: 29, x: 40, y: 33, z: 34
  };
  return (at[ch] || 99) <= lesson;
}

export function patternsFor(lesson) {
  const out = new Set();
  if (lesson < 2) {
    for (let n = 2; n <= 6; n += 1) out.add("f".repeat(n));
    return out;
  }
  addClosed(out, lesson);
  addListed(out, lesson, ["fifth"], 10, letterReady);
  addTeam(out, lesson, "ee", 15, true);
  addMagic(out, lesson, "a", 16);
  addMagic(out, lesson, "i", 17);
  addMagic(out, lesson, "o", 21);
  addMagic(out, lesson, "u", 26);
  addListed(out, lesson, ["cue"], 26, letterReady);
  addListed(out, lesson, EXTRA_REAL, 1, letterReady);
  addListed(out, lesson, SHORT_OO, 35, letterReady);
  addListed(out, lesson, LONG_OO, 36, letterReady);
  addTeam(out, lesson, "aw", 37, true);
  if (lesson >= 38) {
    for (const word of "out loud mouth house cloud count found round shout couch south cow now down town owl plow brown clown crown".split(" ")) {
      if ([...word].every((ch) => letterReady(ch, lesson))) pushWord(out, word, lesson);
    }
  }
  if (lesson >= 39) {
    for (const vowel of known(SHORT, lesson)) {
      for (const onset of known(ONSETS, lesson)) {
        if (badSoft(onset, vowel)) continue;
        pushWord(out, onset + vowel + "ng", lesson);
      }
    }
  }
  return out;
}

const TARGET = [
  null,
  (word) => word.includes("f"),
  (word) => word.includes("a"),
  (word) => word.includes("t"),
  (word) => word.includes("c"),
  (word) => word.includes("j"),
  (word) => word.includes("h"),
  (word) => word.includes("i"),
  (word) => word.includes("s"),
  (word) => word.includes("k"),
  (word) => word.includes("th"),
  (word) => word.includes("d"),
  (word) => word.includes("n"),
  (word) => word.includes("r"),
  (word) => word.includes("e") && !word.includes("ee"),
  (word) => word.includes("ee"),
  (word) => /a[b-df-hj-np-tv-z]{1,2}e$/.test(word),
  (word) => /i[b-df-hj-np-tv-z]{1,2}e$/.test(word),
  (word) => word.includes("sh"),
  (word) => word.includes("ch"),
  (word) => word.includes("o") && !word.includes("oo") && !/o[b-df-hj-np-tv-z]e$/.test(word),
  (word) => /o[b-df-hj-np-tv-z]{1,2}e$/.test(word),
  (word) => word.includes("l"),
  (word) => word.includes("p"),
  (word) => word.includes("u") && !/u[b-df-hj-np-tv-z]e$/.test(word),
  (word) => word.includes("g"),
  (word) => word === "cue" || /u[b-df-hj-np-tv-z]{1,2}e$/.test(word),
  (word) => word.includes("m"),
  (word) => word.includes("b"),
  (word) => word.includes("w") && !word.includes("wh"),
  (word) => word.includes("wh"),
  (word) => word.includes("v"),
  (word) => word.includes("qu"),
  (word) => word.includes("y"),
  (word) => word.includes("z"),
  (word) => SHORT_OO.has(word),
  (word) => LONG_OO.has(word),
  (word) => word.includes("aw"),
  (word) => word.includes("ou") || word.includes("ow"),
  (word) => word.includes("ng"),
  (word) => word.includes("x")
];

function rank(words, lesson, freq) {
  const hit = TARGET[lesson] || (() => false);
  return [...words].sort((a, b) => {
    const ah = hit(a) ? 0 : 1;
    const bh = hit(b) ? 0 : 1;
    if (ah !== bh) return ah - bh;
    const al = a.length <= 2 ? 9 : a.length;
    const bl = b.length <= 2 ? 9 : b.length;
    if (al !== bl) return al - bl;
    const af = freq.get(a) ?? 99999;
    const bf = freq.get(b) ?? 99999;
    if (af !== bf) return af - bf;
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

export function loadCommon(file) {
  const freq = new Map();
  const text = file;
  text.split(/\s+/).forEach((word, index) => {
    const key = word.toLowerCase();
    if (key && !freq.has(key)) freq.set(key, index);
  });
  /* Common words the frequency file skips. A later rank means
     "use this once the more familiar words are already taken." */
  for (const [word, index] of [["yak", 4300], ["yap", 4400], ["yum", 4400], ["yelp", 4400], ["whip", 3100], ["yell", 2800], ["yam", 4200], ["fuse", 4000], ["cue", 200]]) {
    if (!freq.has(word)) freq.set(word, index);
  }
  return freq;
}

export function pickDecodable(lesson, dict, freq, avoid) {
  const skip = new Set(avoid || []);
  if (lesson < 2) {
    return {
      words: ["fff", "ffff", "fffff", "ffffff", "fffffff"].map((text) => ({ text, source: "nonsense" })),
      realCount: 0
    };
  }
  /* Lesson 10 teaches the th in thin. that and this are the other th. */
  if (lesson === 10) {
    const chosen = ["thick", "fifth", "thif", "thaf", "fith"].filter((word) => !skip.has(word));
    const words = chosen.map((text) => ({
      text,
      source: dict.has(text) && freq.has(text) ? "real" : "nonsense"
    }));
    return {
      words,
      realCount: words.filter((word) => word.source === "real").length
    };
  }
  /* Every page word must contain the lesson's own letter or sound (TARGET),
     as well as use only letters taught so far. Words that miss the sound are
     never used, even to fill the line. Real words go first. If fewer than five
     real words contain the sound, made-up drill words that do contain it fill
     the line, like Lessons 1 to 3. */
  const hit = TARGET[lesson] || (() => false);
  const made = patternsFor(lesson);
  const real = [];
  const fake = [];
  for (const word of made) {
    if (!hit(word) || NOT_FOR_KIDS.has(word)) continue;
    if (dict.has(word) && freq.has(word) && (word.length > 2 || TWO_OK.has(word))) real.push(word);
    else if (!dict.has(word)) fake.push(word);
  }
  if (real.filter((word) => !skip.has(word)).length < 5) {
    for (const word of extraFake(lesson, dict)) {
      if (hit(word) && !fake.includes(word) && !skip.has(word)) fake.push(word);
    }
  }
  const realSorted = rank(real, lesson, freq);
  const usable = realSorted.filter((word) => !skip.has(word));
  const words = [];
  if (realSorted.length >= 5) {
    for (const text of usable) {
      if (words.length >= 5) break;
      words.push({ text, source: "real" });
    }
  } else {
    for (const text of usable) words.push({ text, source: "real" });
    const fakeSorted = rank(fake, lesson, freq).sort((a, b) => {
      const av = lesson >= 4 && /^[aeiou]/.test(a) ? 1 : 0;
      const bv = lesson >= 4 && /^[aeiou]/.test(b) ? 1 : 0;
      return av - bv;
    });
    for (const text of fakeSorted) {
      if (skip.has(text) || words.some((word) => word.text === text)) continue;
      if (words.length >= 5) break;
      words.push({ text, source: "nonsense" });
    }
  }
  return {
    words,
    realCount: usable.length
  };
}

export function isPatternWord(word, lesson) {
  return patternsFor(lesson).has(word);
}

/* Made-up fillers use only letters already taught. They are not the
   closed-syllable patterns, so a short word may end on its vowel. */
export function taughtFill(word, lesson) {
  if (lesson < 2) return /^f{3,7}$/.test(word);
  if (isPatternWord(word, lesson)) return true;
  return /^[a-z]{3,6}$/.test(word) && [...word].every((ch) => letterReady(ch, lesson));
}
