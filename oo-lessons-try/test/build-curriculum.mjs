/* Builds oo-lessons-try/data, curriculum.md, and AUDIO-NEEDED.txt.
   Run: node oo-lessons-try/test/build-curriculum.mjs */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import {
  meetLetter, meetDigraph, lines, stageType, stagePic, pic, lineKeys, soundMatches
} from "./model.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");

const WORDS = new Set(
  zlib.gunzipSync(fs.readFileSync(path.join(root, "test", "words-2-15.txt.gz"))).toString("utf8").split("\n")
);

const REAL_TWO = new Set("at it if in an on up us ox am we be me he my by ax is".split(" "));
const BANNED_TWO = new Set("fa af ta ot od".split(" "));

function P(ask, target, sound, cells) {
  return stagePic(ask, target, sound, cells.map(([word, answer]) => pic(word, answer)));
}

function pack(meta) {
  const stages = [
    stageType("meet", "Meet the key", meta.meet),
    stageType("practice", "Practice", meta.practice),
    meta.picA,
    meta.picB,
    stageType("challenge", "Challenge", meta.challenge)
  ];
  const lesson = {
    id: meta.id,
    n: meta.n,
    kind: meta.kind || "lesson",
    place: meta.place,
    friend: meta.friend,
    sound: meta.sound,
    say: meta.say,
    stage_slug: meta.slug,
    allowed_letters: meta.letters,
    allowed_other: meta.other,
    father_line: meta.father,
    meet_letters: meta.meetLetters,
    stages
  };
  if (meta.kind === "review") {
    lesson.after_lesson = meta.after;
    lesson.sounds = meta.sounds;
    lesson.friends = meta.friends;
    lesson.review_story = [
      { id: "zap", text: "The drone zaps the boy and transfers him into itself." },
      { id: "inside", text: "The review is inside the drone. The boy stands on the left. The drone interior is the stage." },
      { id: "explode", text: "When Challenge is finished, the drone explodes and the boy pops out." },
      { id: "reassemble", text: "The drone puts itself back together." }
    ];
  }
  return lesson;
}

const lessons = [];

function add(meta) {
  lessons.push(pack(meta));
}

const sp = ["space"];
const spDot = ["space", "."];
const spAll = ["space", ".", "shift", "?"];

/* ---------- letter lessons ---------- */

add({
  id: "L01", n: 1, place: "France", friend: "François", sound: "f", say: "/f/ as in fan",
  slug: "L01-france", letters: "f", other: sp,
  father: "For the F key, use your left pointer finger.",
  meetLetters: ["f"],
  meet: meetLetter("f"),
  practice: lines([
    "f3 _ f2 _ f3 _ f2",
    "f _ f3 _ f _ f2 _ f",
    "f2 _ f _ f2 _ f3 _ f",
    "f3 _ f _ f2 _ f _ f3",
    "f _ f2 _ f3 _ f2 _ f"
  ]),
  picA: P("begin", "f", "f", [["fan", "f"], ["boat", "Enter"], ["feather", "f"], ["moon", "Enter"], ["fork", "f"], ["tree", "Enter"], ["fountain", "f"], ["hat", "Enter"]]),
  picB: P("end", "f", "f", [["leaf", "f"], ["fan", "Enter"], ["cliff", "f"], ["boat", "Enter"], ["roof", "f"], ["moon", "Enter"], ["wolf", "f"], ["tree", "Enter"]]),
  challenge: lines(["f _ f", "f2 _ f", "f _ f2"])
});

add({
  id: "L02", n: 2, place: "Amsterdam, Netherlands", friend: "Alice", sound: "a", say: "short a /a/ as in hat",
  slug: "L02-amsterdam", letters: "af", other: sp,
  father: "For the A key, use your left little finger.",
  meetLetters: ["a"],
  meet: meetLetter("a"),
  practice: lines([
    "a _ f _ a2 _ f2 _ a",
    "f _ a _ f2 _ a _ f",
    "a2 _ f _ a _ f2 _ a2",
    "f2 _ a2 _ f _ a _ f",
    "a _ a _ f _ f _ a2"
  ]),
  picA: P("begin", "a", "short-a", [["apple", "a"], ["fan", "Enter"], ["attic", "a"], ["fish", "Enter"], ["ant", "a"], ["moon", "Enter"], ["alligator", "a"], ["boat", "Enter"]]),
  picB: P("middle", "a", "short-a", [["hat", "a"], ["fish", "Enter"], ["bag", "a"], ["moon", "Enter"], ["map", "a"], ["tree", "Enter"], ["jam", "a"], ["boat", "Enter"]]),
  challenge: lines(["a _ f", "a2 _ f", "f _ a _ f"])
});

add({
  id: "L03", n: 3, place: "Taiwan", friend: "Ting", sound: "t", say: "/t/ as in tent",
  slug: "L03-taiwan", letters: "aft", other: sp,
  father: "For the T key, use your left pointer finger.",
  meetLetters: ["t"],
  meet: meetLetter("t"),
  practice: lines([
    "t _ fat _ t _ at _ tat",
    "a _ at _ fat _ tat _ aft",
    "f _ fat _ at _ tat _ at",
    "tat _ fat _ at _ aft _ t",
    "at _ fat _ t _ aft _ tat"
  ]),
  picA: P("begin", "t", "t", [["tent", "t"], ["fan", "Enter"], ["tea", "t"], ["apple", "Enter"], ["tomato", "t"], ["moon", "Enter"], ["turtle", "t"], ["fish", "Enter"]]),
  picB: P("end", "t", "t", [["hat", "t"], ["fan", "Enter"], ["pot", "t"], ["moon", "Enter"], ["net", "t"], ["fish", "Enter"], ["tent", "t"], ["tree", "Enter"]]),
  challenge: lines(["t _ at _ fat", "fat _ tat", "a _ at"])
});

add({
  id: "L04", n: 4, place: "Canada", friend: "Carl", sound: "c", say: "hard c /k/ as in cup",
  slug: "L04-canada", letters: "acft", other: sp,
  father: "For the C key, use your left middle finger.",
  meetLetters: ["c"],
  meet: meetLetter("c"),
  practice: lines([
    "c _ cat _ act _ fact _ at",
    "t _ fact _ cat _ act _ fat",
    "a _ act _ cat _ fact _ tat",
    "cat _ fact _ act _ fat _ at",
    "f _ fact _ c _ cat _ act"
  ]),
  picA: P("begin", "c", "hard-c", [["cup", "c"], ["fan", "Enter"], ["corn", "c"], ["tent", "Enter"], ["carrot", "c"], ["apple", "Enter"], ["cabin", "c"], ["moon", "Enter"]]),
  picB: P("middle", "c", "hard-c", [["octopus", "c"], ["fan", "Enter"], ["doctor", "c"], ["moon", "Enter"], ["taco", "c"], ["tree", "Enter"], ["bacon", "c"], ["hat", "Enter"]]),
  challenge: lines(["c _ cat _ act", "cat _ fact", "c _ at"])
});

add({
  id: "L05", n: 5, place: "Japan", friend: "Jun", sound: "j", say: "/j/ as in jam",
  slug: "L05-japan", letters: "acfjt", other: sp,
  father: "For the J key, use your right pointer finger.",
  meetLetters: ["j"],
  meet: meetLetter("j"),
  practice: lines([
    "j _ cat _ j _ fact _ act",
    "j _ fat _ cat _ at _ fact",
    "cat _ j _ act _ fat _ tat",
    "j _ act _ j _ cat _ fact",
    "fact _ cat _ j _ fat _ act"
  ]),
  picA: P("begin", "j", "j", [["jacket", "j"], ["fan", "Enter"], ["jar", "j"], ["moon", "Enter"], ["jellyfish", "j"], ["tree", "Enter"], ["juice", "j"], ["hat", "Enter"]]),
  picB: P("middle", "j", "j", [["banjo", "j"], ["fan", "Enter"], ["ninja", "j"], ["moon", "Enter"], ["pajamas", "j"], ["tree", "Enter"], ["enjoy", "j"], ["hat", "Enter"]]),
  challenge: lines(["j _ cat _ fat", "j _ act", "cat _ j"])
});

add({
  id: "L06", n: 6, place: "Haiti", friend: "Henri", sound: "h", say: "/h/ as in hat",
  slug: "L06-haiti", letters: "acfhjt", other: sp,
  father: "For the H key, use your right pointer finger.",
  meetLetters: ["h"],
  meet: meetLetter("h"),
  practice: lines([
    "h _ hat _ cat _ fact _ hat",
    "h _ fat _ hat _ act _ cat",
    "hat _ cat _ h _ fact _ at",
    "h _ hat _ h _ cat _ fat",
    "fact _ hat _ cat _ act _ h"
  ]),
  picA: P("begin", "h", "h", [["hat", "h"], ["fan", "Enter"], ["hand", "h"], ["moon", "Enter"], ["hill", "h"], ["tree", "Enter"], ["horse", "h"], ["fish", "Enter"]]),
  picB: P("middle", "h", "h", [["beehive", "h"], ["hat", "Enter"], ["fishhook", "h"], ["fan", "Enter"], ["dollhouse", "h"], ["moon", "Enter"], ["keyhole", "h"], ["tree", "Enter"]]),
  challenge: lines(["h _ hat _ cat", "h _ fat", "hat _ h"])
});

add({
  id: "L07", n: 7, place: "India", friend: "Indira", sound: "i", say: "short i /i/ as in pig",
  slug: "L07-india", letters: "acfhijt", other: sp,
  father: "For the I key, use your right middle finger.",
  meetLetters: ["i"],
  meet: meetLetter("i"),
  practice: lines([
    "i _ it _ if _ fit _ hit",
    "i _ hit _ fit _ cat _ it",
    "fit _ hit _ it _ tic _ if",
    "i _ tic _ fit _ hat _ it",
    "hit _ if _ fit _ it _ i"
  ]),
  picA: P("begin", "i", "short-i", [["insect", "i"], ["fan", "Enter"], ["igloo", "i"], ["moon", "Enter"], ["inn", "i"], ["tree", "Enter"], ["infant", "i"], ["hat", "Enter"]]),
  picB: P("middle", "i", "short-i", [["pig", "i"], ["moon", "Enter"], ["fish", "i"], ["tree", "Enter"], ["six", "i"], ["hat", "Enter"], ["lips", "i"], ["fan", "Enter"]]),
  challenge: lines(["i _ it _ fit", "if _ hit", "i _ it"])
});

