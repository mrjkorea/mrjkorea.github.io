# Operation Override booklet

A printable A4 booklet for the 40 countries. Colour is fine. It is meant to be looked at, with a short handwriting line for the day's letter.

1. Cover. The game's red-and-cream balloon (father and boy in the basket) and blank gold keycaps, drawn with black outlines so the page stays clear in grayscale. The words are the title, "A typing adventure around the world", and a line for the student's name.
2. Contents. Every lesson with its country, friend, letter, and page. A review line follows every four lessons. Those reviews are played in the game. They are not extra country pages.
3. One page for each country, in lesson order.
   - The friend's picture, `friend.webp` from that place
   - The history lines that friend speaks in `content/script/en.csv`
   - The capital written three times and the small letter three times, on four-line guides. The first of each three is a dotted trace. Nothing else is for copying
   - Up to five real English words from that lesson's word list and picture words. A repeated-letter fragment such as `fff` is left out. If a lesson has fewer than five real words, the country name and the friend's name fill the line, still stopping at five

`oo-worksheets-DRAFT.pdf` is the older 40-page draft. It stays in this folder. The booklet is `operation-override-booklet.pdf`.

## Rebuild

From this folder:

```bash
node build.mjs
node build.mjs --pdf
node --test test/worksheet.test.mjs
```

`build.mjs` reads `../lessons/data/L01.json` through `L40.json`, and the history script at `../content/script/en.csv`. Friend pictures come from `operation-override/assets/<place>/friend.webp`. The balloon picture is `art/balloon-map.webp`, the game sprite from the media site. Words are checked against `data/words_alpha.txt.gz` (the public-domain English word list published with [dwyl/english-words](https://github.com/dwyl/english-words)).

Headless Chrome writes the PDF. It is kept only when it is 42 pages and under 25 MB. The same PDF is copied to `operation-override/worksheet/`.

A missing lesson, history line, or friend picture stops the build with `NOT FOUND`. No history line is invented. Words that were in a lesson list and were not real dictionary words are printed as `dropped`.
