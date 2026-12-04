# Operation Override booklet

A printable A4 booklet for the 40 countries, with a review page after every four lessons. There are two copies of the same pages: a color booklet and a black-and-white booklet. The black-and-white pages use strong black outlines and no color, so they stay clear on a grayscale printer.

1. Cover. The game's red-and-cream balloon (father and boy in the basket), the game's AI drone, and four gold keycaps lettered F, A, T, and C. The words are the title, "A typing adventure around the world", and a line for the student's name.
2. Contents. Every lesson with its country, friend, letter, and page. Each review is listed with its page, after the four lessons it reviews.
3. One page for each country, in lesson order.
   - A picture of the friend, with the friend's name beside it, and one history still
   - The history lines that friend speaks in `content/script/en.csv`. Under each English sentence is a blank line for the student to write that sentence in their own language
   - A square grid for the capital letter and a square grid for the small letter, ten squares in each row. The first square of each row is a dotted letter to trace
   - Six line drawings: three words that begin with the lesson sound, and three that have it at the end or in the middle. Short oo, long oo, ng, and x do not begin common English words, so those pages use the middle and the end
   - Five words to sound out, with no pictures. They use only letters taught up to and including this lesson. The first lessons fill the line with made-up words. Once five real words exist, only real words are used
4. One review page after lessons 4, 8, 12, 16, 20, 24, 28, 32, 36, and 40. It repeats those four lessons' sound pictures, writing grids, and five words. It leaves out the country facts.

`oo-worksheets-DRAFT.pdf` is the older 40-page draft. It stays in this folder. `operation-override-booklet-color.pdf` is the color booklet. `operation-override-booklet-grayscale.pdf` is the black-and-white booklet. `operation-override-booklet.pdf` is the same file as the color booklet, so older links still open it.

## Rebuild

From this folder:

```bash
node build.mjs
node build.mjs --pdf
node --test test/worksheet.test.mjs
```

`build.mjs` reads `../lessons/data/L01.json` through `L40.json`, the review files `R01.json` through `R10.json`, and the history script at `../content/script/en.csv`. Friend pictures come from `operation-override/assets/<place>/friend.webp`. Each history picture is `art/history/<place>.jpg`, made from that place's `history-2.webp`. The balloon picture is `art/balloon-map.webp`. The drone picture is `art/drone.webp`, the game's hover drone. Real words are the ones that are both in `data/words_alpha.txt.gz` and in `data/words_common.txt` (a common-word list), and that follow the letters taught so far.

Headless Chrome writes both PDFs. Each is kept only when it is 52 pages and under 25 MB. The same PDFs are copied to `operation-override/worksheet/`.

A missing lesson, history line, or friend picture stops the build with `NOT FOUND`. No history line is invented. Words that were in a lesson list and were not real dictionary words are printed as `dropped`.

## Note added 4 Dec 2026

The five words at the bottom of each lesson page must contain that lesson's letter. See `../../README.md` (how to edit and rebuild),
`../../WORD-CHANGES-2026-12-04.md`, and run `node audit.mjs`. Fonts are bundled in `fonts/`. If Chrome hangs printing, use `node build.mjs --pdf --playwright`.