add({
  id: "L08", n: 8, place: "Singapore", friend: "Siti", sound: "s", say: "/s/ as in sun",
  slug: "L08-singapore", letters: "acfhijst", other: sp,
  father: "For the S key, use your left ring finger.",
  meetLetters: ["s"],
  meet: meetLetter("s"),
  practice: lines([
    "s _ sat _ sit _ fast _ fist",
    "s _ cast _ sift _ hat _ its",
    "fast _ fist _ sat _ sit _ s",
    "s _ its _ cast _ fit _ sat",
    "sit _ fast _ s _ fist _ cast"
  ]),
  picA: P("begin", "s", "s", [["sun", "s"], ["fan", "Enter"], ["sock", "s"], ["moon", "Enter"], ["star", "s"], ["tree", "Enter"], ["sandwich", "s"], ["hat", "Enter"]]),
  picB: P("end", "s", "s", [["bus", "s"], ["fan", "Enter"], ["octopus", "s"], ["moon", "Enter"], ["horse", "s"], ["tree", "Enter"], ["house", "s"], ["hat", "Enter"]]),
  challenge: lines(["s _ sat _ sit", "s _ fast", "sit _ s"])
});

add({
  id: "L09", n: 9, place: "Korea", friend: "Kim", sound: "k", say: "/k/ as in kite",
  slug: "L09-korea", letters: "acfhijkst", other: sp,
  father: "For the K key, use your right middle finger.",
  meetLetters: ["k"],
  meet: meetLetter("k"),
  practice: lines([
    "k _ kit _ kick _ jack _ ask",
    "k _ stick _ stack _ sack _ tick",
    "sick _ tack _ kiss _ skit _ k",
    "task _ ask _ kit _ hack _ stick",
    "jack _ kick _ k _ stack _ sick"
  ]),
  picA: P("begin", "k", "k", [["kite", "k"], ["fan", "Enter"], ["kettle", "k"], ["moon", "Enter"], ["key", "k"], ["tree", "Enter"], ["kimchi", "k"], ["hat", "Enter"]]),
  picB: P("end", "k", "k", [["sock", "k"], ["fan", "Enter"], ["rock", "k"], ["moon", "Enter"], ["fork", "k"], ["tree", "Enter"], ["book", "k"], ["hat", "Enter"]]),
  challenge: lines(["k _ kit _ kick", "k _ ask", "jack _ k"])
});

add({
  id: "L10", n: 10, place: "Athens, Greece", friend: "Thea", sound: "th", say: "th as in thin",
  slug: "L10-athens", letters: "acfhijkst", other: sp,
  father: "For th, type T then H.",
  meetLetters: ["t", "h"],
  meet: meetDigraph("th"),
  practice: lines([
    "th _ thick _ that _ this _ hat",
    "th _ fifth _ thick _ kick _ stick",
    "that _ this _ th _ ask _ jack",
    "thick _ fifth _ that _ kit _ th",
    "this _ thick _ stack _ fifth _ that"
  ]),
  picA: P("begin", "th", "th", [["thumb", "th"], ["fan", "Enter"], ["three", "th"], ["moon", "Enter"], ["thimble", "th"], ["tree", "Enter"], ["thunder", "th"], ["hat", "Enter"]]),
  picB: P("end", "th", "th", [["tooth", "th"], ["fan", "Enter"], ["bath", "th"], ["moon", "Enter"], ["moth", "th"], ["tree", "Enter"], ["path", "th"], ["hat", "Enter"]]),
  challenge: lines(["th _ that _ this", "th _ thick", "that _ th"])
});

add({
  id: "L11", n: 11, place: "Dubai, United Arab Emirates", friend: "Dana", sound: "d", say: "/d/ as in drum",
  slug: "L11-dubai", letters: "acdfhijkst", other: sp,
  father: "For the D key, use your left middle finger.",
  meetLetters: ["d"],
  meet: meetLetter("d"),
  practice: lines([
    "d _ dad _ did _ sad _ had _ kid _ disk _ stick",
    "d _ add _ tad _ fad _ hid _ skid _ kick _ ask",
    "dad _ did _ thick _ that _ this _ stick _ d",
    "d _ disk _ stack _ sack _ had _ sad _ kid",
    "stick _ kick _ dad _ did _ ask _ thick _ d"
  ]),
  picA: P("begin", "d", "d", [["door", "d"], ["fan", "Enter"], ["duck", "d"], ["moon", "Enter"], ["drum", "d"], ["tree", "Enter"], ["desert", "d"], ["hat", "Enter"]]),
  picB: P("end", "d", "d", [["bed", "d"], ["fan", "Enter"], ["hand", "d"], ["moon", "Enter"], ["bird", "d"], ["tree", "Enter"], ["cloud", "d"], ["hat", "Enter"]]),
  challenge: lines(["d _ dad _ did", "sad _ had _ kid", "d _ disk"])
});

add({
  id: "L12", n: 12, place: "Nigeria", friend: "Ngozi", sound: "n", say: "/n/ as in nest",
  slug: "L12-nigeria", letters: "acdfhijknst", other: sp,
  father: "For the N key, use your right pointer finger.",
  meetLetters: ["n"],
  meet: meetLetter("n"),
  practice: lines([
    "n _ and _ hand _ sand _ stand _ can _ fan",
    "n _ ant _ tin _ kin _ skin _ sink _ ink",
    "thin _ ninth _ snack _ scan _ hand _ n",
    "n _ stand _ and _ dad _ did _ stick _ fan",
    "sand _ hand _ can _ tin _ ask _ thick _ n"
  ]),
  picA: P("begin", "n", "n", [["nest", "n"], ["fan", "Enter"], ["net", "n"], ["moon", "Enter"], ["nose", "n"], ["tree", "Enter"], ["nut", "n"], ["hat", "Enter"]]),
  picB: P("end", "n", "n", [["fan", "n"], ["tree", "Enter"], ["moon", "n"], ["hat", "Enter"], ["sun", "n"], ["fish", "Enter"], ["lemon", "n"], ["boat", "Enter"]]),
  challenge: lines(["n _ and _ can", "hand _ sand", "n _ fan"])
});

add({
  id: "L13", n: 13, place: "Rio de Janeiro, Brazil", friend: "Rafael", sound: "r", say: "/r/ as in rope",
  slug: "L13-rio-de-janeiro", letters: "acdfhijknrst", other: spDot,
  father: "For the R key, use your left pointer finger.",
  meetLetters: ["r"],
  meet: meetLetter("r"),
  practice: lines([
    "r _ dad _ ran . _ rat _ track _ craft _ drink",
    "r _ frank _ sat . _ raft _ draft _ trick _ stick",
    "rant _ strand _ and _ hand _ stand . _ r",
    "r _ rid _ tin _ skin _ crack _ drink .",
    "track _ craft _ rat _ ran _ fast . _ r _ ask"
  ]),
  picA: P("begin", "r", "r", [["ring", "r"], ["fan", "Enter"], ["river", "r"], ["moon", "Enter"], ["rocket", "r"], ["tree", "Enter"], ["rainbow", "r"], ["hat", "Enter"]]),
  picB: P("end", "r", "r", [["star", "r"], ["fan", "Enter"], ["feather", "r"], ["moon", "Enter"], ["door", "r"], ["tree", "Enter"], ["bear", "r"], ["hat", "Enter"]]),
  challenge: lines(["r _ rat _ ran .", "dad _ ran .", "r _ track"])
});

add({
  id: "L14", n: 14, place: "Denmark", friend: "Emma", sound: "e", say: "short e /e/ as in bed",
  slug: "L14-denmark", letters: "acdefhijknrst", other: spDot,
  father: "For the E key, use your left middle finger.",
  meetLetters: ["e"],
  meet: meetLetter("e"),
  practice: lines([
    "e _ the _ hen _ sat . _ ten _ red _ hens _ nest",
    "e _ set _ the _ tent . _ test _ rest _ sent _ desk",
    "jet _ then _ fed _ the _ den . _ neck _ rent",
    "e _ net _ ten _ hen _ end . _ the _ red _ nest",
    "the _ tent _ stand . _ rest _ test _ sent _ e"
  ]),
  picA: P("begin", "e", "short-e", [["egg", "e"], ["fan", "Enter"], ["elephant", "e"], ["moon", "Enter"], ["elbow", "e"], ["tree", "Enter"], ["engine", "e"], ["hat", "Enter"]]),
  picB: P("middle", "e", "short-e", [["bed", "e"], ["fan", "Enter"], ["net", "e"], ["moon", "Enter"], ["tent", "e"], ["tree", "Enter"], ["bell", "e"], ["hat", "Enter"]]),
  challenge: lines(["e _ the _ hen .", "ten _ red _ nets", "e _ nest"])
});

add({
  id: "L15", n: 15, place: "Freeport, the Bahamas", friend: "Lee", sound: "ee", say: "long e, spelled ee, as in see",
  slug: "L15-freeport", letters: "acdefhijknrst", other: spDot,
  father: "For ee, type E then E.",
  meetLetters: ["e"],
  meet: meetDigraph("ee"),
  practice: lines([
    "ee _ see _ the _ tree . _ three _ deer _ feed",
    "ee _ need _ the _ feet . _ seek _ creek _ screen",
    "free _ trees _ need _ feed . _ teeth _ three _ ee",
    "ee _ the _ reef . _ see _ keen _ seed _ need _ tree",
    "three _ deer _ see _ the _ creek . _ feed _ ee"
  ]),
  picA: P("middle", "ee", "ee", [["sheep", "ee"], ["fan", "Enter"], ["cheese", "ee"], ["moon", "Enter"], ["wheel", "ee"], ["hat", "Enter"], ["queen", "ee"], ["fish", "Enter"]]),
  picB: P("end", "ee", "ee", [["tree", "ee"], ["fan", "Enter"], ["bee", "ee"], ["moon", "Enter"], ["three", "ee"], ["hat", "Enter"], ["see", "ee"], ["fish", "Enter"]]),
  challenge: lines(["ee _ see _ the _ tree .", "three _ deer", "ee _ feed"])
});

add({
  id: "L16", n: 16, place: "Lake Titicaca, Peru", friend: "Abel", sound: "a-e", say: "long a, spelled a-e, as in cake",
  slug: "L16-lake-titicaca", letters: "acdefhijknrst", other: spDot,
  father: "For a-e, type A, then a quiet E.",
  meetLetters: ["a", "e"],
  meet: meetDigraph("ae"),
  practice: lines([
    "take _ the _ cake . _ safe _ dates _ hate",
    "hate _ the _ fake _ snake . _ skate _ state",
    "ate _ the _ date . _ face _ race _ crate",
    "stake _ the _ cake . _ trade _ trace _ fate",
    "the _ crane _ can _ take _ the _ cake ."
  ]),
  picA: P("begin", "a", "long-a", [["ape", "a"], ["fan", "Enter"], ["ace", "a"], ["moon", "Enter"], ["apron", "a"], ["tree", "Enter"], ["acorn", "a"], ["hat", "Enter"]]),
  picB: P("middle", "a", "long-a", [["cake", "a"], ["fan", "Enter"], ["gate", "a"], ["moon", "Enter"], ["lake", "a"], ["tree", "Enter"], ["cave", "a"], ["hat", "Enter"]]),
  challenge: lines(["take _ the _ cake .", "safe _ date", "ate _ cake"])
});

