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

Last probe: 2026-12-02T02:28:34.403Z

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

When `oo-game-try/art-fixes/fixes.json` exists, every chosen film and still URL is rewritten before the files are saved. This run: NOT FOUND. No URL was rewritten.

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

Manifest: Present (`Wed, 02 Dec 2026 02:18:40 GMT`).

| Kind | Slots | game-try film | old film | no film | accepted |
| --- | ---: | ---: | ---: | ---: | ---: |
| opening | 1 | 1 | 0 | 0 | 0 |
| arrival | 40 | 40 | 0 | 0 | 0 |
| key-won | 40 | 40 | 0 | 0 | 0 |
| greeting | 40 | 0 | 33 | 7 | 0 |
| friend-loop | 40 | 0 | 33 | 7 | 0 |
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

- 01-france: greeting, friend-loop
- 02-amsterdam: greeting, friend-loop
- 03-taiwan: greeting, friend-loop
- 04-canada: greeting, friend-loop
- 05-japan: greeting, friend-loop
- 06-haiti: greeting, friend-loop
- 07-india: greeting, friend-loop
- 08-singapore: greeting, friend-loop
- 09-korea: greeting, friend-loop
- 10-athens: greeting, friend-loop
- 11-dubai: greeting, friend-loop
- 12-nigeria: greeting, friend-loop
- 18-shanghai: greeting, friend-loop
- 21-rome: greeting, friend-loop
- 22-lisbon: greeting, friend-loop
- 23-prague: greeting, friend-loop
- 24-hungary: greeting, friend-loop
- 25-ghana: greeting, friend-loop
- 26-cuba: greeting, friend-loop
- 27-mexico: greeting, friend-loop
- 28-berlin: greeting, friend-loop
- 29-wellington: greeting, friend-loop
- 30-whitby: greeting, friend-loop
- 31-vietnam: greeting, friend-loop
- 32-queensland: greeting, friend-loop
- 33-yemen: greeting, friend-loop
- 34-zurich: greeting, friend-loop
- 35-cook-islands: greeting, friend-loop
- 36-waterloo: greeting, friend-loop
- 37-mawlamyine: greeting, friend-loop
- 38-south-africa: greeting, friend-loop
- 39-bangkok: greeting, friend-loop
- 40-phoenix: greeting, friend-loop

### Slots with no film

The shell shows the still.

- 13-rio-de-janeiro: greeting, friend-loop
- 14-denmark: greeting, friend-loop
- 15-freeport: greeting, friend-loop
- 16-lake-titicaca: greeting, friend-loop
- 17-iceland: greeting, friend-loop
- 19-chile: greeting, friend-loop
- 20-oslo: greeting, friend-loop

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

