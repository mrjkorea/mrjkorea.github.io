# Lesson sounds

Isolated speech sounds for the lesson player. File names match the names already used in `oo-lessons-try` and `oslo-try`. The player asks for `sounds/<file>` first (relative to `oo-game-try/lessons/`).

26 files are Open Letter Sounds, CC0 1.0, and can stay in the finished game. 15 files are still the CC BY-NC test recordings. Those are marked **NOT CLEARED** in `../../LICENSES.md`. Each one is listed there as **cut from a Harper word on the Mac**.

`node check.mjs` checks the set: CC0 tags, the NOT CLEARED byte copies, and that hard c and k are two different clips.

## Cleared (Open Letter Sounds, reviewed true)

| File | Lesson sound | Clip | IPA |
|---|---|---|---|
| `01-f.mp3` | f | `f.wav` | /f/ |
| `02-short-a.mp3` | short a | `a.wav` | /æ/ |
| `03-t.mp3` | t | `t.wav` | /t/ |
| `04-c.mp3` | hard c | `c.wav` | /k/ |
| `05-j.mp3` | j | `j.wav` | /dʒ/ |
| `06-h.mp3` | h | `h.wav` | /h/ |
| `07-short-i.mp3` | short i | `i.wav` | /ɪ/ |
| `08-s.mp3` | s | `s.wav` | /s/ |
| `09-k.mp3` | k | `k.wav` | /k/ |
| `11-d.mp3` | d | `d.wav` | /d/ |
| `12-n.mp3` | n | `n.wav` | /n/ |
| `13-r.mp3` | r | `r.wav` | /ɹ/ |
| `14-short-e.mp3` | short e | `e.wav` | /ɛ/ |
| `20-short-o.mp3` | short o | `o.wav` | /ɑ/ |
| `22-l.mp3` | l | `l.wav` | /l/ |
| `23-p.mp3` | p | `p.wav` | /p/ |
| `24-short-u.mp3` | short u | `u.wav` | /ʌ/ |
| `25-g.mp3` | hard g | `g.wav` | /ɡ/ |
| `27-m.mp3` | m | `m.wav` | /m/ |
| `28-b.mp3` | b | `b.wav` | /b/ |
| `29-w.mp3` | w | `w.wav` | /w/ |
| `31-v.mp3` | v | `v.wav` | /v/ |
| `32-qu.mp3` | qu | `q.wav` | /kw/ |
| `33-y.mp3` | y | `y.wav` | /j/ |
| `34-z.mp3` | z | `z.wav` | /z/ |
| `40-x.mp3` | x | `x.wav` | /ks/ |

`04-c.mp3` and `09-k.mp3` are both /k/ and come from two different clips. `32-qu.mp3` is /kw/, the qu lesson. `20-short-o.mp3` is the US short o of octopus, hot, and pot.

`05-j`, `11-d`, `25-g`, `28-b`, `29-w`, `32-qu`, and `33-y` had no phonetic file in the old test. The lesson JSON still points those keys at Harper’s “the letter X” line. Point the phonetic entry at the file above, and keep the Harper line for the letter name.

## NOT CLEARED (test only)

`10-th.mp3`, `15-ee.mp3`, `16-long-a.mp3`, `17-long-i.mp3`, `18-sh.mp3`, `19-ch.mp3`, `21-long-o.mp3`, `26-long-u.mp3`, `30-wh.mp3`, `35-short-oo.mp3`, `36-long-oo.mp3`, `37-aw.mp3`, `38-ou.mp3`, `38-ow.mp3`, `39-ng.mp3`.

`38-ou.mp3` and `38-ow.mp3` are the same recording. `30-wh.mp3` is the hw of white. `29-w.mp3` is a different, cleared /w/ and does not replace it.

Open Letter Sounds `sounds.json` marks every a–z clip `reviewed: true`. There is no `reviewed: false` clip in that file.