add({
  id: "L17", n: 17, place: "Iceland", friend: "Ida", sound: "i-e", say: "long i, spelled i-e, as in kite",
  slug: "L17-iceland", letters: "acdefhijknrst", other: spDot,
  father: "For i-e, type I, then a quiet E.",
  meetLetters: ["i", "e"],
  meet: meetDigraph("ie"),
  practice: lines([
    "ride _ the _ kite . _ nine _ fine _ dice _ hide",
    "side _ the _ tide . _ strike _ the _ rice _ fire",
    "tie _ the _ kite _ side . _ nice _ ice",
    "hide _ the _ nine _ kites . _ ride _ the _ tide",
    "ice _ and _ rice . _ the _ fine _ kite _ did _ ride"
  ]),
  picA: P("begin", "i", "long-i", [["ice", "i"], ["fan", "Enter"], ["ivy", "i"], ["moon", "Enter"], ["iron", "i"], ["tree", "Enter"], ["icicle", "i"], ["hat", "Enter"]]),
  picB: P("middle", "i", "long-i", [["bike", "i"], ["fan", "Enter"], ["kite", "i"], ["moon", "Enter"], ["nine", "i"], ["tree", "Enter"], ["rice", "i"], ["hat", "Enter"]]),
  challenge: lines(["ride _ the _ kite .", "nine _ fine", "tie _ ice"])
});

add({
  id: "L18", n: 18, place: "Shanghai, China", friend: "Shan", sound: "sh", say: "sh as in ship",
  slug: "L18-shanghai", letters: "acdefhijknrst", other: spDot,
  father: "For sh, type S then H.",
  meetLetters: ["s", "h"],
  meet: meetDigraph("sh"),
  practice: lines([
    "sh _ the _ fish . _ fresh _ dish _ crash _ shed",
    "sh _ shake _ the _ sheet . _ shine _ the _ shade",
    "trash _ and _ ash . _ shin _ cash _ dash _ rash",
    "sh _ the _ fresh _ fish _ sat . _ shed _ hash",
    "crash _ the _ shed . _ shine _ the _ sheet _ sh"
  ]),
  picA: P("begin", "sh", "sh", [["ship", "sh"], ["fan", "Enter"], ["shell", "sh"], ["moon", "Enter"], ["shoe", "sh"], ["tree", "Enter"], ["sheep", "sh"], ["hat", "Enter"]]),
  picB: P("end", "sh", "sh", [["fish", "sh"], ["fan", "Enter"], ["brush", "sh"], ["moon", "Enter"], ["dish", "sh"], ["tree", "Enter"], ["splash", "sh"], ["hat", "Enter"]]),
  challenge: lines(["sh _ the _ fish .", "fresh _ dish", "sh _ shed"])
});

add({
  id: "L19", n: 19, place: "Chile", friend: "Nacho", sound: "ch", say: "ch as in chair",
  slug: "L19-chile", letters: "acdefhijknrst", other: spDot,
  father: "For ch, type C then H.",
  meetLetters: ["c", "h"],
  meet: meetDigraph("ch"),
  practice: lines([
    "ch _ the _ chick . _ cheese _ chat _ chin _ check",
    "ch _ chest _ and _ chess . _ cheek _ cheer",
    "rich _ inch _ and _ the _ chick . _ chat _ chin",
    "ch _ the _ cheese _ sat . _ check _ the _ chest",
    "cheer _ the _ chick . _ chin _ chat _ chess _ ch"
  ]),
  picA: P("begin", "ch", "ch", [["chair", "ch"], ["fan", "Enter"], ["cheese", "ch"], ["moon", "Enter"], ["cherry", "ch"], ["tree", "Enter"], ["chili pepper", "ch"], ["hat", "Enter"]]),
  picB: P("end", "ch", "ch", [["bench", "ch"], ["fan", "Enter"], ["beach", "ch"], ["moon", "Enter"], ["sandwich", "ch"], ["tree", "Enter"], ["ostrich", "ch"], ["hat", "Enter"]]),
  challenge: lines(["ch _ the _ chick .", "cheese _ chat", "ch _ chin"])
});

/* L20 is the locked Oslo lesson. Displays must match oslo-try exactly. */
const l20begin = [
  { word: "ox", answer: "o", file: "pictures/ox.webp", placeholder: false, say: "ox" },
  { word: "fish", answer: "Enter", file: "pictures/fish.webp", placeholder: false, say: "fish" },
  { word: "otter", answer: "o", file: "pictures/otter.svg", placeholder: true, say: "otter" },
  { word: "sun", answer: "Enter", file: "pictures/sun.webp", placeholder: false, say: "sun" },
  { word: "octopus", answer: "o", file: "pictures/octopus.webp", placeholder: false, say: "octopus" },
  { word: "cat", answer: "Enter", file: "pictures/cat.svg", placeholder: true, say: "cat" },
  { word: "on", answer: "o", file: "pictures/on.svg", placeholder: true, say: "on" },
  { word: "dog", answer: "Enter", file: "pictures/dog.svg", placeholder: true, say: "dog" }
];
const l20middle = [
  { word: "dog", answer: "o", file: "pictures/dog.svg", placeholder: true, say: "dog" },
  { word: "fish", answer: "Enter", file: "pictures/fish.webp", placeholder: false, say: "fish" },
  { word: "rock", answer: "o", file: "pictures/rock.webp", placeholder: false, say: "rock" },
  { word: "sun", answer: "Enter", file: "pictures/sun.webp", placeholder: false, say: "sun" },
  { word: "sock", answer: "o", file: "pictures/sock.webp", placeholder: false, say: "sock" },
  { word: "cat", answer: "Enter", file: "pictures/cat.svg", placeholder: true, say: "cat" },
  { word: "pot", answer: "o", file: "pictures/pot.webp", placeholder: false, say: "pot" },
  { word: "hat", answer: "Enter", file: "pictures/hat.webp", placeholder: false, say: "hat" }
];

add({
  id: "L20", n: 20, place: "Oslo, Norway", friend: "Otto", sound: "o", say: "short o /o/ as in pot",
  slug: "L20-oslo", letters: "acdefhijknorst", other: spDot,
  father: "For the O key, use your right ring finger.",
  meetLetters: ["o"],
  meet: meetLetter("o"),
  practice: lines([
    "o _ hot _ j _ jot _ d _ dot _ not _ rot",
    "o _ not _ dot _ hot _ o _ jot _ o _ nod",
    "hot _ not _ dot _ jot _ rot _ nod _ o",
    "o _ shot _ o _ hot _ not _ dot _ rot",
    "j _ jot _ d _ dot _ o _ odd _ off _ on"
  ]),
  picA: stagePic("begin", "o", "short-o", l20begin),
  picB: stagePic("middle", "o", "short-o", l20middle),
  challenge: lines([
    "o _ hot _ not",
    "hot _ dot _ jot",
    "o _ dot _ hot"
  ])
});

add({
  id: "L21", n: 21, place: "Rome, Italy", friend: "Rosa", sound: "o-e", say: "long o, spelled o-e, as in rope",
  slug: "L21-rome", letters: "acdefhijknorst", other: spDot,
  father: "For o-e, type O, then a quiet E.",
  meetLetters: ["o", "e"],
  meet: meetDigraph("oe"),
  practice: lines([
    "stone _ the _ rose . _ note _ nose _ joke _ those",
    "rode _ the _ cone . _ code _ tone _ stone _ rose",
    "those _ jokes _ rode _ the _ note . _ nose _ oe",
    "the _ stone _ sat . _ joke _ and _ those _ roses",
    "note _ the _ code . _ rose _ stone _ cone _ those"
  ]),
  picA: P("begin", "o", "long-o", [["open", "o"], ["fan", "Enter"], ["oval", "o"], ["moon", "Enter"], ["opal", "o"], ["tree", "Enter"], ["ogre", "o"], ["hat", "Enter"]]),
  picB: P("middle", "o", "long-o", [["bone", "o"], ["fan", "Enter"], ["rose", "o"], ["moon", "Enter"], ["stone", "o"], ["tree", "Enter"], ["rope", "o"], ["hat", "Enter"]]),
  challenge: lines(["stone _ the _ rose .", "note _ nose", "joke _ those"])
});

add({
  id: "L22", n: 22, place: "Lisbon, Portugal", friend: "Lia", sound: "l", say: "/l/ as in leaf",
  slug: "L22-lisbon", letters: "acdefhijklnorst", other: spDot,
  father: "For the L key, use your right ring finger.",
  meetLetters: ["l"],
  meet: meetLetter("l"),
  practice: lines([
    "l _ let _ the _ shell _ fall . _ clock _ still",
    "l _ like _ the _ lake . _ line _ list _ last _ land",
    "tell _ the _ doll . _ hill _ fill _ fell _ sell _ l",
    "l _ the _ sled _ slid . _ left _ felt _ flat _ lot",
    "still _ the _ clock _ ticked . _ shell _ list _ l"
  ]),
  picA: P("begin", "l", "l", [["leaf", "l"], ["fan", "Enter"], ["ladder", "l"], ["moon", "Enter"], ["lake", "l"], ["tree", "Enter"], ["lamp", "l"], ["hat", "Enter"]]),
  picB: P("end", "l", "l", [["bell", "l"], ["fan", "Enter"], ["shell", "l"], ["moon", "Enter"], ["ball", "l"], ["tree", "Enter"], ["apple", "l"], ["hat", "Enter"]]),
  challenge: lines(["l _ the _ lake .", "shell _ clock", "l _ hill"])
});

add({
  id: "L23", n: 23, place: "Prague, Czech Republic", friend: "Petra", sound: "p", say: "/p/ as in pot",
  slug: "L23-prague", letters: "acdefhijklnoprst", other: spDot,
  father: "For the P key, use your right little finger.",
  meetLetters: ["p"],
  meet: meetLetter("p"),
  practice: lines([
    "p _ stop _ the _ ship . _ sheep _ sleep _ spot",
    "p _ plan _ the _ trip . _ drop _ step _ plant",
    "pot _ pan _ pin _ pen . _ top _ sip _ tip _ pop",
    "p _ hope _ the _ rope _ can _ stop . _ pie _ shop",
    "snap _ the _ trap . _ spin _ drip _ trip _ help _ p"
  ]),
  picA: P("begin", "p", "p", [["pot", "p"], ["fan", "Enter"], ["pig", "p"], ["moon", "Enter"], ["pear", "p"], ["tree", "Enter"], ["puppet", "p"], ["hat", "Enter"]]),
  picB: P("end", "p", "p", [["cup", "p"], ["fan", "Enter"], ["map", "p"], ["moon", "Enter"], ["ship", "p"], ["tree", "Enter"], ["sheep", "p"], ["hat", "Enter"]]),
  challenge: lines(["p _ stop _ the _ ship .", "hope _ the _ rope", "p _ pot"])
});

