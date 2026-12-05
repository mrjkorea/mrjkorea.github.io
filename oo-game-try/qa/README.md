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

`node run.mjs` checks a scratch checkout of `origin/main`. `--merge-open` also merges every open `cursor/oo-game-try-*` branch except this one. Those merges stay on disk. Nothing is pushed.

The browser checks use headless Chrome (the installed Google Chrome when it is present, so H.264 films decode) against `http://127.0.0.1/<port>/oo-game-try/` and against `https://mrjkorea.github.io/oo-game-try/`. `clips.json` must have no empty film slots. Every film and voice URL in `clips.json` and `voice-map.json` must return 200, including the three review films and `balloon-map.webp` / `world-map-loop.mp4`. France's arrival film plays with no spoken lines. The greeting film shows the hello immediately, the snatch at 3 seconds, and the next line at 5 seconds.

Lesson pictures and Harper mp3s are requested with `oo-game-try/lessons/player.js` `assetUrl`, from the lessons page. L20 is only read. Its md5 must stay `795f7756ebd00672623cd597b84ac5eb`.

The story shell calls `map/map.js` `flyTo` between places. The shell, the map, and the teacher share `localStorage` key `oo-game-try-progress-v1`. With the lock off, finishing a place opens the next one. The ending types `SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW` and shows no timer.

Arabic captions wrap Latin runs in U+2066 and U+2069. The lesson player has to strip those marks before it compares a caption with the keys a child types. `ui.final.timer` and `ui.final.timeout` may stay in the locale files. They must not be shown.

`REPORT.md` is rewritten on every run.
