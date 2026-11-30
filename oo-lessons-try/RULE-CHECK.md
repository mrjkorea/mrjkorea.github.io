# Rule check of the 50 lesson files

Checked `data/L01.json` through `data/L40.json` and `data/R01.json` through `data/R10.json` against the locked rules. Typed lines and father lines were not rewritten. Lesson 20 was not edited.

## Real problems

1. **L28 Practice types "bring" before ng is taught.** ng is two keys and one sound, and that lesson is L39. In L28 the word is in Practice line 5: "the big bug bit the bun. bring b". `bring` is in `words` with no digraph, so n and g are separate keys. n was learned at L12 and g at L25, so no unlearned key is used, but the sound in "bring" is ng.

2. **L34 types "zoo" before oo is taught.** Short oo (o then o, as in book) is L35. Long oo, the vowel in zoo, is L36. L34 Practice line 1 ("the zebra at the zoo"), Practice line 4 ("lazy zebra zoo"), Practice line 5 ("the zoo is big"), and Challenge ("zoo") all type `zoo`. The two o keys use the short-o sound. `zoo` is in `words` with no oo digraph.

3. **L37 picture "jaw" is a hippopotamus.** `L37-jaw.webp` shows a hippo with its mouth open. The jaw is not the subject. The file is already wired with `placeholder: false`. It was left as it is. No jaw picture exists to point at.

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