add({
  id: "L24", n: 24, place: "Hungary", friend: "Hunor", sound: "u", say: "short u /u/ as in cup",
  slug: "L24-hungary", letters: "acdefhijklnoprstu", other: spDot,
  father: "For the U key, use your right pointer finger.",
  meetLetters: ["u"],
  meet: meetLetter("u"),
  practice: lines([
    "u _ the _ duck _ ran . _ cup _ sun _ nut _ cut _ hut",
    "u _ just _ shut _ the _ hut . _ luck _ truck _ dust",
    "fun _ run _ up . _ pup _ trust _ crush _ rush _ u",
    "u _ lunch _ and _ punch . _ such _ chunk _ stuck",
    "the _ duck _ sat _ in _ the _ sun . _ just _ us"
  ]),
  picA: P("begin", "u", "short-u", [["umbrella", "u"], ["fan", "Enter"], ["uncle", "u"], ["moon", "Enter"], ["umpire", "u"], ["tree", "Enter"], ["upset", "u"], ["hat", "Enter"]]),
  picB: P("middle", "u", "short-u", [["sun", "u"], ["fan", "Enter"], ["cup", "u"], ["moon", "Enter"], ["nut", "u"], ["tree", "Enter"], ["duck", "u"], ["hat", "Enter"]]),
  challenge: lines(["u _ the _ duck .", "just _ shut", "cup _ sun"])
});

add({
  id: "L25", n: 25, place: "Ghana", friend: "Gifty", sound: "g", say: "hard g /g/ as in goat",
  slug: "L25-ghana", letters: "acdefghijklnoprstu", other: spDot,
  father: "For the G key, use your left pointer finger.",
  meetLetters: ["g"],
  meet: meetLetter("g"),
  practice: lines([
    "g _ the _ green _ frog . _ flag _ dog _ got _ gift",
    "g _ dig _ the _ log . _ pig _ egg _ grass _ grin",
    "tag _ rag _ fig _ and _ hog . _ hug _ the _ dog",
    "g _ get _ the _ gas . _ drag _ the _ green _ flag",
    "the _ dog _ got _ the _ stick . _ frog _ gift _ g"
  ]),
  picA: P("begin", "g", "hard-g", [["goat", "g"], ["fan", "Enter"], ["gold", "g"], ["moon", "Enter"], ["guitar", "g"], ["tree", "Enter"], ["gate", "g"], ["hat", "Enter"]]),
  picB: P("end", "g", "hard-g", [["flag", "g"], ["fan", "Enter"], ["frog", "g"], ["moon", "Enter"], ["egg", "g"], ["tree", "Enter"], ["bag", "g"], ["hat", "Enter"]]),
  challenge: lines(["g _ the _ frog .", "green _ flag", "dog _ got"])
});

add({
  id: "L26", n: 26, place: "Cuba", friend: "Hugo", sound: "u-e", say: "long u, spelled u-e, as in cube",
  slug: "L26-cuba", letters: "acdefghijklnoprstu", other: spDot,
  father: "For u-e, type U, then a quiet E.",
  meetLetters: ["u", "e"],
  meet: meetDigraph("ue"),
  practice: lines([
    "use _ the _ cute _ fuse . _ refuse _ the _ tune",
    "the _ cute _ duck _ can _ use _ it . _ fuse _ ue",
    "refuse _ the _ cute _ hat . _ use _ the _ fuse",
    "duke _ can _ use _ the _ fuse . _ cute _ tune",
    "the _ fuse _ is _ cute . _ refuse _ use _ it"
  ]),
  picA: P("begin", "u", "long-u", [["unicorn", "u"], ["fan", "Enter"], ["ukulele", "u"], ["moon", "Enter"], ["uniform", "u"], ["tree", "Enter"], ["unit", "u"], ["hat", "Enter"]]),
  picB: P("middle", "u", "long-u", [["cube", "u"], ["fan", "Enter"], ["mule", "u"], ["moon", "Enter"], ["flute", "u"], ["tree", "Enter"], ["bugle", "u"], ["hat", "Enter"]]),
  challenge: lines(["use _ the _ fuse .", "cute _ hat", "refuse _ it"])
});

add({
  id: "L27", n: 27, place: "Mexico", friend: "Miguel", sound: "m", say: "/m/ as in moon",
  slug: "L27-mexico", letters: "acdefghijklmnoprstu", other: spDot,
  father: "For the M key, use your right pointer finger.",
  meetLetters: ["m"],
  meet: meetLetter("m"),
  practice: lines([
    "m _ the _ man _ must _ jump . _ milk _ map _ camp",
    "m _ mom _ mop _ mud . _ jam _ ham _ drum _ stamp",
    "smile _ and _ smell _ the _ smoke . _ much _ m",
    "m _ the _ lamp _ is _ damp . _ stem _ sum _ hum",
    "mitten _ and _ music . _ the _ man _ made _ jam"
  ]),
  picA: P("begin", "m", "m", [["moon", "m"], ["fan", "Enter"], ["map", "m"], ["tree", "Enter"], ["mop", "m"], ["hat", "Enter"], ["mitten", "m"], ["fish", "Enter"]]),
  picB: P("end", "m", "m", [["drum", "m"], ["fan", "Enter"], ["jam", "m"], ["tree", "Enter"], ["broom", "m"], ["hat", "Enter"], ["yam", "m"], ["fish", "Enter"]]),
  challenge: lines(["m _ the _ man .", "must _ jump", "jam _ ham"])
});

add({
  id: "L28", n: 28, place: "Berlin, Germany", friend: "Bruno", sound: "b", say: "/b/ as in ball",
  slug: "L28-berlin", letters: "abcdefghijklmnoprstu", other: spDot,
  father: "For the B key, use your left pointer finger.",
  meetLetters: ["b"],
  meet: meetLetter("b"),
  practice: lines([
    "b _ the _ bee _ sat . _ bed _ bus _ bug _ best _ bath",
    "b _ grab _ the _ crab . _ cube _ bone _ bike _ bell",
    "back _ black _ block . _ job _ rub _ tub _ cab _ b",
    "b _ the _ bench _ and _ the _ brush . _ beet _ beef",
    "the _ big _ bug _ bit _ the _ bun . _ bring _ b"
  ]),
  picA: P("begin", "b", "b", [["ball", "b"], ["fan", "Enter"], ["bear", "b"], ["moon", "Enter"], ["boat", "b"], ["tree", "Enter"], ["bus", "b"], ["hat", "Enter"]]),
  picB: P("end", "b", "b", [["crab", "b"], ["fan", "Enter"], ["web", "b"], ["moon", "Enter"], ["cube", "b"], ["tree", "Enter"], ["tub", "b"], ["hat", "Enter"]]),
  challenge: lines(["b _ the _ bee .", "crab _ cube", "best _ bed"])
});

add({
  id: "L29", n: 29, place: "Wellington, New Zealand", friend: "Wendy", sound: "w", say: "/w/ as in web",
  slug: "L29-wellington", letters: "abcdefghijklmnoprstuw", other: spDot,
  father: "For the W key, use your left ring finger.",
  meetLetters: ["w"],
  meet: meetLetter("w"),
  practice: lines([
    "w _ the _ twin _ will _ swim . _ sweet _ west _ web",
    "w _ wish _ and _ twist . _ twig _ twin _ twine",
    "went _ well _ with _ the _ wind . _ wig _ wit _ w",
    "w _ sweep _ the _ web . _ swift _ swell _ swim",
    "the _ wagon _ went _ west . _ win _ the _ twist"
  ]),
  picA: P("begin", "w", "w", [["web", "w"], ["fan", "Enter"], ["watermelon", "w"], ["moon", "Enter"], ["wagon", "w"], ["tree", "Enter"], ["window", "w"], ["hat", "Enter"]]),
  picB: P("middle", "w", "w", [["sandwich", "w"], ["fan", "Enter"], ["kiwi", "w"], ["moon", "Enter"], ["sidewalk", "w"], ["tree", "Enter"], ["homework", "w"], ["hat", "Enter"]]),
  challenge: lines(["w _ the _ web .", "twin _ swim", "wish _ well"])
});

add({
  id: "L30", n: 30, place: "Whitby, England", friend: "Whitney", sound: "wh", say: "wh as in when",
  slug: "L30-whitby", letters: "abcdefghijklmnoprstuw", other: spDot,
  father: "For wh, type W then H.",
  meetLetters: ["w"],
  meet: meetLetter("w"),
  practice: lines([
    "when _ the _ whale _ swam . _ which _ white",
    "while _ the _ whisk _ spun . _ whip _ whack",
    "which _ wheel _ will _ win . _ when _ it _ swam",
    "the _ white _ whale _ went . _ which _ whisk",
    "whack _ the _ whip . _ while _ the _ wheel _ spun"
  ]),
  picA: P("begin", "wh", "wh", [["whale", "wh"], ["fan", "Enter"], ["wheat", "wh"], ["moon", "Enter"], ["wheel", "wh"], ["tree", "Enter"], ["whisk", "wh"], ["hat", "Enter"]]),
  picB: P("middle", "wh", "wh", [["pinwheel", "wh"], ["fan", "Enter"], ["cartwheel", "wh"], ["moon", "Enter"], ["bobwhite", "wh"], ["tree", "Enter"], ["awhile", "wh"], ["hat", "Enter"]]),
  challenge: lines(["when _ the _ whale .", "which _ wheel", "white _ whisk"])
});

add({
  id: "L31", n: 31, place: "Vietnam", friend: "Vinh", sound: "v", say: "/v/ as in van",
  slug: "L31-vietnam", letters: "abcdefghijklmnoprstuvw", other: spDot,
  father: "For the V key, use your left pointer finger.",
  meetLetters: ["v"],
  meet: meetLetter("v"),
  practice: lines([
    "v _ the _ vet _ gave _ the _ van . _ five _ vests",
    "v _ drive _ the _ van . _ save _ the _ vine _ cave",
    "never _ ever _ visit . _ seven _ vote _ vivid _ v",
    "v _ wave _ at _ the _ cave . _ sleeve _ and _ vest",
    "the _ vet _ can _ drive . _ five _ vans _ over _ it"
  ]),
  picA: P("begin", "v", "v", [["van", "v"], ["fan", "Enter"], ["vase", "v"], ["moon", "Enter"], ["vest", "v"], ["tree", "Enter"], ["violin", "v"], ["hat", "Enter"]]),
  picB: P("end", "v", "v", [["wave", "v"], ["fan", "Enter"], ["cave", "v"], ["moon", "Enter"], ["hive", "v"], ["tree", "Enter"], ["glove", "v"], ["hat", "Enter"]]),
  challenge: lines(["v _ the _ van .", "five _ vines", "drive _ over"])
});

