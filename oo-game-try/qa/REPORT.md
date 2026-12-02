# oo-game-try QA report

- Ran: 2026-12-02T03:05:40.601Z
- QA branch: `cursor/oo-game-try-qa` @ `5fd007b`
- Scratch base: `origin/main` @ `531dccd665f3df0fd1bc33c2bce20d08bbf997aa`
- Scratch HEAD: `47a7f3fca906c93d81f219cc7afcbf75fcb37c38`
- Live `operation-override/` index md5: `65a33891fcfc60b8e81198f0a208a23e` (required `65a33891fcfc60b8e81198f0a208a23e`)
- Harness self-test: PASS

## Scratch merges

- `cursor/oo-game-try-art-9f78` CONFLICT — not merged. warning: Cannot merge binary files: oo-game-try/art-fixes/26-cuba-history-3.webp (HEAD vs. origin/cursor/oo-game-try-art-9f78)
- `cursor/oo-game-try-art-nose-9f78` `a042147` merged locally
- `cursor/oo-game-try-lessons-data-c346` `2e7a438` merged locally
- `cursor/oo-game-try-lessons-player-22b5` `8af4fc8` merged locally
- `cursor/oo-game-try-map-f299` `bbb8156` merged locally
- `cursor/oo-game-try-media-map-821a` `0157162` merged locally
- `cursor/oo-game-try-phonics-e556` `190b720` merged locally
- `cursor/oo-game-try-script-voice-273e` CONFLICT — not merged. Auto-merging oo-game-try/content/script/voice-map.test.mjs
- `cursor/oo-game-try-story-607c` `70e2128` merged locally
- `cursor/oo-game-try-teacher-3c9e` `3f948fa` merged locally
- `cursor/oo-game-try-translations-885b` `9f74a9f` merged locally
- `cursor/oo-game-try-worksheet-cc15` `47a7f3f` merged locally

## Checks

