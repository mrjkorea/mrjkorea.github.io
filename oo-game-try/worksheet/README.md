# Operation Override booklet

A printable A4 booklet for the 40 countries. Colour is fine. It is meant to be looked at, with a short handwriting line for the day's letter.

1. Cover. The game's red-and-cream balloon (father and boy in the basket) and blank gold keycaps, drawn with black outlines so the page stays clear in grayscale. The words are the title, "A typing adventure around the world", and a line for the student's name.
2. Contents. Every lesson with its country, friend, letter, and page. A review line follows every four lessons. Those reviews are played in the game. They are not extra country pages.
3. One page for each country, in lesson order. Drawn so it stays clear in black and white.
   - A small picture of the friend, with the friend's name beside it
   - The history lines that friend speaks in `content/script/en.csv`, and one history still from the game (`history-2`, the picture made for those lines)
   - The capital written three times and the small letter three times, on four-line guides. The first of each three is a dotted trace. Nothing else is for copying
   - Six small line drawings: three words that begin with the lesson sound, and three that have it at the end or in the middle. Short oo, long oo, ng, and x do not begin common English words, so those pages use the middle and the end
   - Five words to sound out, with no pictures. They use only letters taught up to and including this lesson. The first lessons fill the line with made-up words. Once five real words exist, only real words are used

`oo-worksheets-DRAFT.pdf` is the older 40-page draft. It stays in this folder. The booklet is `operation-override-booklet.pdf`.

## Rebuild

From this folder:

```bash
node build.mjs
node build.mjs --pdf
node --test test/worksheet.test.mjs
```

`build.mjs` reads `../lessons/data/L01.json` through `L40.json`, and the history script at `../content/script/en.csv`. Friend pictures come from `operation-override/assets/<place>/friend.webp`. Each history picture is `art/history/<place>.jpg`, made from that place's `history-2.webp`. The balloon picture is `art/balloon-map.webp`. Real words are the ones that are both in `data/words_alpha.txt.gz` and in `data/words_common.txt` (a common-word list), and that follow the letters taught so far.

Headless Chrome writes the PDF. It is kept only when it is 42 pages and under 25 MB. The same PDF is copied to `operation-override/worksheet/`.

A missing lesson, history line, or friend picture stops the build with `NOT FOUND`. No history line is invented. Words that were in a lesson list and were not real dictionary words are printed as `dropped`.
