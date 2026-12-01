# Study World refresh — plan (2026-12-01)

1. Speed: stop loading Chart.js in `<head>`; `app.js` loads it only when `#scores` opens, then calls `MyScores.show` unchanged.
2. Speed: drop the `preview-assets/mrj-theme.css` link (its two webfont @imports block first paint); copy its sign-in-gate rules into `style.css` with system fonts.
3. Speed: remove the drifting blurred `.sky` clouds; give every tile image width/height, `loading="lazy"` below the fold, `decoding="async"`.
4. Look: rewrite `style.css` as one system — calm light background, deep indigo accent, the existing green/blue/red level colours, one type scale (system rounded font, no webfont), flat cards with a soft shadow.
5. Layout bug: course grid uses `auto-fill/minmax`, so nothing overflows at 390 px; `body` keeps `overflow-x:hidden` as a guard.
6. Navigation: one sticky title bar on every inner page — one big Back button plus a "where am I" line (Course · Level · Unit/Day). No second back control anywhere.
7. Home: a "Continue" card when the student has a last place (same data `#conversation` already reads). Levels: the level the student is inside is marked "You are here".
8. Path page: a unit ladder above the trail (Unit 1 … Final) showing done / current / later; tapping a unit scrolls the trail to it. The trail is sized to the screen width so it fits a 10-inch iPad without sideways scrolling.
9. Modal: cleaner card, Esc closes it, same ids (`#go`, `#cl`, `#y`, `#n`, `#tch-skip`) and same close/redraw logic. Teacher button really hidden until signed in (`[hidden]` wins).
10. Motion 120–200 ms only, all of it off under `prefers-reduced-motion`. Untouched: routes, ids, courses.json, news.json, progress/scores/placement files, step ids, URLs, pass logic.