- 01-france/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/01-france/greeting.mp4`
- 01-france/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/01-france/friend-loop.mp4`
- 02-amsterdam/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/02-amsterdam/greeting.mp4`
- 02-amsterdam/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/02-amsterdam/friend-loop.mp4`
- 03-taiwan/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/03-taiwan/greeting.mp4`
- 03-taiwan/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/03-taiwan/friend-loop.mp4`
- 04-canada/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/04-canada/greeting.mp4`
- 04-canada/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/04-canada/friend-loop.mp4`
- 05-japan/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/05-japan/greeting.mp4`
- 05-japan/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/05-japan/friend-loop.mp4`
- 06-haiti/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/06-haiti/greeting.mp4`
- 06-haiti/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/06-haiti/friend-loop.mp4`
- 07-india/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/07-india/greeting.mp4`
- 07-india/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/07-india/friend-loop.mp4`
- 08-singapore/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/08-singapore/greeting.mp4`
- 08-singapore/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/08-singapore/friend-loop.mp4`
- 09-korea/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/09-korea/greeting.mp4`
- 09-korea/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/09-korea/friend-loop.mp4`
- 10-athens/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/10-athens/greeting.mp4`
- 10-athens/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/10-athens/friend-loop.mp4`
- 11-dubai/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/11-dubai/greeting.mp4`
- 11-dubai/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/11-dubai/friend-loop.mp4`
- 12-nigeria/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/12-nigeria/greeting.mp4`
- 12-nigeria/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/12-nigeria/friend-loop.mp4`
- 13-rio-de-janeiro/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/13-rio-de-janeiro/greeting.mp4`
- 13-rio-de-janeiro/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/13-rio-de-janeiro/greeting.mp4`
- 13-rio-de-janeiro/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/13-rio-de-janeiro/friend-loop.mp4`
- 13-rio-de-janeiro/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/13-rio-de-janeiro/friend-loop.mp4`
- 14-denmark/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/14-denmark/greeting.mp4`
- 14-denmark/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/14-denmark/greeting.mp4`
- 14-denmark/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/14-denmark/friend-loop.mp4`
- 14-denmark/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/14-denmark/friend-loop.mp4`
- 15-freeport/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/15-freeport/greeting.mp4`
- 15-freeport/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/15-freeport/greeting.mp4`
- 15-freeport/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/15-freeport/friend-loop.mp4`
- 15-freeport/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/15-freeport/friend-loop.mp4`
- 16-lake-titicaca/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/16-lake-titicaca/greeting.mp4`
- 16-lake-titicaca/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/16-lake-titicaca/greeting.mp4`
- 16-lake-titicaca/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/16-lake-titicaca/friend-loop.mp4`
- 16-lake-titicaca/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/16-lake-titicaca/friend-loop.mp4`
- 17-iceland/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/17-iceland/greeting.mp4`
- 17-iceland/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/17-iceland/greeting.mp4`
- 17-iceland/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/17-iceland/friend-loop.mp4`
- 17-iceland/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/17-iceland/friend-loop.mp4`
- 18-shanghai/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/18-shanghai/greeting.mp4`
- 18-shanghai/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/18-shanghai/friend-loop.mp4`
- 19-chile/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/19-chile/greeting.mp4`
- 19-chile/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/19-chile/greeting.mp4`
- 19-chile/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/19-chile/friend-loop.mp4`
- 19-chile/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/19-chile/friend-loop.mp4`
- 20-oslo/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/20-oslo/greeting.mp4`
- 20-oslo/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/20-oslo/greeting.mp4`
- 20-oslo/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/20-oslo/friend-loop.mp4`
- 20-oslo/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/20-oslo/friend-loop.mp4`
- 21-rome/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/21-rome/greeting.mp4`
- 21-rome/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/21-rome/friend-loop.mp4`
- 22-lisbon/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/22-lisbon/greeting.mp4`
- 22-lisbon/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/22-lisbon/friend-loop.mp4`
- 23-prague/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/23-prague/greeting.mp4`
- 23-prague/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/23-prague/friend-loop.mp4`
- 24-hungary/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/24-hungary/greeting.mp4`
- 24-hungary/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/24-hungary/friend-loop.mp4`
- 25-ghana/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/25-ghana/greeting.mp4`
- 25-ghana/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/25-ghana/friend-loop.mp4`
- 26-cuba/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/26-cuba/greeting.mp4`
- 26-cuba/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/26-cuba/friend-loop.mp4`
- 27-mexico/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/27-mexico/greeting.mp4`
- 27-mexico/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/27-mexico/friend-loop.mp4`
- 28-berlin/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/28-berlin/greeting.mp4`
- 28-berlin/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/28-berlin/friend-loop.mp4`
- 29-wellington/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/29-wellington/greeting.mp4`
- 29-wellington/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/29-wellington/friend-loop.mp4`
- 30-whitby/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/30-whitby/greeting.mp4`
- 30-whitby/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/30-whitby/friend-loop.mp4`
- 31-vietnam/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/31-vietnam/greeting.mp4`
- 31-vietnam/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/31-vietnam/friend-loop.mp4`
- 32-queensland/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/32-queensland/greeting.mp4`
- 32-queensland/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/32-queensland/friend-loop.mp4`
- 33-yemen/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/33-yemen/greeting.mp4`
- 33-yemen/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/33-yemen/friend-loop.mp4`
- 34-zurich/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/34-zurich/greeting.mp4`
- 34-zurich/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/34-zurich/friend-loop.mp4`
- 35-cook-islands/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/35-cook-islands/greeting.mp4`
- 35-cook-islands/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/35-cook-islands/friend-loop.mp4`
- 36-waterloo/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/36-waterloo/greeting.mp4`
- 36-waterloo/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/36-waterloo/friend-loop.mp4`
- 37-mawlamyine/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/37-mawlamyine/greeting.mp4`
- 37-mawlamyine/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/37-mawlamyine/friend-loop.mp4`
- 38-south-africa/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/38-south-africa/greeting.mp4`
- 38-south-africa/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/38-south-africa/friend-loop.mp4`
- 39-bangkok/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/39-bangkok/greeting.mp4`
- 39-bangkok/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/39-bangkok/friend-loop.mp4`
- 40-phoenix/greeting film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/40-phoenix/greeting.mp4`
- 40-phoenix/friend-loop film: NOT FOUND `https://mrjkorea.github.io/operation-override-media/game-try/films/40-phoenix/friend-loop.mp4`
