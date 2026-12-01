# Study World refresh — notes (2026-12-01, branch design/refresh-20261201)

Not pushed, not merged, not deployed. Jay approves first.

## Files changed
- `style.css` — rewritten as one system (tokens, type scale, cards, title bar, ladder, trail, modal, news, scores, placement, Teacher corner, sign-in gate, print).
- `app.js` — `tile()`, `home()` (+ `resumeCard()`), `back()`, `levelTile()`, `levels()`, `pathMap()` (+ `mapW()` and a resize redraw), `stepCard()` markup, `news()` thumbnails and title bar, `route()` (scroll to top, Chart.js on demand for `#scores`), Escape closes the step card.
- `index.html` — removed `preview-assets/mrj-theme.css` (two webfont @imports), the head Chart.js tag and the `.sky` cloud layer; logo image sized; cache stamps bumped.
- `brief-refresh-plan.md`, `refresh-notes.md` — new.
- Untouched: routes, ids/hooks, `courses.json`, `news.json`, `progress.js`, `scores.js`, `mrj-scores.js`, `tabicons.js`, `preview-stub.js`, `placement/*`, `day1/data/*`, `middle-school/topics.json`, `dayUrl()`, `examUrl()`, every video URL, every image file.

## What changed for a student
- Calm light background, one indigo accent, the same green / blue / red level colours, system rounded font (SF Pro Rounded on iPad), flat cards.
- Every inner page has one sticky title bar: a big Back button plus "Conversation / Basic A" and "Now: Unit 2 · Day 2". No second back control.
- Home starts with a "Keep going — Basic A · Unit 2 · Day 2 ▶ Continue" card when the student has a last place.
- Levels grouped Basic / Int 3 / Int 2 / Band review; the level the student is in is marked "★ You are here"; each tile shows a done bar and "6 / 62 done".
- Path: a unit ladder (Unit 1 … Midterm 1 … Final) with done ✓ and current ★; tapping a unit scrolls the trail to it. The trail now fits the screen (no sideways scrolling on iPad landscape or portrait, 2 per row on a phone) and refits on rotation. Same trail, same order, same nodes.
- Step card: "✖ Close" instead of a bare ✖, Esc closes it, same ids and same close/redraw logic.
- Motion is 160 ms hover/press/open only; the endless bobbing and glowing on the current step is gone; everything is off under prefers-reduced-motion.

## Measured, before (main 4022a80) vs after, #home at 1180x820, fresh browser each run
| | before | after |
|---|---|---|
| CSS loaded by the page | 47,965 B (style.css 23,339 + mrj-theme.css 24,626) + 2 font CSS from CDNs | 23,163 B (style.css only) |
| app.js / index.html | 19,209 / 2,489 B | 22,506 / 2,316 B |
| Requests on #home | 35 (4 to outside servers) | 30 (0 to outside servers) |
| Transferred | 336 KB | 255 KB |
| First contentful paint, local | 284–532 ms | 60 ms |
| Home content drawn, local | 250–499 ms | 26 ms |
| First contentful paint, throttled 9 Mbit/85 ms | 612–620 ms | 392–400 ms |
| Home content drawn, throttled | 668–683 ms | 475–485 ms |
| Layout shift (CLS) | 0 | 0 |

Jay's own baseline (1,368 ms FCP, 50 requests) was taken with the outside font and Chart.js servers slower than in my runs; the after page no longer calls those servers on #home at all.

## Checks run
- Every route at 1180x820 and 390x844: home, levels, Basic A, Int 2 C, Basic Review, news, scores, placement, step card, conversation continue. No element past the right edge (the old 390 grid and Study links row overflowed). Every clickable element is at least 48x48 at 390 wide.
- Console: no errors from the site. One 501 appears only on `#scores` in local preview: `scores.js` posts to the stub's empty server address; same on main, not on live.
- Sign in (stub) → "👤 stu1"; Teacher button hidden when signed out (it used to show, because `.btn3d` overrode `hidden`), shown when signed in; wrong PIN refused; PIN unlock → "🔓 Teacher"; sign out hides it again. "Mark passed (skip)" only renders for Coming-soon steps after unlock; no level has a Coming-soon step today, so that branch could not be shown (code unchanged).
- Chart.js not requested on #home; loaded on #scores and the charts draw. Print of My scores keeps the page (the old print CSS hid all of `main`).
- All 750 steps in 12 courses: id, kind, URL and pass-counting identical on main and the branch.
- `git diff --stat main -- courses.json news.json progress.js scores.js` is empty (after fast-forwarding the stale local `main` ref to origin/main).

## Not done / for Jay
- The shared sign-in gate restyle can only be seen on the live site; its rules were copied from mrj-theme.css with the system font instead of the webfonts.
- `placement/*` and `scores.js` still draw their own "⬅ Back" bars; the new CSS styles them like the rest.
