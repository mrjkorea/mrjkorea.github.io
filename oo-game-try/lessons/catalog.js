/* Country stages, play order, and original quiet chip tunes.
   Tunes are short loops on scales. They are not real songs. */
(function () {
  const STAGE_ROOT = "../../operation-override/assets/stages/";

  const LETTERS = [
    ["L01", "France", "François", "f", "L01-france", "major"],
    ["L02", "Amsterdam", "Alice", "short a", "L02-amsterdam", "major"],
    ["L03", "Taiwan", "Ting", "t", "L03-taiwan", "penta"],
    ["L04", "Canada", "Carl", "hard c", "L04-canada", "major"],
    ["L05", "Japan", "Jun", "j", "L05-japan", "penta"],
    ["L06", "Haiti", "Henri", "h", "L06-haiti", "major"],
    ["L07", "India", "Indira", "short i", "L07-india", "raga"],
    ["L08", "Singapore", "Siti", "s", "L08-singapore", "penta"],
    ["L09", "Korea", "Kim", "k", "L09-korea", "penta"],
    ["L10", "Athens", "Thea", "th", "L10-athens", "dorian"],
    ["L11", "Dubai", "Dana", "d", "L11-dubai", "phrygian"],
    ["L12", "Nigeria", "Ngozi", "n", "L12-nigeria", "penta"],
    ["L13", "Rio", "Rafael", "r", "L13-rio-de-janeiro", "major"],
    ["L14", "Denmark", "Emma", "short e", "L14-denmark", "minor"],
    ["L15", "Freeport", "Lee", "ee", "L15-freeport", "major"],
    ["L16", "Lake Titicaca", "Abel", "a-e", "L16-lake-titicaca", "minor"],
    ["L17", "Iceland", "Ida", "i-e", "L17-iceland", "minor"],
    ["L18", "Shanghai", "Shan", "sh", "L18-shanghai", "penta"],
    ["L19", "Chile", "Nacho", "ch", "L19-chile", "minor"],
    ["L20", "Oslo", "Otto", "short o", "L20-oslo", "oslo"],
    ["L21", "Rome", "Rosa", "o-e", "L21-rome", "major"],
    ["L22", "Lisbon", "Lia", "l", "L22-lisbon", "minor"],
    ["L23", "Prague", "Petra", "p", "L23-prague", "minor"],
    ["L24", "Hungary", "Hunor", "short u", "L24-hungary", "minor"],
    ["L25", "Ghana", "Gifty", "hard g", "L25-ghana", "penta"],
    ["L26", "Cuba", "Hugo", "u-e", "L26-cuba", "major"],
    ["L27", "Mexico", "Miguel", "m", "L27-mexico", "major"],
    ["L28", "Berlin", "Bruno", "b", "L28-berlin", "minor"],
    ["L29", "Wellington", "Wendy", "w", "L29-wellington", "major"],
    ["L30", "Whitby", "Whitney", "wh", "L30-whitby", "minor"],
    ["L31", "Vietnam", "Vinh", "v", "L31-vietnam", "penta"],
    ["L32", "Queensland", "Quinn", "qu", "L32-queensland", "major"],
    ["L33", "Yemen", "Yusuf", "y", "L33-yemen", "phrygian"],
    ["L34", "Zurich", "Zoe", "z", "L34-zurich", "major"],
    ["L35", "Cook Islands", "Brook", "short oo", "L35-cook-islands", "major"],
    ["L36", "Waterloo", "Joost", "long oo", "L36-waterloo", "minor"],
    ["L37", "Mawlamyine", "Zaw", "aw", "L37-mawlamyine", "penta"],
    ["L38", "South Africa", "Louw", "ou/ow", "L38-south-africa", "major"],
    ["L39", "Bangkok", "Pong", "ng", "L39-bangkok", "penta"],
    ["L40", "Phoenix", "Max", "x", "L40-phoenix", "major"]
  ];

  const SCALES = {
    major: [262, 294, 330, 349, 392, 440, 494],
    minor: [262, 294, 311, 349, 392, 415, 466],
    penta: [262, 294, 330, 392, 440],
    dorian: [262, 294, 311, 349, 392, 440, 466],
    phrygian: [262, 277, 311, 349, 392, 415, 466],
    raga: [220, 233, 262, 294, 311, 349, 392],
    oslo: [220, 247, 262, 294, 330, 294, 262, 247, 196, 220, 247, 220]
  };

  const OSLO_NOTES = [220, 247, 262, 294, 330, 294, 262, 247, 196, 220, 247, 220];
  const SHAPE = [0, 2, 4, 2, 5, 4, 2, 0, 3, 5, 2, 0];

  function motif(scaleName, seed) {
    if (scaleName === "oslo") {
      return { notes: OSLO_NOTES.slice(), stepMs: 420, bass: 110 };
    }
    const scale = SCALES[scaleName] || SCALES.major;
    const notes = SHAPE.map(function (degree, i) {
      return scale[(degree + seed + (i % 3)) % scale.length];
    });
    return { notes: notes, stepMs: 400 + (seed % 5) * 30, bass: scale[0] / 2 };
  }

  const byId = {};
  LETTERS.forEach(function (row, index) {
    const slug = row[4];
    byId[row[0]] = {
      id: row[0],
      n: index + 1,
      kind: "lesson",
      place: row[1],
      friend: row[2],
      sound: row[3],
      slug: slug,
      still: STAGE_ROOT + slug + ".webp",
      loop: STAGE_ROOT + slug + "-loop.mp4",
      music: motif(row[5], index)
    };
  });

  const REVIEWS = [];
  for (let r = 1; r <= 10; r += 1) {
    const id = "R" + (r < 10 ? "0" : "") + r;
    const after = LETTERS[r * 4 - 1][0];
    REVIEWS.push(id);
    byId[id] = {
      id: id,
      n: r,
      kind: "review",
      place: "Inside the drone",
      friend: "",
      sound: "review",
      zapId: after,
      still: byId[after].still,
      loop: byId[after].loop,
      music: { notes: [110, 130, 110, 98, 110, 146, 130, 110], stepMs: 560, bass: 55 }
    };
  }

  const sequence = [];
  for (let r = 0; r < 10; r += 1) {
    for (let k = 0; k < 4; k += 1) sequence.push(LETTERS[r * 4 + k][0]);
    sequence.push(REVIEWS[r]);
  }

  const api = {
    STAGE_ROOT: STAGE_ROOT,
    byId: byId,
    sequence: sequence,
    letters: LETTERS.map(function (row) { return row[0]; }),
    reviews: REVIEWS,
    get: function (id) { return byId[id] || null; },
    nextId: function (id) {
      const i = sequence.indexOf(id);
      if (i < 0 || i + 1 >= sequence.length) return "";
      return sequence[i + 1];
    },
    groups: function () {
      const out = [];
      for (let r = 0; r < 10; r += 1) {
        out.push({
          review: REVIEWS[r],
          lessons: [0, 1, 2, 3].map(function (k) { return LETTERS[r * 4 + k][0]; })
        });
      }
      return out;
    },
    dataUrls: function (id) {
      return ["data/" + id + ".json", "../../oo-lessons-try/data/" + id + ".json"];
    },
    label: function (id) {
      const row = byId[id];
      if (!row) return id;
      if (row.kind === "review") return id + " · Review " + row.n + " · inside the drone";
      return id + " · " + row.place + " · " + row.friend + " · " + row.sound;
    }
  };

  if (typeof window !== "undefined") window.OOCatalog = api;
  if (typeof globalThis !== "undefined") globalThis.OOCatalog = api;
})();
