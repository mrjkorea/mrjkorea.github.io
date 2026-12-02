# oo-game-try QA report

- Ran: 2026-12-02T06:04:13.993Z
- QA branch: `cursor/oo-game-try-qa` @ `5674589`
- Scratch base: `origin/main` @ `b269cda50c175240480ed6c3a70dae4205efb9d3`
- Scratch HEAD: `b269cda50c175240480ed6c3a70dae4205efb9d3`
- Live `operation-override/` index md5: `65a33891fcfc60b8e81198f0a208a23e` (required `65a33891fcfc60b8e81198f0a208a23e`)
- Deployed game: https://mrjkorea.github.io/oo-game-try/ HTTP 200
- Harness self-test: PASS

## Scratch merges

- `origin/main` `b269cda50c17` checked as-is

## Checks

| Check | Result | Detail |
| --- | --- | --- |
| harness-self-test | PASS | 18 fixture checks passed in headless Chromium |
| live-index-md5 | PASS | 65a33891fcfc60b8e81198f0a208a23e |
| contract-files | PASS | shell, content, lessons player, teacher, map, and notes are present |
| art-fixes | PASS | art-fixes/fixes.json is present |
| clips-null-slots | PASS | 202-slot map. 0 empty film slots. Accepted history: 27-mexico/history-film, 28-berlin/history-film, 34-zurich/history-film, 35-cook-islands/history-film, 38-south-africa/history-film. |
| greeting-cues-script | PASS | all 40 places play greet.01 then the snatch at 3000ms and the next line at 5000ms on the greeting film. No line uses an arrival scene file. |
| arrival-silent-source | PASS | The arrival beat plays its film with no lines. Greeting lines wait for the film clock. |
| locale-files | PASS | 15 languages have line, ui, and fallback files |
| timer-keys-exist-but-hidden | PASS | ui.final.timer and ui.final.timeout are in the locale files. They must not be rendered. |
| test-notice-string | PASS | en.ui.json ui.notice.test = TEST. This is a try of the new game. |
| timer-not-referenced | PASS | The final screen uses ui.final.shown and data-timer="0". lessons/player.js showUi returns nothing for ui.final.timer and ui.final.timeout. |
| no-home-row-gate | PASS | The old home-row lines stay in the embedded script and locale table. No call plays section start. France is the first place. |
| arabic-isolate-strip | PASS | strip found in oo-game-try/lessons/engine.js, oo-game-try/lessons/play.html, oo-game-try/lessons/player.js |
| en-csv | PASS | present. Dependents outside the voice notes and voice test: oo-game-try/BUILD-NOTES.md:64, oo-game-try/README.md:23, oo-game-try/index.html:1240 |
| shift-question-from-l37 | PASS | Shift and ? are only in L37–L40 and R10 |
| period-from-l13 | PASS | period is only from L13 and from R04 |
| l01-meet-keys-static | PASS | Meet the key types only f and space (28 keys) |
| r01-after-l04-data | PASS | lesson order is L01 L02 L03 L04 R01 … |
| no-walk-in-travel-text | PASS | travel lines in en.json / en.csv do not say walk. Street greetings that say walk are not travel. |
| no-door-key-words | PASS | no door, house, skeleton, or car key wording |
| l20-byte-identical | PASS | md5 795f7756ebd00672623cd597b84ac5eb; byte match with oo-lessons-try/data/L20.json: true. This run did not edit it. |
| shell-calls-flyto-source | PASS | game/shell/src/main.ts playPlace calls flyTo on the fly beat (home to L01, then each next lesson). |
| progress-format | PASS | shell, map, and teacher share oo-game-try-progress-v1 (doneIds, finished, checked). flyTo gets visited: doneIds. With the lock off, finishing a place opens the next one. |
| lesson-assets-from-lessons-folder | PASS | every picture and Harper mp3 returned 200 from the URL lessons/player.js puts on the element |
| language-picker | PASS | 15 languages: en, ko, zh-Hans, ja, es, hi, de, vi, pt-BR, id, fr, ar, tr, it, pl |
| languages-switch | PASS | each of the 15 languages sets html lang and the Start label from that locale file |
| arabic-rtl | PASS | Arabic sets dir=rtl and lang=ar |
| title-test-notice | PASS | title "Operation Override — test" and banner "TEST — not the finished game. Films and voices are not final. Phonetic sounds ar" |
| arrival-silent | PASS | arrival film is playing (t=0.47s) with an empty caption and no spoken line |
| greeting-cues-at-ms | PASS | hello before 2.6s, snatch at 3.02s (cue 3s), next line at 5.04s (cue 5s) |
| opening-film-or-still | PASS | opening media is video |
| map-balloon-not-walk | PASS | balloon is on the flight, and the caption does not say walk |
| shell-calls-flyto | PASS | map/map.js flyTo ran (home → L01) |
| l01-beats | PASS | L01 arrival, greeting, friend, history |
| l01-stage1-keys | PASS | stage 1 is Meet the key; letter a is rejected; f is accepted and the next key is space; Shift and ? are not on L01 stage 1 |
| shift-absent-before-l37 | PASS | L01 does not show Shift or ? |
| flow-opening-to-l02 | PASS | opening → map → arrival → arrival → greeting → friend → history → lesson → key-won → l02 |
| key-won-then-l02 | PASS | key-won then L02 |
| no-walk-travel-dom | PASS | map caption has no walk |
| played-through-l05-r01 | PASS | opening → France → L01 → L02 → L02 → L03 → L03 → L04 → L04 → R01 → L05 |
| map-stamps | PASS | flight to L05 stamps L01, L02, L03, L04 |
| r01-after-l04 | PASS | after L04 the list has R01 |
| teacher-l37-shift | PASS | wrong password stayed shut; L37 Practice shows Shift, and the line includes ?. |
| teacher-goto-starts-story | PASS | Teacher password MRJ43, then Go to L37, starts L37. |
| no-door-key-dom | PASS | no door-key wording on the ending screen |
| no-timer-dom | PASS | no countdown elements |
| ending-no-countdown | PASS | typed SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW; data-timer is 0; no countdown |
| map-media-loaded | PASS | balloon-map.webp HTTP 200, world-map-loop.mp4 HTTP 206 |
| no-unexpected-404 | PASS | 404s are only null film slots (0) or local mirrors of operation-override-media (3). Live film and voice URLs are checked on their own. |
| no-console-errors | PASS | no console errors |
| review-films | PASS | zap-transfer.mp4, explode-pop.mp4, and rebuild.mp4 return 200 |
| clips-and-voices-200 | PASS | 202 film URLs and 1243 voice URLs returned 200 |
| map-media-urls | PASS | balloon-map.webp and world-map-loop.mp4 return 200 |
| deployed-site | PASS | https://mrjkorea.github.io/oo-game-try/ returned 200 |
| owned-test-locale | PASS | oo-game-try/content/locale/test/locale.test.mjs passed |
| owned-test-lesson-data | PASS | oo-game-try/lessons/data-tests/rules.test.mjs passed |
| owned-test-clips-check | PASS | oo-game-try/content/media/build-clips.mjs passed |
| owned-test-voice-map | PASS | oo-game-try/content/script/voice-map.test.mjs passed |
| owned-test-phonics | PASS | oo-game-try/lessons/sounds/check.mjs passed |
| owned-test-lesson-embed | PASS | oo-game-try/lessons/test/embed.test.mjs passed |
| owned-test-lesson-logic | PASS | oo-game-try/lessons/test/logic.test.mjs passed |
| owned-test-lesson-teacher | PASS | oo-game-try/lessons/test/teacher.test.mjs passed |
| owned-test-map-fly | PASS | oo-game-try/map/test/fly.test.mjs passed |
| owned-test-teacher | PASS | oo-game-try/teacher/test/teacher.test.mjs passed |
| owned-test-worksheet | PASS | oo-game-try/worksheet/test/worksheet.test.mjs passed |

## Lesson asset 404s from oo-game-try/lessons/

938 unique picture and Harper URLs. Resolved by oo-game-try/lessons/player.js assetUrl, from the lessons page. 938 returned 200. 0 returned 404. 0 of those 404s exist somewhere else in the repo. 0 exist nowhere that this check looked. L20 was not edited.

## Pending

Nothing was waiting on another agent.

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
- lesson-embed: PASS (0)
- lesson-logic: PASS (0)
- lesson-teacher: PASS (0)
- map-fly: PASS (0)
- teacher: PASS (0)
- worksheet: PASS (0)