| Check | Result | Detail |
| --- | --- | --- |
| harness-self-test | PASS | 18 fixture checks passed in headless Chromium |
| live-index-md5 | PASS | 65a33891fcfc60b8e81198f0a208a23e |
| contract-files | PASS | shell, content, lessons player, map, and notes are present |
| review-films | PENDING | zap-transfer.mp4, explode-pop.mp4, rebuild.mp4 |
| art-fixes | PASS | art-fixes/fixes.json is present |
| clips-null-slots | PASS | 202-slot map. Null greeting/friend-loop only for places 13, 14, 15, 16, 17, 19, 20. Accepted history: 27-mexico/history-film, 28-berlin/history-film, 34-zurich/history-film, 35-cook-islands/history-film, 38-south-africa/history-film. |
| locale-files | PASS | 15 languages have line, ui, and fallback files |
| timer-keys-exist-but-hidden | PASS | ui.final.timer and ui.final.timeout are in the locale files. They must not be rendered. |
| test-notice-string | PASS | en.ui.json ui.notice.test = TEST. This is a try of the new game. |
| timer-not-referenced | PASS | The final screen uses ui.final.shown and data-timer="0". lessons/player.js showUi returns nothing for ui.final.timer and ui.final.timeout. |
| no-home-row-gate | PASS | The old home-row lines stay in the embedded script and locale table. No call plays section start. France is the first place. |
| arabic-isolate-strip | PASS | strip found in oo-game-try/lessons/engine.js, oo-game-try/lessons/play.html, oo-game-try/lessons/player.js |
| en-csv | PASS | present. Dependents outside the voice notes and voice test: oo-game-try/BUILD-NOTES.md:56, oo-game-try/README.md:23, oo-game-try/index.html:1240 |
| shift-question-from-l37 | PASS | Shift and ? are only in L37–L40 and R10 |
| period-from-l13 | PASS | period is only from L13 and from R04 |
| l01-meet-keys-static | PASS | Meet the key types only f and space (28 keys) |
| r01-after-l04-data | PASS | lesson order is L01 L02 L03 L04 R01 … |
| no-walk-in-travel-text | PASS | travel lines in en.json / en.csv do not say walk. Street greetings that say walk are not travel. |
| no-door-key-words | PASS | no door, house, skeleton, or car key wording |
| l20-byte-identical | PASS | md5 795f7756ebd00672623cd597b84ac5eb; byte match with oo-lessons-try/data/L20.json: true. This run did not edit it. |
| shell-calls-flyto-source | PASS | game/shell/src/main.ts playPlace calls flyTo on the fly beat (home to L01, then each next lesson). |
| progress-format | FAIL | Story progress is oo-game-try-story-v1 with doneIds (game/shell/src/progress.ts). teacher/teacher.js save() writes {finished, checked, partReached, cursor} to oo-game-try-progress-v1, and canOpen is false until the previous id is checked. map/map.js readStoredVisited reads that key as an array or doneIds, visited, or stamps. game/shell/src/map-fly.ts calls flyTo(host, fromId, toId, { balloonUrl }) and does not pass doneIds. game/shell/src/main.ts calls markChecked only when OOTeacher.source is shell-stub, so a finished lesson does not open the next one while teacher.js is loaded. |
| lesson-assets-from-lessons-folder | PASS | every picture and Harper mp3 returned 200 from the URL lessons/player.js puts on the element |
| language-picker | PASS | 15 languages: en, ko, zh-Hans, ja, es, hi, de, vi, pt-BR, id, fr, ar, tr, it, pl |
| arabic-rtl | PASS | Arabic sets dir=rtl |
| title-test-notice | PASS | title "Operation Override — test" and banner "TEST — not the finished game. Films and voices are not final. Phonetic sounds ar" |
| opening-film-or-still | PASS | opening media is video |
| map-balloon-not-walk | PASS | balloon is on the flight, and the caption does not say walk |
| shell-calls-flyto | PASS | map/map.js flyTo ran (home → L01) |
| l01-beats | PASS | L01 arrival, greeting, friend, history |
| l01-stage1-keys | PASS | stage 1 is Meet the key; letter a is rejected; f is accepted and the next key is space; Shift and ? are not on L01 stage 1 |
| shift-absent-before-l37 | PASS | L01 does not show Shift or ? |
| flow-opening-to-l02 | FAIL | opening → map → arrival → greeting → friend → history → lesson → key-won → wait. After the key is won the shell shows the teacher wait (data-moment=wait) instead of the flight to L02. game/shell/src/main.ts markChecked runs only when OOTeacher.source is shell-stub. teacher.js canOpen stays false until the previous id is in checked. |
| key-won-then-l02 | FAIL | key-won, then the teacher wait. L02 did not start. |
| no-walk-travel-dom | PASS | map caption has no walk |
| r01-after-l04 | PASS | after L04 the list has R01 |
| teacher-l37-shift | PASS | wrong password stayed shut; L37 Practice shows Shift, and the line includes ?. |
| teacher-goto-starts-story | FAIL | teacher.js Go to updates its own cursor and emits goto. game/shell/src/main.ts openTeacher calls api.open() and returns. Nothing in the shell listens for that event, so the story stays on the title. L37 above was opened with Start after the password, using saved doneIds. |
| no-door-key-dom | PASS | no door-key wording on the ending screen |
| no-timer-dom | PASS | no countdown elements |
| ending-no-countdown | PASS | final line is on screen, data-timer is 0, and no countdown ran |
| no-unexpected-404 | PASS | 404s are only null film slots (0), pending files (0), or local mirrors of operation-override-media (4). balloon-map.webp and world-map-loop.mp4 return 200 on https://mrjkorea.github.io. |
| no-console-errors | PASS | no console errors |
| owned-test-locale | PASS | oo-game-try/content/locale/test/locale.test.mjs passed |
| owned-test-lesson-data | PASS | oo-game-try/lessons/data-tests/rules.test.mjs passed |
| owned-test-clips-check | PASS | oo-game-try/content/media/build-clips.mjs passed |
| owned-test-voice-map | PASS | oo-game-try/content/script/voice-map.test.mjs passed |
| owned-test-phonics | PASS | oo-game-try/lessons/sounds/check.mjs passed |

## Lesson asset 404s from oo-game-try/lessons/

938 unique picture and Harper URLs. Resolved by oo-game-try/lessons/player.js assetUrl, from the lessons page. 938 returned 200. 0 returned 404. 0 of those 404s exist somewhere else in the repo. 0 exist nowhere that this check looked. L20 was not edited.

## Pending

- Review films still coming: oo-game-try/lessons/review/zap-transfer.mp4, oo-game-try/lessons/review/explode-pop.mp4, oo-game-try/lessons/review/rebuild.mp4.
- New greeting and friend films, and HAL 3, Harper, and balloon voice files, are still being pushed to operation-override-media/game-try/. A 404 for those is pending.

## Placeholders

No placeholder pictures were marked in this run's asset table. L20 dog pair is the approved Oslo exception and was not edited. The QA fixture under qa/fixtures/ is the harness self-test, not game content.

## Missing files and URLs


## Impossible or not checked live

- Private engine repo mrjkorea/operation-override was not readable from this agent (GitHub returned no repository). PR2 en.csv was not compared byte for byte here. The voice branch README is the source for that blob id when the branch is merged into the scratch tree.
- This run does not rewrite clips.json. build-clips.mjs was only used with --check.

## Other agents' tests

- locale: PASS (0)
- lesson-data: PASS (0)
- clips-check: PASS (0)
- voice-map: PASS (0)
- phonics: PASS (0)

