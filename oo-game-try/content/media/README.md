# oo-game-try clip map

Clip list for the test game. The shell plays a film when `clips.json` has one, and otherwise shows that slot's still for as long as the voice lines last.

Re-running this script is the only step when new films land:

```bash
node oo-game-try/content/media/build-clips.mjs
```

Run it from the repository root. The script uses paths next to itself, so the working directory can be anywhere. It rewrites:

- `oo-game-try/content/clips.json`
- `oo-game-try/content/stills.json`
- `oo-game-try/content/media/README.md` (this file)

Offline checks, with no network:

```bash
node oo-game-try/content/media/build-clips.mjs --self-test
node oo-game-try/content/media/build-clips.mjs --check
```

Last probe: 2026-12-02T03:16:05.065Z

## How a film is chosen

Each slot is checked with HTTP HEAD. Redirects are followed. The first URL that returns a file wins.

1. `https://mrjkorea.github.io/operation-override-media/game-try/films/<folder>/<kind>.mp4`
   Opening is `game-try/films/opening-film.mp4`. Ending is `game-try/ending/ending-film.mp4`.
2. Greeting and friend-loop only, when step 1 has no file: `https://mrjkorea.github.io/operation-override-media/<folder>/<kind>.mp4`. The entry is marked `"old": true`.
3. When neither URL is a file, `films[slot]` is `null`. The shell shows the still.

Arrival, key-won, and history-film resolve only to a game-try film. A missing game-try file stays `null`.

`accepted` is `true` only for `history-film` of 27-mexico, 28-berlin, 34-zurich, 35-cook-islands, and 38-south-africa, and only when that film file was found. The manifest `accepted` column lists the same five history films.

When `game-try/manifest.tsv` lists the chosen game-try file, `source` and `source_md5` are copied onto the entry. The ending film is marked `"unchecked": true` while its manifest kind still says it is the old unchecked ending.

Stored URLs are page-relative from `oo-game-try/index.html` (`../operation-override-media/...`, `../operation-override/assets/...`).

## How a still is chosen

Every film slot has a still key.

| Slot | Still |
| --- | --- |
| arrival, key-won | `game-try/stills/<folder>/<kind>-start.webp`. When that file is missing, `../operation-override/assets/<folder>/<kind>.webp` with `"old-rule": true`. |
| greeting | `../operation-override/assets/<folder>/greeting.webp` |
| friend-loop | `../operation-override/assets/<folder>/friend.webp` |
| history-film | `../operation-override/assets/<folder>/history-1.webp` through `history-4.webp`, in that order |
| opening | `../operation-override/assets/opening/opening-film.webp` |
| ending | `game-try/ending/end-*.webp`, names taken from `manifest.tsv`, in manifest order |

## art-fixes/fixes.json

When `oo-game-try/art-fixes/fixes.json` exists, every chosen film and still URL is rewritten before the files are saved. This run: Applied 2 replacements.

Shapes the script reads:

- `{ "replacements": [ { "old": "<url>", "new": "<url>" } ] }` (`from` / `url` and `to` / `replacement` work too; a `fixes` or `urls` array is read the same way)
- `{ "replace": { "<old url>": "<new url>" } }`
- A flat object whose keys are URLs

A match counts whether the old URL is absolute (`https://mrjkorea.github.io/...`), root-relative (`/operation-override/...`), or page-relative (`../operation-override/...`).

## JSON shape

`clips.json` is `{ "version": 1, "films": {...}, "stills": {...} }`.

- Key `<folder>/<kind>`. Opening is `opening/opening`. Ending is `ending/ending`. Place keys are `01-france/arrival` and the same for `key-won`, `greeting`, `friend-loop`, `history-film`.
- `films[key]` is `{ "url", "accepted", "old" }` plus `source`, `source_md5`, and `unchecked` when they apply, or `null`.
- `stills[key]` is one URL string. `history-film` and `ending` are arrays of URLs in show order.
- `stills.json` `slots[key]` is `{ "urls": [...], "old-rule": false }` plus `source` / `source_md5` when the manifest has them. Ending parts that carry their own source are listed under `parts`.

There are 40 places and 202 film slots (opening, 40 places × 5 kinds, ending).

## This probe

Manifest: Present (`Wed, 02 Dec 2026 03:11:23 GMT`).

| Kind | Slots | game-try film | old film | no film | accepted |
| --- | ---: | ---: | ---: | ---: | ---: |
| opening | 1 | 1 | 0 | 0 | 0 |
| arrival | 40 | 40 | 0 | 0 | 0 |
| key-won | 40 | 40 | 0 | 0 | 0 |
| greeting | 40 | 40 | 0 | 0 | 0 |
| friend-loop | 40 | 40 | 0 | 0 | 0 |
| history-film | 40 | 40 | 0 | 0 | 5 |
| ending | 1 | 1 | 0 | 0 | 0 |

### Accepted films

- 27-mexico/history-film `../operation-override-media/game-try/films/27-mexico/history-film.mp4`
- 28-berlin/history-film `../operation-override-media/game-try/films/28-berlin/history-film.mp4`
- 34-zurich/history-film `../operation-override-media/game-try/films/34-zurich/history-film.mp4`
- 35-cook-islands/history-film `../operation-override-media/game-try/films/35-cook-islands/history-film.mp4`
- 38-south-africa/history-film `../operation-override-media/game-try/films/38-south-africa/history-film.mp4`

### Old films

These greeting and friend-loop slots use the old media-root film. A new game-try file replaces them on the next run.

- none

### Slots with no film

The shell shows the still.

- none

### Old-rule stills

Arrival or key-won stills that fell back to `operation-override/assets/<folder>/<kind>.webp`.

- none

### Ending stills

- `../operation-override-media/game-try/ending/end-boom.webp`
- `../operation-override-media/game-try/ending/end-fall.webp`
- `../operation-override-media/game-try/ending/end-keyboards-on.webp`
- `../operation-override-media/game-try/ending/end-sky-empty.webp`
- `../operation-override-media/game-try/ending/end-station.webp`

### Missing URLs

A game-try greeting or friend-loop miss is expected while those films are being remade. Any other miss is a hole in this probe.

- none
