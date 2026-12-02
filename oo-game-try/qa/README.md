# oo-game-try QA

End-to-end check for the test game. This folder does not change the live game, the lesson files, or any other agent's files.

```bash
cd oo-game-try/qa
npm install
npx playwright install chromium
node --test test/rules.test.mjs
node run.mjs --self-test
node run.mjs
```

`node run.mjs` builds a scratch checkout of `origin/main` and merges every open `cursor/oo-game-try-*` branch except this one. The merges stay on disk. Nothing is pushed.

The browser checks use headless Chromium against `http://127.0.0.1/<port>/oo-game-try/`. A 404 is allowed when `content/clips.json` lists that film slot as `null`. These are pending, not failures, until they land: `teacher/teacher.js`, the review films `lessons/review/zap-transfer.mp4`, `explode-pop.mp4`, and `rebuild.mp4`, and new greeting, friend, and voice files on `operation-override-media/game-try/`.

Lesson pictures and Harper mp3s are requested with `oo-game-try/lessons/player.js` `assetUrl`, from the lessons page. L20 is only read. Its md5 must stay `795f7756ebd00672623cd597b84ac5eb`.

The story shell should call `map/map.js` `flyTo` between places. The shell, the map, and the teacher stub should agree on `localStorage` key `oo-game-try-progress-v1`.

Arabic captions wrap Latin runs in U+2066 and U+2069. The lesson player has to strip those marks before it compares a caption with the keys a child types. `ui.final.timer` and `ui.final.timeout` may stay in the locale files. They must not be shown.

`REPORT.md` is rewritten on every run.
