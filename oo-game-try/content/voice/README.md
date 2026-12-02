# Script and voice map

Owner: script-voice. English script plus the line-id to recording map for the oo-game-try shell.

Checked 2 Dec 2026 against engine PR2 `377e03d` and the published game-try media manifest.

## Counts

| Item | Count |
|---|---:|
| Script rows in `content/script/en.csv` | 1223 |
| Voice-map entries | 1243 |
| Lesson tease and upset entries (not script rows) | 20 |
| Playable now, source `rerecord-57` | 52 |
| Playable now, source `fish-21` | 6 |
| Playable now, source `harper` | 337 |
| Playable now, source `hal3` | 115 |
| Playable now, source `balloon` | 6 |
| Playable now, source `old` | 727 |
| AI / drone lines (`speaker` ai) | 149 |
| AI lines still on an old HAL 2 file (`needs_hal3`) | 2 |
| OpenBot paths still named (`pending_push`) | 2 |
| Balloon travel lines playing `game-try/voice/balloon/` | 6 |

21 fish-21 files are published. 14 of them also have a rerecord-57 file, so the map plays the re-record. One of the other 7, `18-shanghai.won.04`, now plays its balloon file. The other 6 play fish-21.

## Published 2 Dec 2026

Media commit `3550a3d` (Harper), `ca2fd1a` (HAL 3 story and balloon), and `c8459f1` (lesson HAL 3). URLs are `../operation-override-media/` plus the path below.

| Set | Count | Plays |
|---|---:|---|
| Former HARPER-NEEDED sound and dictation lines | 137 | `game-try/voice/harper/<folder>/<line_id>.mp3` |
| Picture words that had no Harper folder file | 16 | `game-try/voice/harper/words/<word>.mp3` |
| HAL 3 story lines | 95 | `game-try/voice/hal3/<folder>/<line_id>.mp3` |
| Balloon lines | 6 | `game-try/voice/balloon/<folder>/<line_id>.mp3` |
| Lesson tease and upset | 20 | `game-try/voice/hal3/lesson/tease-01.mp3` through `tease-10.mp3`, and `upset-01.mp3` through `upset-10.mp3` |

Harper is only the keyboard voice. No AI line points at a Harper file. The balloon line `03-taiwan.arrive.01` stays voice `hal3` and plays the balloon file.

`ending.film.06` and `ending.film.08` have HAL 3 files at `game-try/voice/hal3/ending/`, and they stay on the old recording. The story branch `cursor/oo-game-try-story-607c` is editing `ending.film.*`. Those two entries were not changed.

## What to play

`voice-map.json` is one object keyed by `line_id`. URLs are relative to `oo-game-try/index.html`.

| Field | Meaning |
|---|---|
| `url` | File that existed on 2 Dec 2026. Play this. |
| `voice` | `hal3` for speaker `ai` and for the lesson tease and upset lines. `harper` for what the child types. `dad`, `boy`, or `friend` for the other story lines. |
| `source` | `rerecord-57`, `fish-21`, `harper`, `hal3`, `balloon`, or `old`. |
| `status` | `ready` (published new file), `pending-push` (play the old file until OpenBot is pushed), or `old`. |
| `old` | Present and true when `url` is the live-game recording. |
| `needs_hal3` | Present and true when an AI line is still on the old HAL 2 file. |
| `duration_ms` | ffprobe length of `url`, rounded to the nearest millisecond. |
| `replaces` | Old path the new file stands in for. |
| `pending_push` | Expected path under `game-try/voice/openbot-98/`. Not on the site yet. |
| `hal3_slot` | Path under `game-try/voice/hal3/`. `hal3_slot_status` is `ready` when that file is playing. |
| `balloon_slot` | Path under `game-try/voice/balloon/`. `balloon_slot_status` is `ready` for the six balloon lines. |
| `words_match` | True when the inventory below says the chosen file's words are the script text. The mp3s were not re-transcribed in this pass. |

Choice order, first published file whose words match `en.csv`:

1. `../operation-override-media/game-try/voice/rerecord-57/<folder>/<line_id>.mp3`
2. `../operation-override-media/game-try/voice/fish-21/audio/<folder>/<line_id>.mp3`
3. `game-try/voice/hal3/` and `game-try/voice/balloon/` if a file is there. Both folders 404'd, so the slot is recorded and `url` falls through.
4. `../operation-override/assets/audio/<folder>/<line_id>.mp3` with `old: true`.

The 98 OpenBot matches are not in that play order until they are pushed. `pending_push` names the path. `url` stays playable.

## Wording changes (old to new)

`content/script/en.csv` is a byte copy of `mrjkorea/operation-override` `content/script/en.csv` at `377e03d` (git blob `b8ceba1c0af27b576305799ef5f803020497b060`, 407,276 bytes, 1,223 data rows). This agent did not edit a cell.

PR2 had already replaced the spoken lines that broke the locked rules. The current text is the new column. No further spoken edit was required.

| Line id | Old text | New text (this CSV) |
|---|---|---|
| `opening.film.17` | Stay close to me. We have a long walk ahead. | Stay close to me. We have a long flight in the balloon ahead. |
| `start.home.25` | Then let's go. Our first stop is France. | Then let's go. The balloon's first stop is France. |
| `01-france.arrive.03` | It can fly, and we walk. But we never give up. | It can fly, and we follow in the balloon. But we never give up. |
| `02-amsterdam.key.01` | Those claws took my A key! Our sound is a, like in cat. | That rope took my A key! Our sound is a, like in cat. |
| `03-taiwan.arrive.01` | Got it! I fly. You walk. I win! | Got it! I fly. Your balloon is slow. I win! |
| `03-taiwan.won.01` | Sparks! You pried my claws open! This is not fair! | Sparks! Your magnet pulled my keycap away! This is not fair! |
| `05-japan.won.01` | Impossible! My claws are empty! Empty! | Impossible! My hold is empty! Empty! |
| `14-denmark.key.01` | The claws took my E key! Our sound is e, like in Denmark. | That sticky pad took my E key! Our sound is e, like in Denmark. |
| `18-shanghai.arrive.01` | So many lights! Shan's key shines in my claws now. | So many lights! Shan's key shines on my rope now. |
| `18-shanghai.won.04` | Super! Safe travels on your long walk. | Super! Safe travels in your balloon. |
| `20-oslo.arrive.01` | I'm fast. You're slow. Otto's key is mine! | I'm fast. Your balloon is slow. Otto's key is mine! |
| `20-oslo.arrive.02` | Hey! My dad walks just fine. | Hey! Dad's balloon flies just fine. |
| `20-oslo.arrive.03` | Thank you, son. Old legs, but a good heart. | Thank you, son. An old balloon, but a good heart. |
| `23-prague.won.01` | My castle key! You knocked it out of my claws! | My castle key! Your magnet pulled it away! |
| `24-hungary.key.01` | Those claws have my U key! Our sound is u, like in cup. | That bubble has my U key! Our sound is u, like in cup. |
| `33-yemen.won.01` | My tower key! Knocked right out of my claws! | My tower key! Your magnet pulled it away! |
| `35-cook-islands.arrive.01` | Palm trees, blue water, and Brook's key in my claws. | Palm trees, blue water, and Brook's key on my hook. |
| `35-cook-islands.won.04` | Wonderful! Safe sailing. I mean, safe walking! | Wonderful! Safe sailing. I mean, safe flying! |
| `37-mawlamyine.arrive.01` | Shiny pagodas, and Zaw's shiny key in my claws. | Shiny pagodas, and Zaw's shiny key in my net. |
| `39-bangkok.arrive.01` | Busy city! Nobody saw me grab Pong's key. | Busy city! Nobody saw my scoop take Pong's key. |
| `39-bangkok.key.01` | The claws have right Shift! Our sound is ng, like in sing. | The scoop has right Shift! Our sound is ng, like in sing. |