add({
  id: "L32", n: 32, place: "Queensland, Australia", friend: "Quinn", sound: "qu", say: "qu /kw/ as in queen",
  slug: "L32-queensland", letters: "abcdefghijklmnopqrstuvw", other: spDot,
  father: "For the Q key, use your left little finger.",
  meetLetters: ["q", "u"],
  meet: meetDigraph("qu"),
  practice: lines([
    "qu _ the _ quick _ queen . _ quit _ the _ quest",
    "qu _ quack _ and _ quote . _ quilt _ quill",
    "the _ queen _ quit _ the _ quest . _ quick _ qu",
    "squid _ and _ the _ quilt . _ quote _ the _ queen",
    "quick _ quill _ quilt . _ the _ queen _ sat"
  ]),
  picA: P("begin", "qu", "qu", [["queen", "qu"], ["fan", "Enter"], ["quill", "qu"], ["moon", "Enter"], ["quilt", "qu"], ["tree", "Enter"], ["quail", "qu"], ["hat", "Enter"]]),
  picB: P("middle", "qu", "qu", [["squirrel", "qu"], ["fan", "Enter"], ["squid", "qu"], ["moon", "Enter"], ["equal", "qu"], ["tree", "Enter"], ["liquid", "qu"], ["hat", "Enter"]]),
  challenge: lines(["qu _ the _ queen .", "quick _ quest", "quilt _ quill"])
});

add({
  id: "L33", n: 33, place: "Yemen", friend: "Yusuf", sound: "y", say: "/y/ as in yes",
  slug: "L33-yemen", letters: "abcdefghijklmnopqrstuvwy", other: spDot,
  father: "For the Y key, use your right pointer finger.",
  meetLetters: ["y"],
  meet: meetLetter("y"),
  practice: lines([
    "y _ yes _ the _ yak _ yet . _ yam _ yell _ yelp",
    "y _ happy _ funny _ puppy . _ candy _ sunny _ sky",
    "my _ dry _ fly _ can _ try . _ cry _ yank _ yolk",
    "y _ the _ happy _ puppy _ sat . _ yes _ yet _ yam",
    "yell _ and _ yelp . _ the _ sunny _ sky _ is _ dry"
  ]),
  picA: P("begin", "y", "y", [["yak", "y"], ["fan", "Enter"], ["yam", "y"], ["moon", "Enter"], ["yarn", "y"], ["tree", "Enter"], ["yogurt", "y"], ["hat", "Enter"]]),
  picB: P("middle", "y", "y", [["kayak", "y"], ["fan", "Enter"], ["canyon", "y"], ["moon", "Enter"], ["papaya", "y"], ["tree", "Enter"], ["backyard", "y"], ["hat", "Enter"]]),
  challenge: lines(["y _ yes _ yet .", "happy _ puppy", "my _ sky"])
});

add({
  id: "L34", n: 34, place: "Zurich, Switzerland", friend: "Zoe", sound: "z", say: "/z/ as in zoo",
  slug: "L34-zurich", letters: "abcdefghijklmnopqrstuvwyz", other: spDot,
  father: "For the Z key, use your left little finger.",
  meetLetters: ["z"],
  meet: meetLetter("z"),
  practice: lines([
    "z _ the _ zebra _ at _ the _ zoo . _ zip _ zap _ buzz",
    "z _ quiz _ size _ zone . _ freeze _ sneeze",
    "fuzz _ fizz _ jazz . _ the _ zipper _ can _ zip",
    "z _ gaze _ at _ the _ maze . _ lazy _ zebra _ zoo",
    "the _ zoo _ is _ big . _ buzz _ and _ zap"
  ]),
  picA: P("begin", "z", "z", [["zebra", "z"], ["fan", "Enter"], ["zero", "z"], ["moon", "Enter"], ["zipper", "z"], ["tree", "Enter"], ["zoo", "z"], ["hat", "Enter"]]),
  picB: P("end", "z", "z", [["buzz", "z"], ["fan", "Enter"], ["jazz", "z"], ["moon", "Enter"], ["quiz", "z"], ["tree", "Enter"], ["fuzz", "z"], ["hat", "Enter"]]),
  challenge: lines(["z _ the _ zoo .", "zebra _ zip", "buzz _ quiz"])
});

add({
  id: "L35", n: 35, place: "Cook Islands", friend: "Brook", sound: "oo", say: "short oo as in book",
  slug: "L35-cook-islands", letters: "abcdefghijklmnopqrstuvwyz", other: spDot,
  father: "For short oo, type O then O.",
  meetLetters: ["o"],
  meet: meetDigraph("oo"),
  practice: lines([
    "b _ book _ w _ wood _ g _ good _ look",
    "oo _ the _ good _ book . _ look _ at _ the _ hook",
    "foot _ hood _ wool . _ cook _ took _ the _ cookie",
    "oo _ stood _ and _ shook . _ brook _ soot _ wood",
    "look _ at _ the _ good _ wool _ hood . _ book _ oo"
  ]),
  picA: P("begin", "oo", "oo-short", [["oops", "oo"], ["fan", "Enter"], ["moon", "Enter"], ["tree", "Enter"], ["hat", "Enter"], ["fish", "Enter"], ["boat", "Enter"], ["sun", "Enter"]]),
  picB: P("middle", "oo", "oo-short", [["book", "oo"], ["moon", "Enter"], ["foot", "oo"], ["zoo", "Enter"], ["hook", "oo"], ["fan", "Enter"], ["wool", "oo"], ["tree", "Enter"]]),
  challenge: lines(["b _ book _ look", "good _ wood", "oo _ hook"])
});

add({
  id: "L36", n: 36, place: "Waterloo, Belgium", friend: "Joost", sound: "oo", say: "long oo as in moon",
  slug: "L36-waterloo", letters: "abcdefghijklmnopqrstuvwyz", other: spDot,
  father: "For long oo, type O then O.",
  meetLetters: ["o"],
  meet: meetDigraph("OO"),
  practice: lines([
    "OO _ the _ moon _ is _ cool . _ spoon _ food _ room",
    "OO _ too _ soon . _ boot _ roof _ tooth _ broom",
    "choose _ the _ goose . _ scoop _ pool _ tool",
    "OO _ balloon _ and _ boom . _ loop _ hoop _ noon",
    "the _ smooth _ food _ is _ cool . _ moon _ too _ OO"
  ]),
  picA: P("middle", "oo", "oo-long", [["moon", "oo"], ["book", "Enter"], ["spoon", "oo"], ["fan", "Enter"], ["boot", "oo"], ["tree", "Enter"], ["broom", "oo"], ["hat", "Enter"]]),
  picB: P("end", "oo", "oo-long", [["zoo", "oo"], ["fan", "Enter"], ["igloo", "oo"], ["moon", "Enter"], ["kangaroo", "oo"], ["tree", "Enter"], ["bamboo", "oo"], ["hat", "Enter"]]),
  challenge: lines(["OO _ the _ moon .", "too _ soon", "cool _ food"])
});

add({
  id: "L37", n: 37, place: "Mawlamyine, Myanmar", friend: "Zaw", sound: "aw", say: "aw as in saw",
  slug: "L37-mawlamyine", letters: "abcdefghijklmnopqrstuvwyz", other: spAll,
  father: "For aw, type A then W.",
  meetLetters: ["a", "w"],
  meet: meetDigraph("aw"),
  practice: lines([
    "Can _ the _ hawk _ yawn _ at _ dawn ?",
    "Did _ the _ fawn _ crawl _ at _ dawn ?",
    "The _ hawk _ saw _ the _ straw .",
    "Draw _ the _ claw _ and _ the _ jaw .",
    "Can _ dawn _ fall _ on _ the _ lawn ?"
  ]),
  picA: P("begin", "aw", "aw", [["awful", "aw"], ["fan", "Enter"], ["awesome", "aw"], ["moon", "Enter"], ["awning", "aw"], ["tree", "Enter"], ["awkward", "aw"], ["hat", "Enter"]]),
  picB: P("end", "aw", "aw", [["saw", "aw"], ["fan", "Enter"], ["jaw", "aw"], ["moon", "Enter"], ["claw", "aw"], ["tree", "Enter"], ["straw", "aw"], ["hat", "Enter"]]),
  challenge: lines(["Can _ the _ hawk _ yawn ?", "Saw _ the _ straw .", "Draw _ the _ claw ."])
});

add({
  id: "L38", n: 38, place: "South Africa", friend: "Louw", sound: "ou/ow", say: "ou as in out (also ow as in cow)",
  slug: "L38-south-africa", letters: "abcdefghijklmnopqrstuvwyz", other: spAll,
  father: "For ou or ow, type O then U, or O then W.",
  meetLetters: ["o", "u", "w"],
  meet: lines([
    "ou",
    "ou ow _ ow",
    "ow _ ou _ ow _ ou",
    "ou ou _ ow ow _ ou",
    "ow _ _ ou _ ow ow"
  ]),
  practice: lines([
    "How _ did _ the _ cow _ get _ out ?",
    "The _ brown _ mouse _ ran _ out .",
    "Shout _ at _ the _ loud _ crowd .",
    "Count _ the _ clouds _ in _ town .",
    "Now _ the _ owl _ can _ growl _ loud ."
  ]),
  picA: P("begin", "ou", "ou/ow", [["owl", "ow"], ["fan", "Enter"], ["out", "ou"], ["moon", "Enter"], ["ouch", "ou"], ["tree", "Enter"], ["outfit", "ou"], ["hat", "Enter"]], ["ou", "ow"]),
  picB: P("end", "ow", "ou/ow", [["cow", "ow"], ["fan", "Enter"], ["meow", "ow"], ["moon", "Enter"], ["eyebrow", "ow"], ["tree", "Enter"], ["plow", "ow"], ["hat", "Enter"]], ["ou", "ow"]),
  challenge: lines(["The _ cow _ ran _ out .", "The _ mouse _ ran .", "Shout _ now ."])
});

/* P() doesn't pass accept. Fix L38 pictures after add... I'll set accept on the stages below if needed.
   stagePic uses accept || [target]. For ou/ow I passed accept as 5th arg but P() ignores it.
   I need to fix P or set accept after. Let me fix in a post step. */

add({
  id: "L39", n: 39, place: "Bangkok, Thailand", friend: "Pong", sound: "ng", say: "ng as in ring",
  slug: "L39-bangkok", letters: "abcdefghijklmnopqrstuvwyz", other: spAll,
  father: "For ng, type N then G.",
  meetLetters: ["n", "g"],
  meet: meetDigraph("ng"),
  practice: lines([
    "ng _ the _ king _ sang _ the _ long _ song .",
    "Bring _ the _ string . _ swing _ and _ sing _ ng",
    "The _ strong _ ring _ is _ on _ the _ gong .",
    "The _ wing _ and _ the _ spring . _ hang _ it",
    "Can _ the _ king _ bring _ the _ string ?"
  ]),
  picA: P("middle", "ng", "ng", [["finger", "ng"], ["fan", "Enter"], ["singer", "ng"], ["moon", "Enter"], ["penguin", "ng"], ["tree", "Enter"], ["mango", "ng"], ["hat", "Enter"]]),
  picB: P("end", "ng", "ng", [["ring", "ng"], ["fan", "Enter"], ["king", "ng"], ["moon", "Enter"], ["wing", "ng"], ["tree", "Enter"], ["gong", "ng"], ["hat", "Enter"]]),
  challenge: lines(["The _ king _ sang .", "Bring _ the _ string .", "Can _ he _ sing ?"])
});

