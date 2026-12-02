# Operation Override lesson player (test game)

This is the lesson player for the test game at `oo-game-try/`. It is the approved Oslo player from `oo-lessons-try` (main `4022a80`) plus the teacher gate from PR 27 (`20a56736`). It does not change the live game.

Open it from the site root (`python3 -m http.server`), then go to `oo-game-try/lessons/index.html`. The game shell embeds one lesson at `lessons/play.html?id=L01&embed=1`.

Phonetic recordings used by the lessons are by margo_heston, Freesound, English Phonemes, 2013, CC BY-NC 4.0. They are fine on this test. They are not cleared for the finished game.

## Embed

`play.html?id=L01&embed=1` hides the lesson list and the Index link. A Leave button posts `{type:"oo-lesson-leave", id:"L01"}` to the parent. When the five stages (or a review, including its ending film) finish, the page posts `{type:"oo-lesson-done", id:"L01"}` once. `?lang=ko` loads `../content/locale/ko.ui.json` for the buttons and hints. Typed English stays English. `lang=ar` sets the page to right-to-left and keeps the typing line left-to-right. A missing locale file leaves the English UI in place.

## What this folder loads

Lesson JSON stays in `data/` exactly as the lessons-data files wrote it. `L20.json` is byte-identical to `oo-lessons-try/data/L20.json`. Those files still use `pictures/...`, `../operation-override/...`, and `../oslo-try/...`. The player rewrites each one to the single file that exists, so a picture or a Harper mp3 is requested once and does not 404.

`pictures/otter.webp` is the copy in this folder. `../oslo-try/pictures/ox.webp` is `../../oslo-try/pictures/ox.webp`. `../operation-override/...` is `../../operation-override/...`. Harper words that were recorded for the lessons load from `../../oo-lessons-try/harper/`. The Oslo words that were never copied there, including `hot.mp3`, load from `../../oslo-try/harper/`. Father lines for L01 through L40 load from `../../oo-lessons-try/voice/dad/`. The Oslo father line loads from `../../oslo-try/voice/dad/father-o.mp3`. Phonetics that live only in Oslo load from `../../oslo-try/sounds/`. The rest load from `../../oo-lessons-try/sounds/`. Boy, drone, and father sprites, and the key sounds, stay in `../../oslo-try/`. Country stages stay in `../../operation-override/assets/stages/`. This folder does not call Fish and does not make video.

Arabic captions wrap Latin runs in U+2066 through U+2069. Those marks are stripped before a caption is compared to the keys a child types, so `\u2066fff\u2069` matches `fff`. `ui.final.timer` and `ui.final.timeout` are never shown. This game has no timer.

## Teacher

Students play Meet the key, Practice, Pictures, Pictures, and Challenge in that order. A later stage stays closed until they reach it. After a stage is finished they can play an earlier stage of that same lesson again. The next lesson stays closed until a teacher checks the one before it.

Tap Teacher, type `MRJ43`, and tap Go. The password is case-sensitive. Spaces at the ends are ignored. A wrong password does not open the tools. The password is not saved. Teacher tools stay on only while this tab is open (`sessionStorage` key `oo-game-try-teacher-v1`). Finished lessons, checks, and how far the student got stay in `localStorage` key `oo-game-try-progress-v1`.

When `../teacher/teacher.js` is present and sets `window.OOTeacher`, this player uses `isOn`, `open`, `off`, `canOpen`, `markChecked`, `doAgain`, and `skip` from that module. The local gate is the fallback until that file lands. While the module is present, this page does not write `oo-game-try-progress-v1`. Stage reach for that case stays in `sessionStorage` key `oo-game-try-lesson-reach-v1`.

Skip this part moves to the next stage. Do this lesson again clears that lesson. I checked this opens the next one. Teacher off hides the tools.

Inside an embedded lesson the game shell chooses the lesson, so the lesson list stays hidden. Stage order inside that lesson still holds.

## Play rules that stay locked

There is no timer and no typing-speed score. France is f and space only. A wrong key in Meet the key sends the boy back to the start of that stage. In Practice and Challenge a wrong key is not accepted and does not push him back. Pictures use two places. Enter means the word does not have the sound. The stage name stays up for 1.6 seconds.

Very fast typing no longer skips the boy-happy line or the next prompt. A key sound that is cut off still finishes its turn in the queue, so the happy line and the next prompt run. At the end of a stage the page waits until the boy-happy line, the drone upset line, and the stage sting have finished before the next stage starts. An upset line is not cut off.

## Drone lines that need HAL 3

The 10 tease lines and 10 upset lines are the files in `oslo-try/voice/drone/`. Those mp3 files have no voice id in the audio (no ID3 comment, no Fish id). `oslo-try/README.txt` and `oslo-try/AUDIO-NEEDED.txt` do not name HAL voice 3 (`9cb0315c0f084aa1befa4f3afe46d23d`) for them. The only git commit that added them (`bf80e1e`) does not name a voice id. They are **needs_hal3**.

The player asks `../content/voice-map.json` for `lesson.tease.01` through `lesson.tease.10` and `lesson.upset.01` through `lesson.upset.10`. When that entry has a url and the voice is not Harper, that file plays. Otherwise the current `oslo-try` file plays. Harper is never used for a drone line.

needs_hal3:

- `../../oslo-try/voice/drone/tease-01.mp3`
- `../../oslo-try/voice/drone/tease-02.mp3`
- `../../oslo-try/voice/drone/tease-03.mp3`
- `../../oslo-try/voice/drone/tease-04.mp3`
- `../../oslo-try/voice/drone/tease-05.mp3`
- `../../oslo-try/voice/drone/tease-06.mp3`
- `../../oslo-try/voice/drone/tease-07.mp3`
- `../../oslo-try/voice/drone/tease-08.mp3`
- `../../oslo-try/voice/drone/tease-09.mp3`
- `../../oslo-try/voice/drone/tease-10.mp3`
- `../../oslo-try/voice/drone/upset-01.mp3`
- `../../oslo-try/voice/drone/upset-02.mp3`
- `../../oslo-try/voice/drone/upset-03.mp3`
- `../../oslo-try/voice/drone/upset-04.mp3`
- `../../oslo-try/voice/drone/upset-05.mp3`
- `../../oslo-try/voice/drone/upset-06.mp3`
- `../../oslo-try/voice/drone/upset-07.mp3`
- `../../oslo-try/voice/drone/upset-08.mp3`
- `../../oslo-try/voice/drone/upset-09.mp3`
- `../../oslo-try/voice/drone/upset-10.mp3`

## Review film

The review still opens with zap, transfer, and inside, then the five stages, then explode, pop, and rebuild. Staged motion and the original page sounds play now. These film files are not made, so the page does not request them. The slot name stays on the video. Staged motion plays for that beat.

- `review/zap-transfer.mp4` — zap and transfer
- `review/explode-pop.mp4` — explode and pop
- `review/rebuild.mp4` — rebuild

`review/inside-drone.webp` is the painted inside of the drone.

## Tests

From the repository root:

```
node oo-game-try/lessons/test/logic.test.mjs
node oo-game-try/lessons/test/teacher.test.mjs
node oo-game-try/lessons/test/embed.test.mjs
node oo-game-try/lessons/play-all.mjs
```

`play-all.mjs` plays all 50 lessons as a student, in stage order, and does not use the teacher password.