Left as spoken, on purpose:

- In-town walks, not travel between countries: `23-prague.greet.02`, `26-cuba.greet.01`, `26-cuba.greet.02`, `33-yemen.greet.01`, `33-yemen.greet.02`, `36-waterloo.wrong.02`.
- `words.claw` is the typing word claw. It is not the drone's steal tool.
- Door key / house key / skeleton key in spoken text: NOT FOUND. No change.
- Scene notes already say the balloon lands, the drone steals with that place's tool, and Dad's magnet pulls the keycap out of the hold. The drone does not hand it over and does not drop it. Those notes were copied unchanged. The full note-by-note old-to-new list is in the engine repo `STORY-TRY.md` at `377e03d`.

Still in the CSV, for the shell to skip:

- Home-row getting-started lines `start.home.01` through `start.home.24` and `start.home.26` (PHONE-ONLY). Locked rule: no typing lesson before France. `start.home.25` stays. It is the balloon's first flight to France, and it has a fish-21 recording.
- Countdown lines, words unchanged because the recordings say these words and this file is the PR2 word source: `ending.film.04` "You have sixty seconds.", `ending.film.06` "Sixty seconds, little typist.", `ending.film.07` "Here are sixty new seconds." `ending.film.05`'s scene note still mentions a 60-second countdown. The shell must not run a timer. Speed never matters.

## 149 AI / drone lines

Speaker `ai` is the drone. Voice role is `hal3` (Fish id `9cb0315c0f084aa1befa4f3afe46d23d`). There is no separate `speaker` value `drone`.

52 lines already have a published rerecord-57 file. Those were re-recorded from `OO-INVENTORY-openbot-tts-mismatches.csv` using the script text and HAL 3. Do not record them again.

97 lines are still the old HAL 2 file (`needs_hal3: true`). The matching HAL 3 take is on Google Drive at `Operation Override/openbot-out/tts/audio/<folder>/<line_id>.mp3`. Push it to the `pending_push` path. The `hal3_slot` path is empty if a newer take is dropped there instead.