add({
  id: "L40", n: 40, place: "Phoenix, United States", friend: "Max", sound: "x", say: "x /ks/ as in box",
  slug: "L40-phoenix", letters: "abcdefghijklmnopqrstuvwxyz", other: spAll,
  father: "For the X key, use your left ring finger.",
  meetLetters: ["x"],
  meet: meetLetter("x"),
  practice: lines([
    "x _ the _ fox _ sat _ in _ the _ box . _ six _ ox",
    "Fix _ the _ next _ box . _ mix _ wax _ and _ tax",
    "Can _ the _ fox _ exit _ the _ box ?",
    "Taxi _ and _ extra _ text . _ ax _ six _ fox _ x",
    "The _ next _ fox _ is _ in _ the _ box ."
  ]),
  picA: P("middle", "x", "x", [["taxi", "x"], ["fan", "Enter"], ["exit", "x"], ["moon", "Enter"], ["next", "x"], ["tree", "Enter"], ["exam", "x"], ["hat", "Enter"]]),
  picB: P("end", "x", "x", [["box", "x"], ["fan", "Enter"], ["fox", "x"], ["moon", "Enter"], ["ox", "x"], ["tree", "Enter"], ["six", "x"], ["hat", "Enter"]]),
  challenge: lines(["The _ fox _ sat .", "Fix _ the _ box .", "Can _ six _ exit ?"])
});

/* ---------- reviews ---------- */

function rev(meta) {
  meta.kind = "review";
  meta.father = null;
  meta.place = "Inside the drone";
  meta.friend = meta.friends.join(", ");
  meta.sound = meta.sounds.join(", ");
  meta.say = "Review of " + meta.sounds.join(", ") + ". No new key.";
  meta.slug = "review-inside-drone";
  meta.n = Number(meta.id.slice(1));
  add(meta);
}

rev({
  id: "R01", after: 4, sounds: ["f", "a", "t", "c"], friends: ["François", "Alice", "Ting", "Carl"],
  letters: "acft", other: sp, meetLetters: ["a", "c", "f", "t"],
  meet: lines([
    "f _ a _ t _ c",
    "c _ t _ a _ f",
    "a _ f _ c _ t",
    "t _ c _ f _ a",
    "f _ t _ c _ a"
  ]),
  practice: lines([
    "c _ cat _ fat _ act _ fact",
    "t _ at _ cat _ tat _ fact",
    "f _ fat _ fact _ cat _ at",
    "a _ act _ cat _ fat _ aft",
    "cat _ fact _ act _ fat _ at"
  ]),
  picA: P("begin", "a", "short-a", [["apple", "a"], ["fan", "Enter"], ["attic", "a"], ["moon", "Enter"], ["ant", "a"], ["tree", "Enter"], ["alligator", "a"], ["fish", "Enter"]]),
  picB: P("end", "t", "t", [["hat", "t"], ["fan", "Enter"], ["pot", "t"], ["moon", "Enter"], ["net", "t"], ["tree", "Enter"], ["tent", "t"], ["fish", "Enter"]]),
  challenge: lines(["c _ cat _ at", "fat _ fact", "act _ cat"])
});

rev({
  id: "R02", after: 8, sounds: ["j", "h", "i", "s"], friends: ["Jun", "Henri", "Indira", "Siti"],
  letters: "acfhijst", other: sp, meetLetters: ["a", "c", "f", "h", "i", "j", "s", "t"],
  meet: lines([
    "j _ h _ i _ s",
    "s _ i _ h _ j",
    "f _ a _ t _ c _ s",
    "h _ i _ j _ s _ a",
    "s _ h _ j _ i _ t"
  ]),
  practice: lines([
    "s _ sat _ sit _ fast _ fist _ hat",
    "j _ hit _ fit _ if _ it _ sat",
    "h _ hat _ sift _ cast _ its _ fact",
    "staff _ stiff _ fist _ fast _ sit _ j",
    "i _ if _ it _ hit _ fit _ hat _ s"
  ]),
  picA: P("begin", "j", "j", [["jacket", "j"], ["fan", "Enter"], ["jar", "j"], ["moon", "Enter"], ["jellyfish", "j"], ["tree", "Enter"], ["juice", "j"], ["hat", "Enter"]]),
  picB: P("end", "s", "s", [["bus", "s"], ["fan", "Enter"], ["octopus", "s"], ["moon", "Enter"], ["horse", "s"], ["tree", "Enter"], ["house", "s"], ["hat", "Enter"]]),
  challenge: lines(["j _ hat _ sit", "fast _ fist", "s _ if _ it"])
});

rev({
  id: "R03", after: 12, sounds: ["k", "th", "d", "n"], friends: ["Kim", "Thea", "Dana", "Ngozi"],
  letters: "acdfhijknst", other: sp, meetLetters: ["a", "c", "d", "f", "h", "i", "j", "k", "n", "s", "t"],
  meet: lines([
    "k _ th _ d _ n",
    "n _ d _ th _ k",
    "d _ k _ n _ th _ s",
    "th _ n _ k _ d _ h",
    "k _ d _ n _ th _ j"
  ]),
  practice: lines([
    "d _ dad _ and _ hand _ stand _ stick _ thick",
    "n _ snack _ scan _ sink _ skin _ ink _ kick",
    "th _ that _ this _ fifth _ thin _ ninth _ hat",
    "k _ jack _ ask _ task _ stack _ disk _ did",
    "hand _ sand _ stand _ and _ dad _ kid _ stick"
  ]),
  picA: P("begin", "th", "th", [["thumb", "th"], ["fan", "Enter"], ["three", "th"], ["moon", "Enter"], ["thimble", "th"], ["tree", "Enter"], ["thunder", "th"], ["hat", "Enter"]]),
  picB: P("end", "n", "n", [["fan", "n"], ["tree", "Enter"], ["moon", "n"], ["hat", "Enter"], ["sun", "n"], ["fish", "Enter"], ["lemon", "n"], ["boat", "Enter"]]),
  challenge: lines(["d _ dad _ and", "thick _ stick", "hand _ sand"])
});

rev({
  id: "R04", after: 16, sounds: ["r", "e", "ee", "a-e"], friends: ["Rafael", "Emma", "Lee", "Abel"],
  letters: "acdefhijknrst", other: spDot, meetLetters: ["a", "c", "d", "e", "f", "h", "i", "j", "k", "n", "r", "s", "t"],
  meet: lines([
    "r _ e _ ee _ ae",
    "ee _ e _ r _ ae",
    "a _ t _ ee _ r _ e",
    "ae _ ee _ e _ r",
    "e _ r _ ee _ a _ t"
  ]),
  practice: lines([
    "e _ the _ red _ hen _ sat . _ three _ trees _ need",
    "take _ the _ cake . _ rake _ the _ snake _ safe",
    "r _ rat _ ran _ fast . _ track _ craft _ drink",
    "see _ the _ tree . _ feed _ the _ deer _ seed",
    "the _ snake _ ate _ cake . _ skate _ the _ state"
  ]),
  picA: P("begin", "r", "r", [["ring", "r"], ["fan", "Enter"], ["river", "r"], ["moon", "Enter"], ["rocket", "r"], ["tree", "Enter"], ["rainbow", "r"], ["hat", "Enter"]]),
  picB: P("end", "ee", "ee", [["tree", "ee"], ["fan", "Enter"], ["bee", "ee"], ["moon", "Enter"], ["three", "ee"], ["hat", "Enter"], ["see", "ee"], ["fish", "Enter"]]),
  challenge: lines(["the _ red _ hen .", "take _ the _ cake .", "see _ the _ tree"])
});

rev({
  id: "R05", after: 20, sounds: ["i-e", "sh", "ch", "o"], friends: ["Ida", "Shan", "Nacho", "Otto"],
  letters: "acdefhijknorst", other: spDot, meetLetters: ["a", "c", "d", "e", "f", "h", "i", "j", "k", "n", "o", "r", "s", "t"],
  meet: lines([
    "ie _ sh _ ch _ o",
    "o _ ch _ sh _ ie",
    "sh _ o _ ch _ ie",
    "ch _ ie _ o _ sh",
    "o _ sh _ ie _ ch _ o"
  ]),
  practice: lines([
    "o _ hot _ shot _ not . _ the _ fish _ hid",
    "ride _ the _ kite . _ nine _ fine _ dice",
    "ch _ the _ chick _ ate _ cheese . _ chat _ chin",
    "sh _ fresh _ dish _ and _ crash . _ shed _ shin",
    "jot _ dot _ rot _ nod . _ odd _ off _ on _ o"
  ]),
  picA: P("begin", "sh", "sh", [["ship", "sh"], ["fan", "Enter"], ["shell", "sh"], ["moon", "Enter"], ["shoe", "sh"], ["tree", "Enter"], ["sheep", "sh"], ["hat", "Enter"]]),
  picB: P("middle", "o", "short-o", [["rock", "o"], ["fish", "Enter"], ["sock", "o"], ["sun", "Enter"], ["pot", "o"], ["hat", "Enter"], ["dog", "o"], ["cat", "Enter"]]),
  challenge: lines(["o _ hot _ not", "ride _ the _ kite", "the _ fish _ hid"])
});

rev({
  id: "R06", after: 24, sounds: ["o-e", "l", "p", "u"], friends: ["Rosa", "Lia", "Petra", "Hunor"],
  letters: "acdefhijklnoprstu", other: spDot, meetLetters: ["a", "c", "d", "e", "f", "h", "i", "j", "k", "l", "n", "o", "p", "r", "s", "t", "u"],
  meet: lines([
    "oe _ l _ p _ u",
    "u _ p _ l _ oe",
    "l _ u _ p _ o _ e",
    "p _ oe _ u _ l",
    "u _ l _ p _ oe _ u"
  ]),
  practice: lines([
    "the _ duck _ shut _ the _ shed . _ just _ luck",
    "stop _ the _ ship . _ sheep _ sleep _ on _ deck",
    "stone _ rose _ note . _ hope _ the _ rope _ held",
    "like _ the _ lake . _ shell _ clock _ still",
    "cup _ sun _ nut . _ the _ pup _ ran _ up _ the _ hill"
  ]),
  picA: P("begin", "p", "p", [["pot", "p"], ["fan", "Enter"], ["pig", "p"], ["moon", "Enter"], ["pear", "p"], ["tree", "Enter"], ["puppet", "p"], ["hat", "Enter"]]),
  picB: P("middle", "u", "short-u", [["sun", "u"], ["fan", "Enter"], ["cup", "u"], ["moon", "Enter"], ["nut", "u"], ["tree", "Enter"], ["duck", "u"], ["hat", "Enter"]]),
  challenge: lines(["stop _ the _ ship .", "the _ duck _ sat", "hope _ the _ rope"])
});

