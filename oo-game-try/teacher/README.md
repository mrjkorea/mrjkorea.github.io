# Teacher mode

One teacher control for the whole test game. Students finish one letter, then wait. The next letter, including a review, stays closed until a teacher checks the one they just finished. There is no timer.

The password is `MRJ43`. It is case-sensitive. Spaces at the ends are ignored. A wrong password does not open the tools. The tools stay on only in this tab (`sessionStorage`). Closing the tab turns them off. Finished letters and checks stay in `localStorage` under `oo-game-try-progress-v1` (`version`, `finished`, `checked`, `doneIds`, `partReached`, `cursor`). `doneIds` is the list of finished lesson ids, which is the list the map reads for blank keycaps. Story parts are stored as `partReached`, so they do not collide with the lesson player's stage indexes. The password is never saved.

## Mount

The lesson player (`oo-game-try/lessons/boot.mjs`) and the story shell import this file and call `open()` with no password. That shows the password panel on `document.body`, so it stays put when those pages redraw their own screen. `source` is `oo-game-try-teacher`, which tells the shell not to use its stand-in.

A page can also mount the button itself:

```html
<script type="module" src="../teacher/teacher.js"></script>
<script type="module">
  window.OOTeacher.mount(document.body);
</script>
```

From a module:

```js
import "../teacher/teacher.js";
window.OOTeacher.mount(document.body);
```

`window.OOTeacher` is:

- `isOn()` — true only while the tools are on in this tab
- `open()` — shows the password panel and returns whether the tools are already on. The lesson player and the shell call it this way
- `open(password)` — turns the tools on when the password matches. Returns false for a wrong password and shows the panel
- `off()` — hides the tools in this tab
- `canOpen(id)` — whether this person may enter that letter. A teacher may open any of them
- `openForStudent(id)` — the same gate with the tools ignored, so a menu can keep showing Not yet while the teacher is signed in
- `markChecked(id)` — teacher records that letter as finished and checked. That opens the next one. Returns false if the tools are off. The lesson player's Check button calls this.
- `doAgain(id)` — teacher clears that letter. The student starts it over, and every later letter closes until this one is checked again
- `skip(id)` — teacher skips the part on screen and moves to the next part. On the last part, the letter is finished
- `mount(host)` — the floating Teacher button and panel

The panel buttons are **Skip this part**, **Go to**, **Do again**, **Check**, and **Teacher off**. Students do not see those buttons.

## What the shell and the player call

`id` may be `L01`, `L1`, `01-france`, `france`, `R01`, `opening`, or `ending`.

Order is opening, then L01 L02 L03 L04 R01, and the same pattern through L40 R10, then ending. Opening is always open. Ending opens after R10 is checked. L01 does not wait for a check of the opening.

Inside a letter the parts go: balloon flight, arrival, greeting, the key, history, Meet the key, Practice, Pictures A, Pictures B, Challenge, key won. A review is the review film, then those five stages. Students can finish only the part they are on. They can play an earlier part again. They cannot jump ahead.

- `setCursor(id, part)` when the story or the lesson shows a part
- `completePart(id, part)` when the student finishes that part
- `markFinished(id)` when the letter is done, if the last part was not already completed here
- `partOpen(id, part)` before showing a later part
- `goTo(id, part)` is the teacher jump. It does not check the letters in between

A lesson page in an iframe can post `{type:"oo-lesson-done", id:"L01"}`. This module marks that letter finished. The next letter still waits for Check.

Listen for `oo-teacher` on `window`, or for `postMessage` with `type: "oo-teacher"` when the panel is inside the lesson frame:

```js
window.addEventListener("oo-teacher", function (event) {
  const detail = event.detail;
  // detail.action is on, off, skip, goto, check, again, part, finished, or sync
  // detail.id, detail.part, detail.finished, detail.nextId
});
```

`skip` and `goto` tell the shell which part to show. This module does not play the film.

## Words

Button and note text comes from `../content/locale/<lang>.ui.json`, keys `teacher.*`. English in this folder is used when that file is missing, the key is missing, or the fetch fails. `?lang=ko` (and the other 14 languages) selects the file. Arabic lays the panel out right to left. Typed English in the lessons stays English. Place names stay the names from the story.

## Preview

Open `oo-game-try/teacher/index.html` from the site root. The button on that page is the real control. The list under it is the real gate, so a locked letter reads Not yet until Check.

```
node oo-game-try/teacher/test/teacher.test.mjs
```

## Not in this folder yet

`oo-game-try/content/locale/*.ui.json` is owned by the translations work. Those files use `ui.teacher.button`, `ui.teacher.password`, and `ui.teacher.wrong`. This folder reads those, and it reads `teacher.*` when that key is present. Every other `teacher.*` string (Skip this part, Go to, Do again, Check, and the notes) falls back to English. `teacher.*` keys are NOT FOUND in the locale files. This folder does not write those files.