| Line id | Status | Source | needs_hal3 | duration_ms | Fill path |
|---|---|---|---|---:|---|
| `opening.film.04` | ready | rerecord-57 | false | 3788 | `` |
| `opening.film.05` | pending-push | old | true | 5825 | `game-try/voice/openbot-98/opening/opening.film.05.mp3` |
| `opening.film.09` | pending-push | old | true | 4885 | `game-try/voice/openbot-98/opening/opening.film.09.mp3` |
| `opening.film.10` | pending-push | old | true | 3918 | `game-try/voice/openbot-98/opening/opening.film.10.mp3` |
| `opening.film.18` | ready | rerecord-57 | false | 3448 | `` |
| `01-france.arrive.01` | ready | rerecord-57 | false | 3135 | `` |
| `01-france.wrong.01` | pending-push | old | true | 4284 | `game-try/voice/openbot-98/01-france/01-france.wrong.01.mp3` |
| `01-france.won.01` | pending-push | old | true | 3605 | `game-try/voice/openbot-98/01-france/01-france.won.01.mp3` |
| `02-amsterdam.arrive.01` | ready | rerecord-57 | false | 2534 | `` |
| `02-amsterdam.wrong.01` | pending-push | old | true | 5224 | `game-try/voice/openbot-98/02-amsterdam/02-amsterdam.wrong.01.mp3` |
| `02-amsterdam.won.01` | pending-push | old | true | 3265 | `game-try/voice/openbot-98/02-amsterdam/02-amsterdam.won.01.mp3` |
| `03-taiwan.arrive.01` | ready | rerecord-57 | false | 4624 | `` |
| `03-taiwan.wrong.01` | pending-push | old | true | 4989 | `game-try/voice/openbot-98/03-taiwan/03-taiwan.wrong.01.mp3` |
| `03-taiwan.won.01` | ready | rerecord-57 | false | 4702 | `` |
| `04-canada.arrive.01` | ready | rerecord-57 | false | 3918 | `` |
| `04-canada.wrong.01` | pending-push | old | true | 4989 | `game-try/voice/openbot-98/04-canada/04-canada.wrong.01.mp3` |
| `04-canada.won.01` | pending-push | old | true | 5042 | `game-try/voice/openbot-98/04-canada/04-canada.won.01.mp3` |
| `review-01.taunt.01` | ready | rerecord-57 | false | 4624 | `` |
| `review-01.pass.02` | pending-push | old | true | 4754 | `game-try/voice/openbot-98/review-01/review-01.pass.02.mp3` |
| `05-japan.arrive.01` | ready | rerecord-57 | false | 4388 | `` |
| `05-japan.wrong.01` | pending-push | old | true | 5068 | `game-try/voice/openbot-98/05-japan/05-japan.wrong.01.mp3` |
| `05-japan.won.01` | ready | rerecord-57 | false | 3788 | `` |
| `06-haiti.arrive.01` | ready | rerecord-57 | false | 2377 | `` |
| `06-haiti.wrong.01` | pending-push | old | true | 4101 | `game-try/voice/openbot-98/06-haiti/06-haiti.wrong.01.mp3` |
| `06-haiti.won.01` | pending-push | old | true | 3500 | `game-try/voice/openbot-98/06-haiti/06-haiti.won.01.mp3` |
| `07-india.arrive.01` | ready | rerecord-57 | false | 3788 | `` |
| `07-india.wrong.01` | pending-push | old | true | 5407 | `game-try/voice/openbot-98/07-india/07-india.wrong.01.mp3` |
| `07-india.won.01` | pending-push | old | true | 4702 | `game-try/voice/openbot-98/07-india/07-india.won.01.mp3` |
| `08-singapore.arrive.01` | ready | rerecord-57 | false | 2717 | `` |
| `08-singapore.wrong.01` | pending-push | old | true | 5407 | `game-try/voice/openbot-98/08-singapore/08-singapore.wrong.01.mp3` |
| `08-singapore.won.01` | pending-push | old | true | 3788 | `game-try/voice/openbot-98/08-singapore/08-singapore.won.01.mp3` |
| `review-02.taunt.01` | pending-push | old | true | 3970 | `game-try/voice/openbot-98/review-02/review-02.taunt.01.mp3` |
| `review-02.pass.02` | pending-push | old | true | 3082 | `game-try/voice/openbot-98/review-02/review-02.pass.02.mp3` |
| `09-korea.arrive.01` | ready | rerecord-57 | false | 3187 | `` |
| `09-korea.wrong.01` | pending-push | old | true | 4754 | `game-try/voice/openbot-98/09-korea/09-korea.wrong.01.mp3` |
| `09-korea.won.01` | ready | rerecord-57 | false | 2978 | `` |
| `10-athens.arrive.01` | ready | rerecord-57 | false | 3970 | `` |
| `10-athens.wrong.01` | pending-push | old | true | 5068 | `game-try/voice/openbot-98/10-athens/10-athens.wrong.01.mp3` |
| `10-athens.won.01` | pending-push | old | true | 4023 | `game-try/voice/openbot-98/10-athens/10-athens.won.01.mp3` |
| `11-dubai.arrive.01` | ready | rerecord-57 | false | 2847 | `` |
| `11-dubai.wrong.01` | pending-push | old | true | 5224 | `game-try/voice/openbot-98/11-dubai/11-dubai.wrong.01.mp3` |
| `11-dubai.won.01` | pending-push | old | true | 4441 | `game-try/voice/openbot-98/11-dubai/11-dubai.won.01.mp3` |
| `12-nigeria.arrive.01` | ready | rerecord-57 | false | 2952 | `` |
| `12-nigeria.wrong.01` | pending-push | old | true | 4702 | `game-try/voice/openbot-98/12-nigeria/12-nigeria.wrong.01.mp3` |
| `12-nigeria.won.01` | pending-push | old | true | 2847 | `game-try/voice/openbot-98/12-nigeria/12-nigeria.won.01.mp3` |
| `review-03.taunt.01` | pending-push | old | true | 4284 | `game-try/voice/openbot-98/review-03/review-03.taunt.01.mp3` |
| `review-03.pass.02` | pending-push | old | true | 1228 | `game-try/voice/openbot-98/review-03/review-03.pass.02.mp3` |
| `13-rio-de-janeiro.arrive.01` | ready | rerecord-57 | false | 3631 | `` |
| `13-rio-de-janeiro.wrong.01` | pending-push | old | true | 5277 | `game-try/voice/openbot-98/13-rio-de-janeiro/13-rio-de-janeiro.wrong.01.mp3` |
| `13-rio-de-janeiro.won.01` | pending-push | old | true | 2769 | `game-try/voice/openbot-98/13-rio-de-janeiro/13-rio-de-janeiro.won.01.mp3` |
| `14-denmark.arrive.01` | ready | rerecord-57 | false | 4441 | `` |
| `14-denmark.wrong.01` | pending-push | old | true | 4336 | `game-try/voice/openbot-98/14-denmark/14-denmark.wrong.01.mp3` |
| `14-denmark.won.01` | pending-push | old | true | 2769 | `game-try/voice/openbot-98/14-denmark/14-denmark.won.01.mp3` |
| `15-freeport.arrive.01` | ready | rerecord-57 | false | 3448 | `` |
| `15-freeport.wrong.01` | pending-push | old | true | 5120 | `game-try/voice/openbot-98/15-freeport/15-freeport.wrong.01.mp3` |
| `15-freeport.won.01` | pending-push | old | true | 3317 | `game-try/voice/openbot-98/15-freeport/15-freeport.won.01.mp3` |
| `16-lake-titicaca.arrive.01` | ready | rerecord-57 | false | 3448 | `` |
| `16-lake-titicaca.wrong.01` | pending-push | old | true | 4049 | `game-try/voice/openbot-98/16-lake-titicaca/16-lake-titicaca.wrong.01.mp3` |
| `16-lake-titicaca.won.01` | pending-push | old | true | 4624 | `game-try/voice/openbot-98/16-lake-titicaca/16-lake-titicaca.won.01.mp3` |
| `review-04.taunt.01` | ready | rerecord-57 | false | 2900 | `` |
| `review-04.pass.02` | ready | rerecord-57 | false | 2560 | `` |
| `17-iceland.arrive.01` | ready | rerecord-57 | false | 3265 | `` |
| `17-iceland.wrong.01` | pending-push | old | true | 6060 | `game-try/voice/openbot-98/17-iceland/17-iceland.wrong.01.mp3` |
| `17-iceland.won.01` | pending-push | old | true | 3370 | `game-try/voice/openbot-98/17-iceland/17-iceland.won.01.mp3` |
| `18-shanghai.arrive.01` | ready | rerecord-57 | false | 3918 | `` |
| `18-shanghai.wrong.01` | pending-push | old | true | 4859 | `game-try/voice/openbot-98/18-shanghai/18-shanghai.wrong.01.mp3` |
| `18-shanghai.won.01` | pending-push | old | true | 3135 | `game-try/voice/openbot-98/18-shanghai/18-shanghai.won.01.mp3` |
| `19-chile.arrive.01` | ready | rerecord-57 | false | 3788 | `` |
| `19-chile.wrong.01` | pending-push | old | true | 4388 | `game-try/voice/openbot-98/19-chile/19-chile.wrong.01.mp3` |
| `19-chile.won.01` | pending-push | old | true | 3135 | `game-try/voice/openbot-98/19-chile/19-chile.won.01.mp3` |
| `20-oslo.arrive.01` | ready | rerecord-57 | false | 4284 | `` |
| `20-oslo.wrong.01` | pending-push | old | true | 5407 | `game-try/voice/openbot-98/20-oslo/20-oslo.wrong.01.mp3` |
| `20-oslo.won.01` | pending-push | old | true | 4650 | `game-try/voice/openbot-98/20-oslo/20-oslo.won.01.mp3` |
| `review-05.taunt.01` | pending-push | old | true | 3631 | `game-try/voice/openbot-98/review-05/review-05.taunt.01.mp3` |
| `review-05.pass.02` | pending-push | old | true | 2847 | `game-try/voice/openbot-98/review-05/review-05.pass.02.mp3` |
| `21-rome.arrive.01` | ready | rerecord-57 | false | 4336 | `` |
| `21-rome.wrong.01` | pending-push | old | true | 5695 | `game-try/voice/openbot-98/21-rome/21-rome.wrong.01.mp3` |
| `21-rome.won.01` | pending-push | old | true | 3396 | `game-try/voice/openbot-98/21-rome/21-rome.won.01.mp3` |
| `22-lisbon.arrive.01` | ready | rerecord-57 | false | 5172 | `` |
| `22-lisbon.wrong.01` | pending-push | old | true | 4232 | `game-try/voice/openbot-98/22-lisbon/22-lisbon.wrong.01.mp3` |
| `22-lisbon.won.01` | pending-push | old | true | 3082 | `game-try/voice/openbot-98/22-lisbon/22-lisbon.won.01.mp3` |
| `23-prague.arrive.01` | ready | rerecord-57 | false | 3814 | `` |
| `23-prague.wrong.01` | pending-push | old | true | 4388 | `game-try/voice/openbot-98/23-prague/23-prague.wrong.01.mp3` |
| `23-prague.won.01` | ready | rerecord-57 | false | 3605 | `` |
| `24-hungary.arrive.01` | ready | rerecord-57 | false | 2769 | `` |
| `24-hungary.wrong.01` | pending-push | old | true | 4650 | `game-try/voice/openbot-98/24-hungary/24-hungary.wrong.01.mp3` |
| `24-hungary.won.01` | pending-push | old | true | 2978 | `game-try/voice/openbot-98/24-hungary/24-hungary.won.01.mp3` |
| `review-06.taunt.01` | pending-push | old | true | 3631 | `game-try/voice/openbot-98/review-06/review-06.taunt.01.mp3` |
| `review-06.pass.02` | pending-push | old | true | 2194 | `game-try/voice/openbot-98/review-06/review-06.pass.02.mp3` |
| `25-ghana.arrive.01` | ready | rerecord-57 | false | 3135 | `` |
| `25-ghana.wrong.01` | pending-push | old | true | 5773 | `game-try/voice/openbot-98/25-ghana/25-ghana.wrong.01.mp3` |
| `25-ghana.won.01` | pending-push | old | true | 4336 | `game-try/voice/openbot-98/25-ghana/25-ghana.won.01.mp3` |
| `26-cuba.arrive.01` | ready | rerecord-57 | false | 4624 | `` |
| `26-cuba.wrong.01` | pending-push | old | true | 4702 | `game-try/voice/openbot-98/26-cuba/26-cuba.wrong.01.mp3` |
| `26-cuba.won.01` | pending-push | old | true | 2717 | `game-try/voice/openbot-98/26-cuba/26-cuba.won.01.mp3` |
| `27-mexico.arrive.01` | ready | rerecord-57 | false | 4571 | `` |
| `27-mexico.wrong.01` | pending-push | old | true | 3396 | `game-try/voice/openbot-98/27-mexico/27-mexico.wrong.01.mp3` |
| `27-mexico.won.01` | pending-push | old | true | 3213 | `game-try/voice/openbot-98/27-mexico/27-mexico.won.01.mp3` |
| `28-berlin.arrive.01` | ready | rerecord-57 | false | 2900 | `` |
| `28-berlin.wrong.01` | pending-push | old | true | 3631 | `game-try/voice/openbot-98/28-berlin/28-berlin.wrong.01.mp3` |
| `28-berlin.won.01` | pending-push | old | true | 3448 | `game-try/voice/openbot-98/28-berlin/28-berlin.won.01.mp3` |
| `review-07.taunt.01` | pending-push | old | true | 2377 | `game-try/voice/openbot-98/review-07/review-07.taunt.01.mp3` |
| `review-07.pass.02` | pending-push | old | true | 4049 | `game-try/voice/openbot-98/review-07/review-07.pass.02.mp3` |
| `29-wellington.arrive.01` | ready | rerecord-57 | false | 4624 | `` |
| `29-wellington.wrong.01` | pending-push | old | true | 4754 | `game-try/voice/openbot-98/29-wellington/29-wellington.wrong.01.mp3` |
| `29-wellington.won.01` | pending-push | old | true | 4232 | `game-try/voice/openbot-98/29-wellington/29-wellington.won.01.mp3` |
| `30-whitby.arrive.01` | ready | rerecord-57 | false | 3866 | `` |
| `30-whitby.wrong.01` | pending-push | old | true | 6426 | `game-try/voice/openbot-98/30-whitby/30-whitby.wrong.01.mp3` |
| `30-whitby.won.01` | pending-push | old | true | 3396 | `game-try/voice/openbot-98/30-whitby/30-whitby.won.01.mp3` |
| `31-vietnam.arrive.01` | ready | rerecord-57 | false | 3030 | `` |
| `31-vietnam.wrong.01` | pending-push | old | true | 4232 | `game-try/voice/openbot-98/31-vietnam/31-vietnam.wrong.01.mp3` |
| `31-vietnam.won.01` | pending-push | old | true | 3370 | `game-try/voice/openbot-98/31-vietnam/31-vietnam.won.01.mp3` |
| `32-queensland.arrive.01` | ready | rerecord-57 | false | 4519 | `` |
| `32-queensland.wrong.01` | pending-push | old | true | 4336 | `game-try/voice/openbot-98/32-queensland/32-queensland.wrong.01.mp3` |
| `32-queensland.won.01` | pending-push | old | true | 2534 | `game-try/voice/openbot-98/32-queensland/32-queensland.won.01.mp3` |
| `review-08.taunt.01` | pending-push | old | true | 3631 | `game-try/voice/openbot-98/review-08/review-08.taunt.01.mp3` |
| `review-08.pass.02` | pending-push | old | true | 3918 | `game-try/voice/openbot-98/review-08/review-08.pass.02.mp3` |
| `33-yemen.arrive.01` | ready | rerecord-57 | false | 3788 | `` |
| `33-yemen.wrong.01` | pending-push | old | true | 3631 | `game-try/voice/openbot-98/33-yemen/33-yemen.wrong.01.mp3` |
| `33-yemen.won.01` | ready | rerecord-57 | false | 3213 | `` |
| `34-zurich.arrive.01` | ready | rerecord-57 | false | 4284 | `` |
| `34-zurich.wrong.01` | pending-push | old | true | 4153 | `game-try/voice/openbot-98/34-zurich/34-zurich.wrong.01.mp3` |
| `34-zurich.won.01` | pending-push | old | true | 3135 | `game-try/voice/openbot-98/34-zurich/34-zurich.won.01.mp3` |
| `35-cook-islands.arrive.01` | ready | rerecord-57 | false | 3317 | `` |
| `35-cook-islands.wrong.01` | pending-push | old | true | 3814 | `game-try/voice/openbot-98/35-cook-islands/35-cook-islands.wrong.01.mp3` |
| `35-cook-islands.won.01` | pending-push | old | true | 3265 | `game-try/voice/openbot-98/35-cook-islands/35-cook-islands.won.01.mp3` |
| `36-waterloo.arrive.01` | ready | rerecord-57 | false | 3370 | `` |
| `36-waterloo.wrong.01` | pending-push | old | true | 4101 | `game-try/voice/openbot-98/36-waterloo/36-waterloo.wrong.01.mp3` |
| `36-waterloo.won.01` | pending-push | old | true | 3317 | `game-try/voice/openbot-98/36-waterloo/36-waterloo.won.01.mp3` |
| `review-09.taunt.01` | pending-push | old | true | 3553 | `game-try/voice/openbot-98/review-09/review-09.taunt.01.mp3` |
| `review-09.pass.02` | pending-push | old | true | 3265 | `game-try/voice/openbot-98/review-09/review-09.pass.02.mp3` |
| `37-mawlamyine.arrive.01` | ready | rerecord-57 | false | 3605 | `` |
| `37-mawlamyine.wrong.01` | pending-push | old | true | 4153 | `game-try/voice/openbot-98/37-mawlamyine/37-mawlamyine.wrong.01.mp3` |
| `37-mawlamyine.won.01` | pending-push | old | true | 3082 | `game-try/voice/openbot-98/37-mawlamyine/37-mawlamyine.won.01.mp3` |
| `38-south-africa.arrive.01` | ready | rerecord-57 | false | 3866 | `` |
| `38-south-africa.wrong.01` | pending-push | old | true | 5068 | `game-try/voice/openbot-98/38-south-africa/38-south-africa.wrong.01.mp3` |
| `38-south-africa.won.01` | pending-push | old | true | 3970 | `game-try/voice/openbot-98/38-south-africa/38-south-africa.won.01.mp3` |
| `39-bangkok.arrive.01` | ready | rerecord-57 | false | 4153 | `` |
| `39-bangkok.wrong.01` | pending-push | old | true | 4153 | `game-try/voice/openbot-98/39-bangkok/39-bangkok.wrong.01.mp3` |
| `39-bangkok.won.01` | pending-push | old | true | 3082 | `game-try/voice/openbot-98/39-bangkok/39-bangkok.won.01.mp3` |
| `40-phoenix.arrive.01` | ready | rerecord-57 | false | 4101 | `` |
| `40-phoenix.wrong.01` | pending-push | old | true | 4650 | `game-try/voice/openbot-98/40-phoenix/40-phoenix.wrong.01.mp3` |
| `40-phoenix.won.01` | pending-push | old | true | 4441 | `game-try/voice/openbot-98/40-phoenix/40-phoenix.won.01.mp3` |
| `review-10.taunt.01` | pending-push | old | true | 3030 | `game-try/voice/openbot-98/review-10/review-10.taunt.01.mp3` |
| `review-10.pass.02` | pending-push | old | true | 5721 | `game-try/voice/openbot-98/review-10/review-10.pass.02.mp3` |
| `ending.film.02` | ready | rerecord-57 | false | 3317 | `` |
| `ending.film.03` | ready | rerecord-57 | false | 4284 | `` |
| `ending.film.06` | pending-push | old | true | 4519 | `game-try/voice/openbot-98/ending/ending.film.06.mp3` |
| `ending.film.08` | pending-push | old | true | 5277 | `game-try/voice/openbot-98/ending/ending.film.08.mp3` |