rev({
  id: "R07", after: 28, sounds: ["g", "u-e", "m", "b"], friends: ["Gifty", "Hugo", "Miguel", "Bruno"],
  letters: "abcdefghijklmnoprstu", other: spDot, meetLetters: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "r", "s", "t", "u"],
  meet: lines([
    "g _ ue _ m _ b",
    "b _ m _ g _ ue",
    "m _ b _ g _ u _ e",
    "ue _ g _ b _ m",
    "b _ g _ m _ ue _ b"
  ]),
  practice: lines([
    "the _ green _ frog _ sat . _ flag _ dog _ got _ it",
    "use _ the _ cute _ fuse . _ the _ bee _ is _ best",
    "the _ man _ must _ jump . _ milk _ jam _ and _ ham",
    "grab _ the _ crab . _ cube _ bone _ bike _ bell _ b",
    "mom _ mop _ mud . _ drum _ stamp _ camp _ much"
  ]),
  picA: P("begin", "m", "m", [["moon", "m"], ["fan", "Enter"], ["map", "m"], ["tree", "Enter"], ["mop", "m"], ["hat", "Enter"], ["mitten", "m"], ["fish", "Enter"]]),
  picB: P("end", "g", "hard-g", [["flag", "g"], ["fan", "Enter"], ["frog", "g"], ["moon", "Enter"], ["egg", "g"], ["tree", "Enter"], ["bag", "g"], ["hat", "Enter"]]),
  challenge: lines(["the _ green _ frog .", "must _ jump", "cute _ bee"])
});

rev({
  id: "R08", after: 32, sounds: ["w", "wh", "v", "qu"], friends: ["Wendy", "Whitney", "Vinh", "Quinn"],
  letters: "abcdefghijklmnopqrstuvw", other: spDot,
  meetLetters: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w"],
  meet: lines([
    "w _ v _ qu _ w",
    "v _ qu _ w _ v",
    "qu _ w _ v _ qu",
    "w _ qu _ v _ w",
    "v _ w _ qu _ v _ w"
  ]),
  practice: lines([
    "when _ the _ whale _ swam . _ which _ white",
    "the _ quick _ queen _ quit _ the _ quest .",
    "drive _ the _ van . _ five _ vests _ save",
    "w _ the _ twin _ will _ swim . _ sweet _ west",
    "squid _ and _ quilt . _ quote _ the _ queen"
  ]),
  picA: P("begin", "wh", "wh", [["whale", "wh"], ["fan", "Enter"], ["wheat", "wh"], ["moon", "Enter"], ["wheel", "wh"], ["tree", "Enter"], ["whisk", "wh"], ["hat", "Enter"]]),
  picB: P("end", "v", "v", [["wave", "v"], ["fan", "Enter"], ["cave", "v"], ["moon", "Enter"], ["hive", "v"], ["tree", "Enter"], ["glove", "v"], ["hat", "Enter"]]),
  challenge: lines(["when _ the _ whale .", "quick _ queen", "drive _ the _ van"])
});

rev({
  id: "R09", after: 36, sounds: ["y", "z", "oo", "oo"], friends: ["Yusuf", "Zoe", "Brook", "Joost"],
  letters: "abcdefghijklmnopqrstuvwyz", other: spDot,
  meetLetters: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "y", "z"],
  meet: lines([
    "y _ z _ oo _ OO",
    "OO _ oo _ z _ y",
    "z _ y _ OO _ oo",
    "oo _ OO _ y _ z",
    "y _ oo _ z _ OO _ y"
  ]),
  practice: lines([
    "y _ the _ happy _ puppy . _ yes _ the _ sky",
    "z _ the _ zebra _ at _ the _ zoo . _ zip _ buzz",
    "oo _ look _ at _ the _ good _ book . _ wood _ hook",
    "OO _ the _ moon _ is _ cool . _ spoon _ food",
    "my _ funny _ yak . _ freeze _ the _ food"
  ]),
  picA: P("begin", "y", "y", [["yak", "y"], ["fan", "Enter"], ["yam", "y"], ["moon", "Enter"], ["yarn", "y"], ["tree", "Enter"], ["yogurt", "y"], ["hat", "Enter"]]),
  picB: P("middle", "oo", "oo-short", [["book", "oo"], ["moon", "Enter"], ["foot", "oo"], ["zoo", "Enter"], ["hook", "oo"], ["fan", "Enter"], ["wool", "oo"], ["tree", "Enter"]]),
  challenge: lines(["yes _ the _ sky", "the _ zoo .", "good _ book"])
});

rev({
  id: "R10", after: 40, sounds: ["aw", "ou/ow", "ng", "x"], friends: ["Zaw", "Louw", "Pong", "Max"],
  letters: "abcdefghijklmnopqrstuvwxyz", other: spAll,
  meetLetters: ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"],
  meet: lines([
    "aw _ ou _ ow _ ng _ x",
    "x _ ng _ ow _ ou _ aw",
    "ng _ aw _ x _ ou _ ow",
    "ow _ aw _ ng _ x _ ou",
    "x _ aw _ ou _ ng _ ow"
  ]),
  practice: lines([
    "Can _ the _ king _ sing _ the _ long _ song ?",
    "Did _ the _ fox _ howl _ at _ the _ cow ?",
    "The _ brown _ mouse _ ran _ out .",
    "Fix _ the _ next _ box . _ six _ ox _ and _ ax",
    "Draw _ the _ straw _ hawk _ at _ dawn ."
  ]),
  picA: P("middle", "ou", "ou/ow", [["cloud", "ou"], ["fan", "Enter"], ["house", "ou"], ["moon", "Enter"], ["crown", "ow"], ["tree", "Enter"], ["mouse", "ou"], ["hat", "Enter"]]),
  picB: P("end", "x", "x", [["box", "x"], ["fan", "Enter"], ["fox", "x"], ["moon", "Enter"], ["ox", "x"], ["tree", "Enter"], ["six", "x"], ["hat", "Enter"]]),
  challenge: lines(["Can _ the _ king _ sing ?", "The _ fox _ ran .", "Fix _ the _ box ."])
});

/* ou/ow stages accept either spelling. */
for (const lesson of lessons) {
  for (const stage of lesson.stages) {
    if (stage.kind === "picture" && (stage.sound === "ou/ow")) stage.accept = ["ou", "ow"];
  }
}

function wordsIn(text) {
  return text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
}

function audit(lesson) {
  const errors = [];
  const allowed = new Set(lesson.allowed_letters.split(""));
  for (const extra of lesson.allowed_other) {
    if (extra === "space") allowed.add(" ");
    else if (extra === "shift") allowed.add("Shift");
    else allowed.add(extra);
  }
  const needLong = lesson.allowed_letters.length >= 10;
  let minPractice = Infinity;
  let maxChallenge = 0;
  for (const stage of lesson.stages) {
    if (stage.kind === "type") {
      if (stage.lines.length !== (stage.id === "challenge" ? 3 : 5)) {
        errors.push(lesson.id + " " + stage.id + " line count " + stage.lines.length);
      }
      for (const line of stage.lines) {
        const n = line.keys.length;
        if (stage.id === "practice") minPractice = Math.min(minPractice, n);
        if (stage.id === "challenge") maxChallenge = Math.max(maxChallenge, n);
        if (stage.id === "practice" && needLong && (n < 24 || n > 36)) {
          errors.push(lesson.id + " practice len " + n + " :: " + line.display);
        }
        for (const key of line.keys) {
          if (!allowed.has(key)) errors.push(lesson.id + " bad key " + key + " in " + line.display);
        }
        for (const item of line.items) {
          if (item.t === "word") {
            const w = item.w;
            if (w.toLowerCase() === "a") errors.push(lesson.id + " standalone a");
            if (w.length === 2 && BANNED_TWO.has(w.toLowerCase())) errors.push(lesson.id + " banned bit " + w);
            if (w.length === 2 && !REAL_TWO.has(w.toLowerCase())) errors.push(lesson.id + " two-letter " + w);
            if (w.length !== 2 && !WORDS.has(w.toLowerCase())) errors.push(lesson.id + " non-word " + w);
            if (w.toLowerCase() === "wh") errors.push(lesson.id + " bare wh");
          }
          if (item.t === "phon" && item.keys === "wh") errors.push(lesson.id + " bare wh phon");
        }
        if (stage.id === "meet") {
          for (const item of line.items) {
            if (item.t === "word") errors.push(lesson.id + " word in meet " + item.w);
          }
          for (const key of line.keys) {
            if (key === " ") continue;
            if (!lesson.meet_letters.includes(key)) errors.push(lesson.id + " meet key " + key);
          }
        }
      }
    }
    if (stage.kind === "picture") {
      if (stage.pictures.length !== 8) errors.push(lesson.id + " " + stage.id + " pics " + stage.pictures.length);
      const answers = stage.pictures.map((p) => p.answer);
      if (answers.every((a) => a === "Enter")) errors.push(lesson.id + " " + stage.id + " all Enter");
      for (const p of stage.pictures) {
        const ok = soundMatches(p.word, stage.sound, stage.ask, p.answer);
        if (!ok) errors.push(lesson.id + " " + stage.ask + " " + p.word + " " + p.answer + " not honest for " + stage.sound);
        for (const bit of wordsIn(p.word)) {
          if (!WORDS.has(bit)) errors.push(lesson.id + " picture non-word " + p.word);
        }
      }
    }
  }
  if (maxChallenge >= minPractice) errors.push(lesson.id + " challenge " + maxChallenge + " not shorter than practice " + minPractice);
  return errors;
}

const problems = lessons.flatMap(audit);
if (problems.length) {
  console.error(problems.join("\n"));
  console.error("\n" + problems.length + " problems");
  process.exit(1);
}

fs.mkdirSync(dataDir, { recursive: true });
for (const lesson of lessons) {
  fs.writeFileSync(path.join(dataDir, lesson.id + ".json"), JSON.stringify(lesson, null, 2) + "\n");
}

const sequence = ["L01", "L02", "L03", "L04", "R01", "L05", "L06", "L07", "L08", "R02", "L09", "L10", "L11", "L12", "R03", "L13", "L14", "L15", "L16", "R04", "L17", "L18", "L19", "L20", "R05", "L21", "L22", "L23", "L24", "R06", "L25", "L26", "L27", "L28", "R07", "L29", "L30", "L31", "L32", "R08", "L33", "L34", "L35", "L36", "R09", "L37", "L38", "L39", "L40", "R10"];
fs.writeFileSync(path.join(dataDir, "index.json"), JSON.stringify({
  sequence,
  note: "Letter lessons use the country stage slug. Reviews use review-inside-drone. L20 lines match the approved Oslo lesson."
}, null, 2) + "\n");

function plainItem(item) {
  if (item.t === "space") return "space";
  if (item.t === "period") return "period";
  if (item.t === "question") return "question mark";
  if (item.t === "letter") {
    if (item.ch === "qu") return "qu (the letter Q)";
    return item.ch.repeat(item.n || 1) + " (" + item.say + " each)";
  }
  if (item.t === "phon") {
    if (item.keys.length === 1) return item.keys.repeat(item.n || 1) + " (" + item.say + " each)";
    return item.keys + " (" + item.say + ")";
  }
  return item.w;
}

