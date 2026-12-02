# Lesson data checks

Source: `oo-lessons-try/data/*.json` at main `4022a80`. Copied to `oo-game-try/lessons/data/`. `L20.json`, `SAMPLE.json`, and `schema.json` are byte copies. `L20.json` md5 is `795f7756ebd00672623cd597b84ac5eb`.

Picture and audio paths are the same strings the oo-lessons-try player uses. They resolve from `oo-lessons-try/` (`pictures/…`, `../operation-override/…`, `../oslo-try/…`). `L20.json` cannot be rewritten, so the other files keep that same path style.

Run the checks with Node and no packages:

```
node oo-game-try/lessons/data-tests/rules.test.mjs
```

The test reads the word list at `oo-lessons-try/test/words-2-15.txt.gz`. It checks the 50 files `L01`–`L40` and `R01`–`R10`.

## What the test checks

- Five stages, in order: Meet the key (pushback), Practice (no pushback), two picture stages, Challenge (hidden, no pushback).
- Picture stages use begin, middle, or end. Each stage has an Enter and a sound key. An all-Enter stage fails.
- A picture answer is the sound's keys or Enter. The student does not type the picture word.
- The sound is in the place the answer claims. A word marked as ending in a sound it does not end with fails. The same check covers begin and middle.
- Keys are only ones taught by that point. L01 types f and space only. The period starts at L13 (reviews from R04). Shift and ? start at L37–L40 and R10.
- No standalone word "a". No typed token fa, af, ta, ot, ae, ie, oe, or ue. Typed words are in the word list. Lone sounds such as aw and th are the sound, not a made-up word.
- Practice lines are 24 to 36 keys once a file has 10 or more letters, and in L10.
- A review has no father line and no letter past the lesson it follows. Its picture answers are sounds already taught.
- The same picture word, or the same picture file, is not used in one lesson with two different answers. L20 is the exception below.
- Every picture file exists, and every picture word has a Harper mp3 in `oo-lessons-try/harper/` or `oslo-try/harper/`.

## Changes

Each replacement keeps the answer. The new word is a real object, the picture file is the object the filename names, and `oo-lessons-try/harper/<word>.mp3` is on disk. The other stage still uses the original picture, so the two stages no longer share it.

| File | Stage | Old | New |
| --- | --- | --- | --- |
| L01 | Pictures end | fan, Enter, `L01-fan.webp` | bell, Enter, `L03-bell.webp` |
| L06 | Pictures middle | hat, Enter, `L02-hat.webp` | cup, Enter, `L04-cup.webp` |
| L12 | Pictures begin | fan, Enter, `L01-fan.webp` | bed, Enter, `L02-bed.webp` |
| L12 | Pictures begin | moon, Enter, `L01-moon.webp` | map, Enter, `L02-map.webp` |
| L36 | Pictures end | moon, Enter, `L01-moon.webp` | pig, Enter, `L02-pig.webp` |
| R03 | Pictures begin | fan, Enter, `L01-fan.webp` | bell, Enter, `L03-bell.webp` |
| R03 | Pictures begin | moon, Enter, `L01-moon.webp` | cup, Enter, `L04-cup.webp` |
| R04 | Pictures begin | tree, Enter, `L01-tree.webp` | bed, Enter, `L02-bed.webp` |
| R07 | Pictures end | moon, Enter, `L01-moon.webp` | cup, Enter, `L04-cup.webp` |

L12 Pictures end still shows fan and moon as n. Those words end with n. Pictures begin now shows bed and map, which do not begin with n.

L01 Pictures begin still shows fan as f. Bell does not end with f.

L06 Pictures begin still shows hat as h. Cup has no h in the middle.

L36 Pictures middle still shows moon as long oo. Pig does not end with oo.

R03 Pictures end still shows fan and moon as n. Bell and cup do not begin with th.

R04 Pictures end still shows tree as ee. Bed does not begin with r.

R07 Pictures begin still shows moon as m. Cup does not end with g.

Typed lines and father lines are unchanged.

## Same picture, same answer

Many lessons show fan, moon, tree, or hat on both picture stages with Enter both times. The key is the same on both stages, so those pairs stay.

## L20 dog

Pictures begin shows dog as Enter. Pictures middle shows dog as o. That is the approved Oslo lesson. The file stays byte-identical, so this pair stays. The duplicate-picture check skips L20 for that reason.

## L37 awful and awkward

`oo-lessons-try/STILL-NEED-ART.txt` at this commit says no picture slot is still a placeholder. L37 does not contain the words awful or awkward.

Pictures begin yes words are awl (`oo-lessons-try/pictures/awl.webp`, a leather awl) and awning (`oo-lessons-try/pictures/awning.webp`, a striped awning). The other begin slots are kite, fan, moon, tree, bed, and hat, each Enter. Kite and bed are the slots those two words used to occupy.

Pictures end yes words are saw, jaw, claw, and straw. `pictures/jaw.webp` is a jawbone.

Searched `operation-override/assets/objects/` and `oo-lessons-try/pictures/` for another concrete noun spelled aw at the start. The aw picture files are awl, awning, and jaw. Jaw ends with aw and is already on Pictures end. Awful and awkward are qualities, not one object.

## AUDIO-NEEDED

None. The new picture words already have Harper recordings:

- `oo-lessons-try/harper/bed.mp3`
- `oo-lessons-try/harper/bell.mp3`
- `oo-lessons-try/harper/cup.mp3`
- `oo-lessons-try/harper/map.mp3`
- `oo-lessons-try/harper/pig.mp3`

`awful.mp3` and `awkward.mp3` are already in `oo-lessons-try/harper/`. They are unused because those words are not in a lesson.

## ART-NEEDED

None. No painting is requested for awful or awkward. No other single-object aw-begin word is waiting on a picture.