## 6 balloon lines

These are the travel-wording fixes from the OpenBot job (the seven "walk between countries" rows, minus `20-oslo.greet.02`, which is a greeting mismatch, not travel).

Five already have a rerecord-57 file of the script sentence. `18-shanghai.won.04` has the fish-21 file of the script sentence, and its OpenBot copy is also in the pending-push list. `game-try/voice/balloon/` was checked and is missing, so each line keeps a `balloon_slot`.

| Line id | Speaker | Status | Source | duration_ms | Script text | Balloon slot |
|---|---|---|---|---:|---|---|
| `opening.film.17` | dad | ready | rerecord-57 | 4441 | Stay close to me. We have a long flight in the balloon ahead. | `game-try/voice/balloon/opening/opening.film.17.mp3` |
| `01-france.arrive.03` | dad | ready | rerecord-57 | 5590 | It can fly, and we follow in the balloon. But we never give up. | `game-try/voice/balloon/01-france/01-france.arrive.03.mp3` |
| `03-taiwan.arrive.01` | ai | ready | rerecord-57 | 4624 | Got it! I fly. Your balloon is slow. I win! | `game-try/voice/balloon/03-taiwan/03-taiwan.arrive.01.mp3` |
| `18-shanghai.won.04` | shan | ready | fish-21 | 2900 | Super! Safe travels in your balloon. | `game-try/voice/balloon/18-shanghai/18-shanghai.won.04.mp3` |
| `20-oslo.arrive.02` | boy | ready | rerecord-57 | 2795 | Hey! Dad's balloon flies just fine. | `game-try/voice/balloon/20-oslo/20-oslo.arrive.02.mp3` |
| `35-cook-islands.won.04` | brook | ready | rerecord-57 | 4206 | Wonderful! Safe sailing. I mean, safe flying! | `game-try/voice/balloon/35-cook-islands/35-cook-islands.won.04.mp3` |