function mdLesson(lesson) {
  const linesOut = [];
  const title = lesson.kind === "review"
    ? lesson.id + " after lesson " + lesson.after_lesson + " — inside the drone"
    : lesson.id + " " + lesson.place + " — " + lesson.friend + " — " + lesson.sound;
  linesOut.push("## " + title);
  linesOut.push("");
  if (lesson.kind === "review") {
    linesOut.push("No new key. No father line. Friends: " + lesson.friends.join(", ") + ".");
    linesOut.push("Sounds to mix: " + lesson.sounds.join(", ") + ".");
    linesOut.push("");
    linesOut.push("Before typing: the drone zaps the boy and transfers him into itself. The five stages play inside the drone. When Challenge ends, the drone explodes and the boy pops out. Then the drone puts itself back together.");
    linesOut.push("");
  } else {
    linesOut.push("Father: " + lesson.father_line);
    linesOut.push("");
  }
  linesOut.push("Allowed letters: " + lesson.allowed_letters.split("").join(", ") + ". Other keys: " + lesson.allowed_other.join(", ") + ".");
  linesOut.push("");
  for (const stage of lesson.stages) {
    linesOut.push("### " + stage.name);
    linesOut.push("");
    if (stage.kind === "type") {
      stage.lines.forEach((line, i) => {
        linesOut.push((i + 1) + ". " + line.display.replaceAll("␣", " space "));
        linesOut.push("   Spoken: " + line.spoken.join(" "));
        linesOut.push("   Keys (" + line.keys.length + "): " + line.keys.map((k) => (k === " " ? "space" : k)).join(" "));
      });
    } else {
      linesOut.push("Hear the word. Press " + stage.accept.join(" or ") + " if that sound is at the " + stage.ask + ". Press Enter if it is not. Do not type the word.");
      linesOut.push("");
      stage.pictures.forEach((p, i) => {
        const tag = p.placeholder ? " (placeholder picture)" : "";
        linesOut.push((i + 1) + ". " + p.word + " — " + p.answer + tag);
      });
    }
    linesOut.push("");
  }
  return linesOut.join("\n");
}

const curriculum = [
  "# Operation Override typing curriculum",
  "",
  "All 40 letter lessons and 10 reviews, in the approved Oslo L20 format. This is a test curriculum. Phonetic recordings used on the test are CC BY-NC and are not cleared for the finished game.",
  "",
  "Each letter lesson has five stages: Meet the key, Practice, two picture places, and Challenge. The father says one short line, then the student types. Meet uses only the new key and space. Practice is isolated sounds, then real words. Pictures: hear the word, press the target letter or letters, or Enter. Never type the word. Challenge is shorter and listen-only.",
  "",
  "Reviews R01 to R10 come after every four lessons. Same five stages. No new key and no father line. They mix letters already taught and lean on the four lessons just finished.",
  "",
  "Letter names when the letter is alone: b, d, g, j, w, y, qu. p, c, k, and ch stay phonetic sounds. wh is typed inside words and said like w. There is no bare wh item. Short oo in lesson 35 is o then o as in book, one sound. Period starts at lesson 13. Shift and the question mark start at lesson 37.",
  "",
  "No real word in lessons 1 or 2 can be spelled with only those letters, so those Practice stages stay on the isolated sound. The first real words are in lesson 3: fat, at, tat, aft.",
  "",
  "In he, be, me, and we, the e says its name. In is, the s says /z/. zoo in lesson 34 uses the long oo spelling two lessons before that sound is named. Final y says long e in happy and long i in my and sky.",
  "",
  lessons.map(mdLesson).join("\n")
].join("\n");
fs.writeFileSync(path.join(root, "curriculum.md"), curriculum);

const reuseHarper = new Map(Object.entries({
  "space": "oslo-try/harper/space.mp3",
  "the letter J": "oslo-try/harper/the-letter-j.mp3",
  "the letter D": "oslo-try/harper/the-letter-d.mp3",
  "the letter B": "phonics-test/practice-lines/items/harper-letter-b.mp3",
  "the letter W": "phonics-test/practice-lines/items/harper-letter-w.mp3",
  "the letter G": "phonics-test/practice-lines/items/harper-letter-g.mp3",
  "hot": "oslo-try/harper/hot.mp3",
  "jot": "oslo-try/harper/jot.mp3",
  "dot": "oslo-try/harper/dot.mp3",
  "not": "oslo-try/harper/not.mp3",
  "rot": "oslo-try/harper/rot.mp3",
  "nod": "oslo-try/harper/nod.mp3",
  "shot": "oslo-try/harper/shot.mp3",
  "odd": "oslo-try/harper/odd.mp3",
  "off": "oslo-try/harper/off.mp3",
  "on": "oslo-try/harper/on.mp3",
  "ox": "oslo-try/harper/ox.mp3",
  "fish": "oslo-try/harper/fish.mp3",
  "otter": "oslo-try/harper/otter.mp3",
  "sun": "oslo-try/harper/sun.mp3",
  "octopus": "oslo-try/harper/octopus.mp3",
  "cat": "oslo-try/harper/cat.mp3",
  "dog": "oslo-try/harper/dog.mp3",
  "hat": "oslo-try/harper/hat.mp3",
  "net": "oslo-try/harper/net.mp3",
  "leaf": "oslo-try/harper/leaf.mp3",
  "foot": "oslo-try/harper/foot.mp3",
  "rock": "oslo-try/harper/rock.mp3",
  "sock": "oslo-try/harper/sock.mp3",
  "pot": "oslo-try/harper/pot.mp3",
  "fat": "phonics-test/practice-lines/items/harper-fat.mp3",
  "at": "phonics-test/practice-lines/items/harper-at.mp3",
  "tat": "phonics-test/practice-lines/items/harper-tat.mp3",
  "book": "phonics-test/practice-lines/items/harper-book.mp3",
  "wood": "phonics-test/practice-lines/items/harper-wood.mp3",
  "good": "phonics-test/practice-lines/items/harper-good.mp3",
  "look": "phonics-test/practice-lines/items/harper-look.mp3"
}));

const reusePhon = new Map(Object.entries({
  "sounds/01-f.mp3": "oslo-try/sounds/01-f.mp3",
  "sounds/03-t.mp3": "oslo-try/sounds/03-t.mp3",
  "sounds/06-h.mp3": "oslo-try/sounds/06-h.mp3",
  "sounds/08-s.mp3": "oslo-try/sounds/08-s.mp3",
  "sounds/12-n.mp3": "oslo-try/sounds/12-n.mp3",
  "sounds/13-r.mp3": "oslo-try/sounds/13-r.mp3",
  "sounds/18-sh.mp3": "oslo-try/sounds/18-sh.mp3",
  "sounds/20-short-o.mp3": "oslo-try/sounds/20-short-o.mp3"
}));

const clips = new Map();
function addClip(file, text, kind) {
  const prev = clips.get(file);
  if (prev && prev.text !== text) throw new Error("clip clash " + file);
  clips.set(file, { file, text, kind });
}

for (const lesson of lessons) {
  if (lesson.father_line) {
    const slug = lesson.id.toLowerCase();
    addClip("voice/dad/father-" + slug + ".mp3", lesson.father_line, "father");
  }
  for (const stage of lesson.stages) {
    if (stage.kind === "type") {
      for (const line of stage.lines) {
        for (const item of line.items) {
          if (item.t === "space") addClip("harper/space.mp3", "space", "harper");
          else if (item.t === "period") addClip("harper/period.mp3", "period", "harper");
          else if (item.t === "question") addClip("harper/question-mark.mp3", "question mark", "harper");
          else if (item.t === "letter") addClip("harper/" + item.id + ".mp3", item.say, "harper");
          else if (item.t === "phon") addClip(item.phon, item.say, "phonetic");
          else if (item.t === "word") addClip("harper/" + item.say.replace(/[^a-z0-9]+/g, "-") + ".mp3", item.say, "harper");
        }
      }
    } else {
      for (const p of stage.pictures) addClip("harper/" + p.word.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".mp3", p.say, "harper");
    }
  }
}

const audio = [];
audio.push("Operation Override — audio still to record, and audio already in oslo-try or phonics-test.");
audio.push("No Fish key on this agent. Nothing here was sent to Fish.");
audio.push("Miss Harper (keyboard, words, letter names, space, period, question mark): Fish reference 736de7d32d7949469ba4664bce9f3f32, model s2.1-pro-free only.");
audio.push("Father (one short line): Fish dad 811060e4f28a411da6e3cd92e0a40a6e. Not HAL. Not Harper.");
audio.push("Phonetic isolated sounds on the test are CC BY-NC (margo_heston / Freesound where noted). Fine for a test. Not cleared for the finished game.");
audio.push("Boy happy and HAL tease / upset already exist in oslo-try. Reuse them. Do not record new ones.");
audio.push("");
audio.push("REUSE boy happy");
for (let i = 1; i <= 5; i++) audio.push("REUSE oslo-try/voice/boy/happy-0" + i + ".mp3");
audio.push("");
audio.push("REUSE HAL tease (mistake) and upset (stage clear)");
for (let i = 1; i <= 10; i++) {
  const n = String(i).padStart(2, "0");
  audio.push("REUSE oslo-try/voice/drone/tease-" + n + ".mp3");
  audio.push("REUSE oslo-try/voice/drone/upset-" + n + ".mp3");
}
audio.push("");
audio.push("NEEDED review story sounds (no art in this folder; these beats are specified, not animated here)");
audio.push("NEEDED voice/story/review-zap.mp3  text: zap, the drone takes the boy inside");
audio.push("NEEDED voice/story/review-inside.mp3  text: inside the drone");
audio.push("NEEDED voice/story/review-explode.mp3  text: the drone explodes, the boy pops out");
audio.push("NEEDED voice/story/review-reassemble.mp3  text: the drone puts itself back together");
audio.push("NEEDED art review-inside-drone stage, zap, explode, pop-out, reassemble. Not in this curriculum folder.");
audio.push("");

const grouped = { father: [], harper: [], phonetic: [] };
for (const clip of clips.values()) grouped[clip.kind].push(clip);
for (const kind of ["father", "phonetic", "harper"]) {
  audio.push(kind.toUpperCase());
  grouped[kind].sort((a, b) => a.file.localeCompare(b.file) || a.text.localeCompare(b.text));
  for (const clip of grouped[kind]) {
    let status = "NEEDED";
    let src = "";
    if (kind === "father" && clip.text === "For the O key, use your right ring finger.") {
      status = "REUSE";
      src = "oslo-try/voice/dad/father-o.mp3";
    }
    if (kind === "harper" && reuseHarper.has(clip.text)) {
      status = "REUSE";
      src = reuseHarper.get(clip.text);
    }
    if (kind === "phonetic" && reusePhon.has(clip.file)) {
      status = "REUSE";
      src = reusePhon.get(clip.file);
    }
    audio.push(status + " " + clip.file + "  text: " + clip.text + (src ? "  source: " + src : ""));
  }
  audio.push("");
}

fs.writeFileSync(path.join(root, "AUDIO-NEEDED.txt"), audio.join("\n"));
console.log("wrote " + lessons.length + " lessons, " + clips.size + " clips");
