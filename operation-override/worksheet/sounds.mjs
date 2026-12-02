/* Six picturable words for each lesson sound.
   Three begin with that sound. Three have it at the end or in the middle.
   Short oo, long oo, ng, and x do not begin common English words, so those
   pages use the middle and the end, which is where the sound really is. */

export const SOUND_PAGES = [
  { name: "f", groups: [
    { place: "begin", words: ["fan", "fish", "fork"] },
    { place: "end", words: ["leaf", "roof", "wolf"] }
  ]},
  { name: "short a", groups: [
    { place: "begin", words: ["apple", "ant", "axe"] },
    { place: "middle", words: ["cat", "hat", "map"] }
  ]},
  { name: "t", groups: [
    { place: "begin", words: ["tent", "turtle", "tiger"] },
    { place: "end", words: ["hat", "boat", "net"] }
  ]},
  { name: "hard c", groups: [
    { place: "begin", words: ["cat", "cup", "corn"] },
    { place: "mix", words: ["taco", "music", "picnic"] }
  ]},
  { name: "j", groups: [
    { place: "begin", words: ["jar", "jam", "jacket"] },
    { place: "middle", words: ["banjo", "pajamas", "ninja"] }
  ]},
  { name: "h", groups: [
    { place: "begin", words: ["hat", "horse", "house"] },
    { place: "middle", words: ["beehive", "lighthouse", "grasshopper"] }
  ]},
  { name: "short i", groups: [
    { place: "begin", words: ["igloo", "insect", "ink"] },
    { place: "middle", words: ["pig", "fish", "pin"] }
  ]},
  { name: "s", groups: [
    { place: "begin", words: ["sun", "sock", "star"] },
    { place: "mix", words: ["bus", "mouse", "nest"] }
  ]},
  { name: "k", groups: [
    { place: "begin", words: ["kite", "key", "king"] },
    { place: "mix", words: ["book", "fork", "monkey"] }
  ]},
  { name: "th", groups: [
    { place: "begin", words: ["thumb", "three", "thorn"] },
    { place: "end", words: ["bath", "moth", "tooth"] }
  ]},
  { name: "d", groups: [
    { place: "begin", words: ["dog", "duck", "door"] },
    { place: "end", words: ["bed", "bird", "hand"] }
  ]},
  { name: "n", groups: [
    { place: "begin", words: ["nest", "nut", "nose"] },
    { place: "end", words: ["moon", "fan", "pen"] }
  ]},
  { name: "r", groups: [
    { place: "begin", words: ["ring", "rocket", "rain"] },
    { place: "middle", words: ["parrot", "giraffe", "camera"] }
  ]},
  { name: "short e", groups: [
    { place: "begin", words: ["egg", "elephant", "elbow"] },
    { place: "middle", words: ["bed", "hen", "net"] }
  ]},
  { name: "ee", groups: [
    { place: "begin", words: ["eel", "eagle", "easel"] },
    { place: "mix", words: ["bee", "tree", "feet"] }
  ]},
  { name: "long a", groups: [
    { place: "begin", words: ["ape", "acorn", "apron"] },
    { place: "middle", words: ["cake", "snake", "gate"] }
  ]},
  { name: "long i", groups: [
    { place: "begin", words: ["ice", "iron", "icicle"] },
    { place: "middle", words: ["kite", "bike", "fire"] }
  ]},
  { name: "sh", groups: [
    { place: "begin", words: ["ship", "shell", "shoe"] },
    { place: "end", words: ["fish", "brush", "dish"] }
  ]},
  { name: "ch", groups: [
    { place: "begin", words: ["cheese", "chair", "chick"] },
    { place: "end", words: ["beach", "peach", "bench"] }
  ]},
  { name: "short o", groups: [
    { place: "begin", words: ["octopus", "otter", "ox"] },
    { place: "middle", words: ["pot", "box", "clock"] }
  ]},
  { name: "long o", groups: [
    { place: "begin", words: ["oat", "ocean", "oval"] },
    { place: "middle", words: ["rose", "cone", "rope"] }
  ]},
  { name: "l", groups: [
    { place: "begin", words: ["leaf", "lion", "lamp"] },
    { place: "end", words: ["ball", "bell", "apple"] }
  ]},
  { name: "p", groups: [
    { place: "begin", words: ["pig", "pen", "pot"] },
    { place: "end", words: ["cup", "map", "sheep"] }
  ]},
  { name: "short u", groups: [
    { place: "begin", words: ["umbrella", "umpire", "underwear"] },
    { place: "middle", words: ["bus", "cup", "sun"] }
  ]},
  { name: "hard g", groups: [
    { place: "begin", words: ["goat", "goose", "guitar"] },
    { place: "mix", words: ["dog", "frog", "wagon"] }
  ]},
  { name: "long u", groups: [
    { place: "begin", words: ["unicorn", "uniform", "ukulele"] },
    { place: "middle", words: ["mule", "cube", "bugle"] }
  ]},
  { name: "m", groups: [
    { place: "begin", words: ["moon", "map", "mouse"] },
    { place: "end", words: ["drum", "jam", "arm"] }
  ]},
  { name: "b", groups: [
    { place: "begin", words: ["bee", "bus", "ball"] },
    { place: "mix", words: ["crab", "web", "robot"] }
  ]},
  { name: "w", groups: [
    { place: "begin", words: ["worm", "window", "wolf"] },
    { place: "middle", words: ["sidewalk", "seaweed", "kiwi"] }
  ]},
  { name: "wh", groups: [
    { place: "begin", words: ["whale", "wheel", "whistle"] },
    { place: "middle", words: ["pinwheel", "cartwheel", "cogwheel"] }
  ]},
  { name: "v", groups: [
    { place: "begin", words: ["van", "vase", "volcano"] },
    { place: "mix", words: ["glove", "hive", "river"] }
  ]},
  { name: "qu", groups: [
    { place: "begin", words: ["queen", "quilt", "quill"] },
    { place: "middle", words: ["squid", "squirrel", "liquid"] }
  ]},
  { name: "y", groups: [
    { place: "begin", words: ["yak", "yarn", "yard"] },
    { place: "middle", words: ["crayon", "kayak", "canyon"] }
  ]},
  { name: "z", groups: [
    { place: "begin", words: ["zebra", "zoo", "zipper"] },
    { place: "mix", words: ["buzz", "puzzle", "lizard"] }
  ]},
  { name: "short oo", groups: [
    { place: "middle", words: ["book", "foot", "hook", "cook", "wood", "wool"] }
  ]},
  { name: "long oo", groups: [
    { place: "middle", words: ["moon", "spoon", "boot"] },
    { place: "end", words: ["zoo", "igloo", "bamboo"] }
  ]},
  { name: "aw", groups: [
    { place: "begin", words: ["awning", "autumn", "auto"] },
    { place: "end", words: ["saw", "claw", "straw"] }
  ]},
  { name: "ou/ow", groups: [
    { place: "begin", words: ["owl", "outlet", "outside"] },
    { place: "mix", words: ["cow", "house", "plow"] }
  ]},
  { name: "ng", groups: [
    { place: "middle", words: ["finger", "singer", "penguin"] },
    { place: "end", words: ["king", "wing", "gong"] }
  ]},
  { name: "x", groups: [
    { place: "middle", words: ["taxi", "mixer", "boxer"] },
    { place: "end", words: ["box", "fox", "six"] }
  ]}
];

export function placeLabel(place, name) {
  if (place === "begin") return "Begins with " + name;
  if (place === "end") return "At the end";
  if (place === "middle") return "In the middle";
  return "In the middle or at the end";
}