Three more balloon wording fixes are already playable and are not in this six, because the OpenBot job did not list them as the walk set: `start.home.25` (fish-21), `20-oslo.arrive.01` (rerecord-57, also in the AI table), `20-oslo.arrive.03` (fish-21).

## 98 OpenBot lines, pending push

OpenBot job 1 recorded 155 lines (`OPENBOT-JOB-TTS-DONE.txt`, 1 Dec 2026). The job CSV `text` column equals this script for 98 of them and differs for 57. The 57 differences are `OO-INVENTORY-openbot-tts-mismatches.csv`, and those 57 ids are exactly the published rerecord-57 files. The 98 matching files are only on Drive: `Operation Override/openbot-out/tts/audio/<folder>/<line_id>.mp3`.

Expected site path: `game-try/voice/openbot-98/<folder>/<line_id>.mp3`. A sample URL returned HTTP 404 on 2 Dec 2026: `https://mrjkorea.github.io/operation-override-media/game-try/voice/openbot-98/opening/opening.film.05.mp3`.

`18-shanghai.won.04` is in this list and is already playable from fish-21. The other 97 are the AI lines with `status: pending-push`.

| Line id | Speaker | Playable status | Playable source | Expected path |
|---|---|---|---|---|
| `opening.film.05` | ai | pending-push | old | `game-try/voice/openbot-98/opening/opening.film.05.mp3` |
| `opening.film.09` | ai | pending-push | old | `game-try/voice/openbot-98/opening/opening.film.09.mp3` |
| `opening.film.10` | ai | pending-push | old | `game-try/voice/openbot-98/opening/opening.film.10.mp3` |
| `01-france.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/01-france/01-france.wrong.01.mp3` |
| `01-france.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/01-france/01-france.won.01.mp3` |
| `02-amsterdam.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/02-amsterdam/02-amsterdam.wrong.01.mp3` |
| `02-amsterdam.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/02-amsterdam/02-amsterdam.won.01.mp3` |
| `03-taiwan.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/03-taiwan/03-taiwan.wrong.01.mp3` |
| `04-canada.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/04-canada/04-canada.wrong.01.mp3` |
| `04-canada.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/04-canada/04-canada.won.01.mp3` |
| `review-01.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-01/review-01.pass.02.mp3` |
| `05-japan.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/05-japan/05-japan.wrong.01.mp3` |
| `06-haiti.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/06-haiti/06-haiti.wrong.01.mp3` |
| `06-haiti.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/06-haiti/06-haiti.won.01.mp3` |
| `07-india.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/07-india/07-india.wrong.01.mp3` |
| `07-india.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/07-india/07-india.won.01.mp3` |
| `08-singapore.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/08-singapore/08-singapore.wrong.01.mp3` |
| `08-singapore.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/08-singapore/08-singapore.won.01.mp3` |
| `review-02.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-02/review-02.taunt.01.mp3` |
| `review-02.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-02/review-02.pass.02.mp3` |
| `09-korea.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/09-korea/09-korea.wrong.01.mp3` |
| `10-athens.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/10-athens/10-athens.wrong.01.mp3` |
| `10-athens.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/10-athens/10-athens.won.01.mp3` |
| `11-dubai.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/11-dubai/11-dubai.wrong.01.mp3` |
| `11-dubai.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/11-dubai/11-dubai.won.01.mp3` |
| `12-nigeria.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/12-nigeria/12-nigeria.wrong.01.mp3` |
| `12-nigeria.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/12-nigeria/12-nigeria.won.01.mp3` |
| `review-03.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-03/review-03.taunt.01.mp3` |
| `review-03.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-03/review-03.pass.02.mp3` |
| `13-rio-de-janeiro.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/13-rio-de-janeiro/13-rio-de-janeiro.wrong.01.mp3` |
| `13-rio-de-janeiro.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/13-rio-de-janeiro/13-rio-de-janeiro.won.01.mp3` |
| `14-denmark.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/14-denmark/14-denmark.wrong.01.mp3` |
| `14-denmark.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/14-denmark/14-denmark.won.01.mp3` |
| `15-freeport.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/15-freeport/15-freeport.wrong.01.mp3` |
| `15-freeport.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/15-freeport/15-freeport.won.01.mp3` |
| `16-lake-titicaca.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/16-lake-titicaca/16-lake-titicaca.wrong.01.mp3` |
| `16-lake-titicaca.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/16-lake-titicaca/16-lake-titicaca.won.01.mp3` |
| `17-iceland.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/17-iceland/17-iceland.wrong.01.mp3` |
| `17-iceland.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/17-iceland/17-iceland.won.01.mp3` |
| `18-shanghai.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/18-shanghai/18-shanghai.wrong.01.mp3` |
| `18-shanghai.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/18-shanghai/18-shanghai.won.01.mp3` |
| `18-shanghai.won.04` | shan | ready | fish-21 | `game-try/voice/openbot-98/18-shanghai/18-shanghai.won.04.mp3` |
| `19-chile.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/19-chile/19-chile.wrong.01.mp3` |
| `19-chile.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/19-chile/19-chile.won.01.mp3` |
| `20-oslo.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/20-oslo/20-oslo.wrong.01.mp3` |
| `20-oslo.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/20-oslo/20-oslo.won.01.mp3` |
| `review-05.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-05/review-05.taunt.01.mp3` |
| `review-05.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-05/review-05.pass.02.mp3` |
| `21-rome.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/21-rome/21-rome.wrong.01.mp3` |
| `21-rome.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/21-rome/21-rome.won.01.mp3` |
| `22-lisbon.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/22-lisbon/22-lisbon.wrong.01.mp3` |
| `22-lisbon.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/22-lisbon/22-lisbon.won.01.mp3` |
| `23-prague.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/23-prague/23-prague.wrong.01.mp3` |
| `24-hungary.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/24-hungary/24-hungary.wrong.01.mp3` |
| `24-hungary.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/24-hungary/24-hungary.won.01.mp3` |
| `review-06.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-06/review-06.taunt.01.mp3` |
| `review-06.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-06/review-06.pass.02.mp3` |
| `25-ghana.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/25-ghana/25-ghana.wrong.01.mp3` |
| `25-ghana.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/25-ghana/25-ghana.won.01.mp3` |
| `26-cuba.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/26-cuba/26-cuba.wrong.01.mp3` |
| `26-cuba.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/26-cuba/26-cuba.won.01.mp3` |
| `27-mexico.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/27-mexico/27-mexico.wrong.01.mp3` |
| `27-mexico.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/27-mexico/27-mexico.won.01.mp3` |
| `28-berlin.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/28-berlin/28-berlin.wrong.01.mp3` |
| `28-berlin.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/28-berlin/28-berlin.won.01.mp3` |
| `review-07.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-07/review-07.taunt.01.mp3` |
| `review-07.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-07/review-07.pass.02.mp3` |
| `29-wellington.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/29-wellington/29-wellington.wrong.01.mp3` |
| `29-wellington.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/29-wellington/29-wellington.won.01.mp3` |
| `30-whitby.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/30-whitby/30-whitby.wrong.01.mp3` |
| `30-whitby.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/30-whitby/30-whitby.won.01.mp3` |
| `31-vietnam.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/31-vietnam/31-vietnam.wrong.01.mp3` |
| `31-vietnam.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/31-vietnam/31-vietnam.won.01.mp3` |
| `32-queensland.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/32-queensland/32-queensland.wrong.01.mp3` |
| `32-queensland.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/32-queensland/32-queensland.won.01.mp3` |
| `review-08.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-08/review-08.taunt.01.mp3` |
| `review-08.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-08/review-08.pass.02.mp3` |
| `33-yemen.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/33-yemen/33-yemen.wrong.01.mp3` |
| `34-zurich.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/34-zurich/34-zurich.wrong.01.mp3` |
| `34-zurich.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/34-zurich/34-zurich.won.01.mp3` |
| `35-cook-islands.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/35-cook-islands/35-cook-islands.wrong.01.mp3` |
| `35-cook-islands.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/35-cook-islands/35-cook-islands.won.01.mp3` |
| `36-waterloo.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/36-waterloo/36-waterloo.wrong.01.mp3` |
| `36-waterloo.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/36-waterloo/36-waterloo.won.01.mp3` |
| `review-09.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-09/review-09.taunt.01.mp3` |
| `review-09.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-09/review-09.pass.02.mp3` |
| `37-mawlamyine.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/37-mawlamyine/37-mawlamyine.wrong.01.mp3` |
| `37-mawlamyine.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/37-mawlamyine/37-mawlamyine.won.01.mp3` |
| `38-south-africa.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/38-south-africa/38-south-africa.wrong.01.mp3` |
| `38-south-africa.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/38-south-africa/38-south-africa.won.01.mp3` |
| `39-bangkok.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/39-bangkok/39-bangkok.wrong.01.mp3` |
| `39-bangkok.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/39-bangkok/39-bangkok.won.01.mp3` |
| `40-phoenix.wrong.01` | ai | pending-push | old | `game-try/voice/openbot-98/40-phoenix/40-phoenix.wrong.01.mp3` |
| `40-phoenix.won.01` | ai | pending-push | old | `game-try/voice/openbot-98/40-phoenix/40-phoenix.won.01.mp3` |
| `review-10.taunt.01` | ai | pending-push | old | `game-try/voice/openbot-98/review-10/review-10.taunt.01.mp3` |
| `review-10.pass.02` | ai | pending-push | old | `game-try/voice/openbot-98/review-10/review-10.pass.02.mp3` |
| `ending.film.06` | ai | pending-push | old | `game-try/voice/openbot-98/ending/ending.film.06.mp3` |
| `ending.film.08` | ai | pending-push | old | `game-try/voice/openbot-98/ending/ending.film.08.mp3` |

