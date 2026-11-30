# Rule check of the 50 lesson files

Checked `data/L01.json` through `data/L40.json` and `data/R01.json` through `data/R10.json` against the locked rules. Typed lines and father lines were not rewritten. Lesson 20 was not edited.

## Real problems

The three problems from the last check are fixed. No other typed line was changed. No father line was changed.

1. **L28 Practice "bring" is now "brick".** ng is L39, so "bring" was the ng sound typed as n then g. "brick" is in the word list. b, r, i, c, and k are already taught. Practice line 5 stays 32 keys. L39 still types "bring", after ng is taught.

2. **L34 no longer types "zoo".** Short oo is L35 and long oo is L36, so the two o keys were the short-o sound. Practice line 1 is "z the zebra can zig. zip zap buzz" (33 keys). Practice line 4 stays "lazy zebra zig" (34 keys). Practice line 5 and Challenge type "maze" (29 and 11 keys). "zig" and "maze" are in the word list and use z with no oo. The begin picture "zoo" is unchanged. R09 still types "zoo" with the oo digraph, after L36.

3. **L37 picture "jaw" is a placeholder again.** `L37-jaw.webp` is a hippopotamus, not a jaw. The word stays "jaw", the answer stays aw at the end, and the file is `pictures/jaw.webp` with `placeholder: true` and `missing: true`. The typed word "jaw" in Practice line 4 is unchanged.

## Picture words that cannot be drawn

These slots now name a real word that can be one object, with the same sound in the same place, using only keys taught by that lesson. Each one is still a placeholder. No existing object file was pointed at them.

- L15 end and R04 end: see → knee
- L21 begin: open → ocean
- L24 begin: upset → usher
- L30 middle: somewhere → cogwheel, awhile → eggwhisk
- L32 middle: equal → square, liquid → squash
- L34 end pictures only: buzz → blaze, jazz → prize, quiz → maze, fuzz → topaz. Quartz ends with a ts sound, not z. Maze ends with the z sound. The typed words buzz, jazz, quiz, and fuzz stay.
- L37 begin: awful stays. Award is said a-WARD, so it does not begin with the aw sound. awl, awning, and awkward are already on that stage, and no other taught-key word both begins with the aw sound and can be one object. awesome → awl.
- L38 begin: out → outlet, ouch → owlet
- L38 end: meow → prow
- L40 middle: next → mixer, exam → boxer

These still cannot be a picture, and no honest taught-key word was free for that place:

- L05 middle enjoy. The only medial j word in f, a, t, c, j is not a word a picture can show.
- L10 begin and R03 begin thunder. No th-begin object uses only the keys taught by then.
- L26 begin unit. unicorn and ukulele are already real pictures on that stage, and uniform can be drawn. No other long-u object uses only the taught keys.
- L37 begin awkward, and awful is only a placeholder. awl and awning are already on that stage. No other word begins with the aw sound, can be one object, and uses only taught keys.

## Checked, and these hold

- No typed key before it is learned. Space from L01. Period only from L13 and R04. Shift and ? only from L37 and R10.
- No invented typed word against the word list in `test/words-2-15.txt.gz`. No standalone word "a". No two-letter made-up bit (no fa, af, ta, ot, ae, ie, oe, ue).
- Alone, b, d, g, j, w, and y say "the letter X" in the lesson that uses them alone. Alone, qu is one spoken item, "the letter Q", and two keys, in L32 and R08. Inside a word, those letters are not the letter name. p, c, and k are not letter names.
- wh is spoken as [w]. L30 teaches it as W then H. A line that is only wh appears in L30, the lesson that teaches it. No other file has a line that is only wh.
- Taught digraphs sh, th, ch, ee, wh, oo, aw, ou, ow, and ng are marked as two keys and one sound when a typed word uses them after that lesson. qu inside queen, quick, quiz, and the other qu words is unmarked on purpose: L32 marks ee in queen and leaves qu as part of the word, and the locked check is that q inside queen is not "the letter Q".
- L35 oo text is "[short oo]" and the file is `35-short-oo.mp3`. L36 oo text is "[long oo]". No long-oo word is typed in L35, and no book-oo word is typed in L36.
- Practice lines in L10 and in every file with 10 or more letters are 24 to 36 keys.
- Every review has `father: null`, adds no new letter, and its picture stages are sounds already taught.
- Every file has two picture stages, each with at least one Enter and not all Enter. L35 uses middle twice because short oo does not end those words. Picture answers match the place check in `test/places.mjs`. No answer was changed.
- L20 still says "For the O key, use your right ring finger." and still types "jot".
- L13 father is "For the R key, use your left pointer finger."
- L32 father is "For qu, type Q then U."
- L37 father is "For aw, type A then W."
