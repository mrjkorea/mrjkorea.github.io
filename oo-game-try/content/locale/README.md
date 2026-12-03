# oo-game-try locale

Story lines, UI strings, and spoken fallbacks for the 15 languages. English is the master. Typed English words stay English. Arabic is right to left.

| File | What it is |
|---|---|
| `<lang>.json` | One string for every `line_id` in the current English script (1,309 keys). |
| `<lang>.ui.json` | UI strings. `en.ui.json` is the full key list. |
| `<lang>.fallback.json` | Short spoken stand-in for each `*.sound.01` line (40 keys), used when that clip is missing. |

Languages: `en`, `ko`, `zh-Hans`, `ja`, `es`, `hi`, `de`, `vi`, `pt-BR`, `id`, `fr`, `ar`, `tr`, `it`, `pl`.

## Where the text came from

Line files started from engine PR2 `content/locale/*.json` at `377e03d`, then the 21 spoken-line updates in `game-try/locale-21` (balloon flight, magnet pull, and that place's steal tool). `oo-game-try/content/script/en.csv` was **NOT FOUND** (the script-voice files were not in this repo yet). The check used engine PR2 `content/script/en.csv` at `377e03d`. `en.json` matches that file's `text` column for all 1,309 ids (1,223 original, plus 80 arrival lines and 6 review film lines).

UI and fallback files started from the same engine commit. Fifteen UI keys were added for the new shell and the lesson player.

## New UI keys

| Key | English |
|---|---|
| `ui.stage.meet` | Meet the key |
| `ui.stage.practice` | Practice |
| `ui.stage.pictures` | Pictures |
| `ui.stage.pictures_a` | Pictures A |
| `ui.stage.pictures_b` | Pictures B |
| `ui.stage.challenge` | Challenge |
| `ui.action.teacher` | Teacher (same words as `ui.teacher.button`) |
| `ui.action.skip` | Skip (same words as `ui.teacher.skip`) |
| `ui.action.check` | Check |
| `ui.action.do_again` | Do again |
| `ui.action.go_to` | Go to |
| `ui.music.on` | Music on |
| `ui.music.off` | Music off |
| `ui.action.tap_to_start` | Tap to start (same words as `ui.card.go_phone`) |
| `ui.notice.test` | TEST. This is a try of the new game. |

`ui.final.timer` and `ui.final.timeout` are old strings. Do not show them. This game has no timer and no 60-second countdown.

Placeholders such as `{n}`, `{sound}`, `{key}`, `{finger}`, and `{s}` must stay exactly as written.

## Arabic captions

The Arabic files had no bidi isolates. In a right-to-left caption, a Latin letter (`F`, `France`, `Shift`, `François`) grabbed the nearby period, exclamation mark, or question mark, so the punctuation jumped to the wrong side.

Every Latin run is now wrapped in U+2066 (left-to-right isolate) and U+2069 (pop directional isolate). Sentence punctuation stays outside the isolate. A caption that is only typed English, such as `fff` or `How now brown cow?`, is one isolate, including its punctuation. `{n}` and the other placeholders are not wrapped, so a fill-in still finds them.

Strip U+2066 and U+2069 before comparing a caption to a key the child types. The marks are invisible on screen.

`01-france.key.01` was also wrong in all 14 translations. English has said "The drone took my F key! Our sound is f, like in France." since the translation commit, but every language still said that Dad had trusted the friend with the F key. Those 14 lines now follow the current English. Indonesian `29-wellington.key.01` had `tomboku`; it is now `tombolku`.

## Ending, no timer

`ending.film.01` through `ending.film.13` follow `game-try/ending-v2/ending-script-v2.tsv` (operation-override-media `62130f8`). The spoken lines do not mention a clock, seconds, or a countdown.

The line the child types stays English in every language:

`SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW`

It is not a translated caption. The shell draws that sentence itself.

## Check

```bash
node --test oo-game-try/content/locale/test/locale.test.mjs
```

## 3 Dec 2026 lines

Added captions for the 80 new arrival lines (8 boy "where are we?" variants and 40 dad "We're in <country>!" lines), the 6 review film lines (`review.zap.01` through `review.rebuild.01`), the trimmed France greeting (`01-france.greet.02`), and the reworded wrong-key lines. English in `en.json` matches the current script. Country names use the same standard spelling as `ui.place.*`.