## Re-timing

The engine (`src/film-time.ts`, `src/ui/stage.ts`, `src/content.ts` at `377e03d`) uses `at_ms` as the film clock time when the line **starts**. Empty `at_ms` means "play when the previous line's audio ends." A line with `at_ms` waits until the film reaches that millisecond, then plays the whole mp3, then advances. Story-try tests lock `01-france.arrive.01` at 3000 and `01-france.won.02` at 2000.

`at_ms` is not an audio duration. It was not replaced with ffprobe lengths. Doing that would start the steal line at whatever the new clip happens to last, instead of at the 3 second steal, the 5 second and 7 second replies, and the 2 second key-won reply.

`duration_ms` on every voice-map entry is the recomputed length of the playable file. The shell can hold a still for that long when no film is playing. Caption start cues stay on the film clock.

Where a new recording is longer than the gap until the next `at_ms` in the same `scene_file`, the engine still finishes the clip before the next line. If the film is already past the next cue, that next line starts immediately. 41 replaced lines are longer than the 2,000 ms gap in front of them. Their start cues stay at 3000 or 5000.

| Line id | Source | at_ms | old_ms | new_ms | gap_to_next_ms |
|---|---|---:|---:|---:|---:|
| `opening.film.04` | rerecord-57 |  | 4284 | 3788 |  |
| `opening.film.17` | rerecord-57 |  | 3553 | 4441 |  |
| `opening.film.18` | rerecord-57 |  | 3788 | 3448 |  |
| `start.home.25` | fish-21 |  | 4650 | 4388 |  |
| `01-france.arrive.01` | rerecord-57 | 3000 | 3500 | 3135 | 2000 |
| `01-france.arrive.03` | rerecord-57 | 7000 | 3970 | 5590 |  |
| `02-amsterdam.arrive.01` | rerecord-57 | 3000 | 3135 | 2534 | 2000 |
| `02-amsterdam.key.01` | fish-21 |  | 4754 | 4754 |  |
| `03-taiwan.arrive.01` | rerecord-57 | 3000 | 4232 | 4624 | 2000 |
| `03-taiwan.won.01` | rerecord-57 |  | 4336 | 4702 |  |
| `04-canada.arrive.01` | rerecord-57 | 3000 | 4441 | 3918 | 2000 |
| `review-01.taunt.01` | rerecord-57 |  | 4937 | 4624 |  |
| `05-japan.arrive.01` | rerecord-57 | 3000 | 5538 | 4388 | 2000 |
| `05-japan.won.01` | rerecord-57 |  | 4206 | 3788 |  |
| `06-haiti.arrive.01` | rerecord-57 | 3000 | 2978 | 2377 | 2000 |
| `07-india.arrive.01` | rerecord-57 | 3000 | 4754 | 3788 | 2000 |
| `08-singapore.arrive.01` | rerecord-57 | 3000 | 3135 | 2717 | 2000 |
| `09-korea.arrive.01` | rerecord-57 | 3000 | 3370 | 3187 | 2000 |
| `09-korea.won.01` | rerecord-57 |  | 3448 | 2978 |  |
| `10-athens.arrive.01` | rerecord-57 | 3000 | 4388 | 3970 | 2000 |
| `11-dubai.arrive.01` | rerecord-57 | 3000 | 3396 | 2847 | 2000 |
| `12-nigeria.arrive.01` | rerecord-57 | 3000 | 3135 | 2952 | 2000 |
| `13-rio-de-janeiro.arrive.01` | rerecord-57 | 3000 | 3788 | 3631 | 2000 |
| `14-denmark.arrive.01` | rerecord-57 | 3000 | 5068 | 4441 | 2000 |
| `14-denmark.key.01` | fish-21 |  | 4336 | 5068 |  |
| `15-freeport.arrive.01` | rerecord-57 | 3000 | 3605 | 3448 | 2000 |
| `16-lake-titicaca.arrive.01` | rerecord-57 | 3000 | 3866 | 3448 | 2000 |
| `review-04.taunt.01` | rerecord-57 |  | 3553 | 2900 |  |
| `review-04.pass.02` | rerecord-57 |  | 2769 | 2560 |  |
| `17-iceland.arrive.01` | rerecord-57 | 3000 | 3735 | 3265 | 2000 |
| `18-shanghai.arrive.01` | rerecord-57 | 3000 | 4441 | 3918 | 2000 |
| `18-shanghai.won.04` | fish-21 |  | 2664 | 2900 |  |
| `19-chile.arrive.01` | rerecord-57 | 3000 | 4624 | 3788 | 2000 |
| `20-oslo.arrive.01` | rerecord-57 | 3000 | 4754 | 4284 | 2000 |
| `20-oslo.arrive.02` | rerecord-57 | 5000 | 2116 | 2795 | 2000 |
| `20-oslo.arrive.03` | fish-21 | 7000 | 3866 | 4754 |  |
| `20-oslo.greet.02` | rerecord-57 |  | 2795 | 3082 |  |
| `21-rome.arrive.01` | rerecord-57 | 3000 | 4989 | 4336 | 2000 |
| `22-lisbon.arrive.01` | rerecord-57 | 3000 | 5303 | 5172 | 2000 |
| `23-prague.arrive.01` | rerecord-57 | 3000 | 4467 | 3814 | 2000 |
| `23-prague.won.01` | rerecord-57 |  | 4284 | 3605 |  |
| `24-hungary.arrive.01` | rerecord-57 | 3000 | 3370 | 2769 | 2000 |
| `24-hungary.key.01` | fish-21 |  | 4232 | 3866 |  |
| `25-ghana.arrive.01` | rerecord-57 | 3000 | 3814 | 3135 | 2000 |
| `26-cuba.arrive.01` | rerecord-57 | 3000 | 4388 | 4624 | 2000 |
| `27-mexico.arrive.01` | rerecord-57 | 3000 | 5486 | 4571 | 2000 |
| `28-berlin.arrive.01` | rerecord-57 | 3000 | 3631 | 2900 | 2000 |
| `29-wellington.arrive.01` | rerecord-57 | 3000 | 4806 | 4624 | 2000 |
| `30-whitby.arrive.01` | rerecord-57 | 3000 | 4859 | 3866 | 2000 |
| `31-vietnam.arrive.01` | rerecord-57 | 3000 | 3683 | 3030 | 2000 |
| `32-queensland.arrive.01` | rerecord-57 | 3000 | 5407 | 4519 | 2000 |
| `33-yemen.arrive.01` | rerecord-57 | 3000 | 3683 | 3788 | 2000 |
| `33-yemen.won.01` | rerecord-57 |  | 3788 | 3213 |  |
| `34-zurich.arrive.01` | rerecord-57 | 3000 | 5042 | 4284 | 2000 |
| `35-cook-islands.arrive.01` | rerecord-57 | 3000 | 4754 | 3317 | 2000 |
| `35-cook-islands.won.04` | rerecord-57 |  | 4153 | 4206 |  |
| `36-waterloo.arrive.01` | rerecord-57 | 3000 | 3970 | 3370 | 2000 |
| `37-mawlamyine.arrive.01` | rerecord-57 | 3000 | 4284 | 3605 | 2000 |
| `38-south-africa.arrive.01` | rerecord-57 | 3000 | 4624 | 3866 | 2000 |
| `39-bangkok.arrive.01` | rerecord-57 | 3000 | 3553 | 4153 | 2000 |
| `39-bangkok.key.01` | fish-21 |  | 4702 | 4754 |  |
| `40-phoenix.arrive.01` | rerecord-57 | 3000 | 4388 | 4101 | 2000 |
| `ending.film.02` | rerecord-57 |  | 3500 | 3317 |  |
| `ending.film.03` | rerecord-57 |  | 4206 | 4284 |  |

