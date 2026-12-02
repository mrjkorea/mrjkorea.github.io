# Building the test-game shell

The playable page is `oo-game-try/index.html`. It is one built file. The source that produces it is `oo-game-try/game/shell/`. That source started from the read-only engine branch `cursor/balloon-fly-magnet-story-649b` at `377e03d` (balloon flight, steal styles, magnet win, script). The shell keeps that music, the flight math, the script reader, and the steal-style list. It does not use the old typing lesson, the home-row "getting started" lesson, or the 60-second final line.

Do not run `deploy-pages.sh`. Do not build into `operation-override/`.

## Rebuild

From `oo-game-try/game/shell` (Node 22):

```
npm install
npm test
npm run build
cp dist/index.html ../../index.html
```

`npm test` runs the unit tests (story order, no countdown, lesson urls, clips, teacher password).

The browser check needs Google Chrome and the Pages repo as the server root:

```
npm run smoke
```

It serves the repo, opens `/oo-game-try/?lang=en`, checks the test notice, skips the opening, and waits until the L01 lesson frame appears. It allows 404s only for `lessons/play.html`, `teacher/teacher.js`, `map/map.js`, film files, and favicon. Set `OO_PAGES_REPO` if the script is not inside this repo.

```
npm run flow
```

`flow` plays opening, L01, L02, and L03 in headless Chrome with the real `teacher/teacher.js`. The teacher stays signed out and the lock stays off. The flight to L03 must show stamps on L01 and L02. A second page enters the teacher password and uses Go to, which has to leave the title.

Progress for the shell, the teacher, and the map is one record at `oo-game-try-progress-v1`. It keeps `doneIds` plus `finished`, `checked`, `partReached`, and `cursor`. An old `oo-game-try-story-v1` record is copied in once on load and then removed. The lock defaults to off, so finishing a place opens the next one. The teacher can turn the lock on from teacher mode. Then the next place waits for Check.

`node scripts/build-game-try.mjs` also builds. Set `OO_GAME_TRY_INDEX` to the full path of `oo-game-try/index.html` and it will copy the built file there.

## Drop in a new film

Edit `oo-game-try/content/clips.json` only. Do not rebuild the shell for a new film.

- To play a film, set `films["<folder>/<kind>"]` to `{ "url": "<path>", "accepted": false }`.
- To show only stills, set that slot to `null`.
- Put the matching still on `stills["<folder>/<kind>"]`. A string is one picture. An array is one picture per line (history and the ending use arrays).

Kinds: `opening`, `ending`, `arrival`, `key-won`, `greeting`, `friend-loop`, `history-film`.

A path starting with `../operation-override-media/` is loaded from `https://mrjkorea.github.io/operation-override-media/`. A path starting with `../operation-override/assets/` is loaded from this site. The shell plays a film whenever the slot has a url. It does not decide whether the film is accepted.

## What is still a stand-in

Checked by the smoke test on this branch:

- `oo-game-try/lessons/play.html` — missing. Lessons use `../oo-lessons-try/play.html?id=…&embed=1&lang=…`. That published player ignores `embed` and `lang`. Its Index and All lessons links leave the player; the shell treats that as leave. It does not post `oo-lesson-done`. The shell treats the stage phase `all-clear` as done.
- `oo-game-try/teacher/teacher.js` — missing. The stand-in opens the next part when the previous one is finished. Password MRJ43.
- `oo-game-try/map/map.js` — missing. The shell flies the balloon on `../operation-override/assets/map/world-map.webp`.

`content/clips.json` has no film for greeting and friend-loop at Rio, Denmark, Freeport, Lake Titicaca, Iceland, Chile, and Oslo. Those moments use stills. Other greeting and friend-loop urls still point at the older media until the new films are listed. Five history films are marked accepted in that file (Mexico, Berlin, Zurich, Cook Islands, South Africa). The ending film is the older 27 November file, listed and not marked accepted.

The ending plays `operation-override-media` commit `62130f8`, folder `game-try/ending-v2/`. The shell uses that film and `voice/ending.film.01`–`13.mp3` directly. `content/clips.json` can still list the older ending film; this page does not play it. All 13 lines use the v2 words. Lines 01–07 play before the typing pause at 41458 ms. The boy types the master key there. Wrong letters do not advance and there is no countdown. After the line, the film resumes at shot s6 and the station falls. `ending/index.html` sends `/oo-game-try/ending` to `index.html?part=ending` so that address is not a 404. A missing film shows the ending stills and the same lines.

Voice that is not in `voice-map.json` and not under `operation-override/assets/audio/` is silent. The browser's speech synthesizer is not used.

The bundled `game/shell/content/script/en.csv` is only the fallback inside the built page. While the site is being served, the page uses `content/script/en.csv` from this folder instead.

## Voice-first timing (3 Dec 2026)

A place plays in this order: balloon flight, arrival (the boy asks "Dad, where are we?" at about 1.5 s and Dad names the country at about 4 s), history, greeting (the friend walks up with the key and the drone snatches it), the friend talking on the friend loop, the lesson, the key won, and the friend's goodbye on the friend loop. The "Come, hear about ..." lead-ins are dropped (flag `DROPPED` in `en.csv`), because the history now comes first.

Every line starts at its `at_ms` on the film clock. A voice is never cut off. If the film reaches the next timed line (minus 0.3 s) while a voice is still talking, the film holds on that frame until the voice ends, then waits 0.35 s and goes on. A line with no `at_ms` keeps a held picture held. A voice that runs past the end of the film keeps the last frame up. Friend-loop films repeat while their lines play. All of this is in `game/shell/src/timeline.ts` (one planner for the check and the index, and the runtime the game uses).

Reviews: each cinematic beat in `lessons/player.js` has its own voice (`review.zap.01` ... `review.rebuild.01` in `voice-map.json`). A beat ends when its voice has ended and its part of the clip has played; the clip holds if the voice is longer.

Check before publishing anything:

```
npm run sound-check      # writes content/sound-check.md, sound-check.json and timeline.json
npm run timeline-play    # headless Chrome: opening, L01, R01 - no cut voice, no voice past its picture
```

`oo-films/index.html` plays `content/timeline.json`, so it uses the game's own timing and shows the ending split at 41.458 s.

A wrong key never restarts a word. The wrong-key lines were rewritten (`*.wrong.01/02`). Sound is always on: the lesson music mute and the shell's saved mute are gone.
