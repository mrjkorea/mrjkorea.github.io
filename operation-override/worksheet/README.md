# Draft worksheets

Printable A4 pages for the 40 letter lessons. Every page is marked **DRAFT**. Jay has not approved the typed lines yet.

One page per lesson, grayscale, in lesson order:

- Country and friend, from the lesson title
- The day's letter: a big capital and a small lowercase, each traced three times
- Practice lines and Challenge lines, exactly the lines the student typed that day
- Three teacher questions. Each one points only at those typed lines
- A teacher signature line

Pictures are not on these pages. Nothing here is copied from Read Write and Type.

## Rebuild

From this folder:

```bash
node build.mjs
node build.mjs --pdf
node --test test/worksheet.test.mjs
```

`build.mjs` reads `../lessons/data/L01.json` through `L40.json`. If a file is not there yet, it reads `../../oo-lessons-try/data/` instead. Keys are taken with the lesson engine (`../lessons/engine.js`, else `../../oo-lessons-try/engine.js`), so a line matches what the student typed. Shift is shown as a capital letter. A space key is a space. Period and `?` stay as those keys.

`index.html` is the print page. The browser prints one letter per page (`@page` A4). `oo-worksheets-DRAFT.pdf` is the same 40 pages, kept only when it is under 10 MB.

## Letter check

Practice lines, Challenge lines, the traced letters, and the words quoted in the teacher questions may use only letters that lesson has already taught (`allowedLetters` in the lesson file). Space is allowed from L01. A period is allowed from L13. Shift and `?` are allowed from L37.

The words DRAFT, the country, the friend's name, the sound name, and the teacher question sentences are labels for the adult. They are not lines the student types. The test checks the typed lines and the traced letters.

## Not on the page

Meet the key, the picture stages, and reviews are not worksheets. A missing lesson file stops the build with `NOT FOUND`. No lesson line is invented.