ffprobe was `ffprobe -show_entries format=duration`, rounded to the nearest millisecond, on 2 Dec 2026. New files were downloaded from `https://mrjkorea.github.io/operation-override-media/game-try/`. Old files were read from `operation-override/assets/` in this repo. OpenBot, hal3, and balloon files were not probed because they are not published.

## Voice evidence

`words_match: true` means the file was chosen from an inventory that names the script sentence. This pass did not listen to the mp3s and did not call Fish or any other TTS.

| Source | Why the words are treated as the script |
|---|---|
| rerecord-57 | 57 published files. Their ids equal the 57 rows in Drive file `OO-INVENTORY-openbot-tts-mismatches.csv`. That sheet's `script_text` column equals `en.csv` `text` on every row. The re-record job says to speak `script_text` with HAL 3 for AI. |
| fish-21 | 21 published files. Their ids are exactly the 21 spoken lines in the table above (the only subtitle strings PR2 changed, per `STORY-TRY.md`). |
| openbot-98 | 98 job-CSV `text` values equal `en.csv` `text`. The other 57 job rows do not, and those are the rerecord set, not this set. Files are on Drive only. |
| old | PR2 says the 21 lines above are the only subtitle changes. Every other old file is the recording of the current sentence. AI lines in this set are still HAL 2, which is why `needs_hal3` is set even though the words match. |

Picture words, dictation strings, and sound prompts are Miss Harper when a matching file exists. See HARPER-NEEDED below for the lines that still have no Harper file. Father how-to lines (home row, lesson finger lines, dictation instructions, Shift explanations) stay `voice: dad`.

## Missing on 2 Dec 2026

Checked again after the Harper, HAL 3, and balloon files were published.

| URL | Result |
|---|---|
| `https://mrjkorea.github.io/operation-override-media/game-try/voice/hal3/opening/opening.film.05.mp3` | HTTP 200 |
| `https://mrjkorea.github.io/operation-override-media/game-try/voice/balloon/opening/opening.film.17.mp3` | HTTP 200 |
| `https://mrjkorea.github.io/operation-override-media/game-try/voice/harper/01-france/01-france.sound.01.mp3` | HTTP 200 |
| `https://mrjkorea.github.io/operation-override-media/game-try/voice/openbot-98/` | HTTP 404 |

`openbot-98/` is still absent. The 95 story lines and 6 balloon lines play the published `hal3` and `balloon` files instead. `ending.film.06` and `ending.film.08` still name an `openbot-98` path and still play the old file.

Published and used: 57 files under `voice/rerecord-57/` and 21 files under `voice/fish-21/audio/`, from `game-try/manifest.tsv` (78 voice rows), plus the Harper, HAL 3, and balloon files above.

## Test

From the repo root:

```
node oo-game-try/content/script/voice-map.test.mjs
```

The test checks that every script id has one voice-map entry, and that no AI line uses voice `harper` or `dad` or a Harper path.

## HARPER-NEEDED

Miss Harper, Fish id `736de7d32d7949469ba4664bce9f3f32`, model `s2.1-pro-free`, says what the child types. The 137 lines and 16 picture words in `game-try/voice/harper/harper-manifest.tsv` (commit `3550a3d`) are wired. Each manifest `text` matches `en.csv`.

Count: 0

No line is waiting on a Harper file. Father how-to lines stay dad: `start.home.*`, `*.lesson.*`, dictation instructions (`flags` NEW), and the eight Shift explanations. Picture words that already had a Harper file in `oo-lessons-try/harper/` or `oslo-try/harper/` still play that file. The 16 words that did not are now `game-try/voice/harper/words/`. Phonetic files under `oo-game-try/lessons/sounds/` are not Harper.
