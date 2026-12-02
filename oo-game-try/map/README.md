# Map — balloon travel

The world map between countries. Dad and the boy ride in the red and cream balloon. The drone flies ahead. Pins that are already won show a blank keyboard keycap. There is no timer and no walking.

The story shell should give the host a height (`100%` or `100dvh`) and call:

```js
import { flyTo } from "./map/map.js";

const reason = await flyTo(host, "home", "L01", {
  visited: [],
  lang: "en",
  dir: "ltr",
  names: {},
  text: {
    title: "Off to Paris, France",
    subtitle: "Dad and the boy ride in the balloon. The drone flies ahead.",
    continue: "We're here",
    leave: "Leave",
    home: "Home",
    notFound: "NOT FOUND",
  },
});
// reason is "done" or "leave"
```

`flyTo` replaces the host's children, then removes them when the promise settles. A second call on the same host resolves the first flight with `"leave"`.

## Ids

`fromId` and `toId` are `"home"` or `"L01"`…`"L40"` (`"1"` and `"l1"` are accepted). The opening flight, after the opening and before France, is `flyTo(host, "home", "L01")`.

Home is not in `map-pins.json`. The spot is the engine file `content/map-spots.json` at commit `377e03d`: **18% across, 42% down** on the 1280×720 map.

## What the player does

Enter, Space, a tap on the map, or **We're here** resolves `"done"`. **Leave** or Escape resolves `"leave"`. The balloon moves along an arc while they watch. Landing the picture does not continue the game. Speed never matters.

`opts.reducedMotion: true`, or the `prefers-reduced-motion` setting, puts the balloon at the destination with the still map and no bobbing. The same tap still continues.

## Stamps

`opts.visited` is the list of lesson ids that show a blank keycap. Pass `[]` for the first flight. If `visited` is omitted, the map reads `localStorage` key `oo-game-try-progress-v1` and uses an array, or `doneIds`, `visited`, or `stamps` inside that JSON.

## Pictures

| Piece | URL |
| --- | --- |
| Map still | `../../operation-override/assets/map/world-map.webp` |
| Pins | `../../operation-override/assets/map/map-pins.json` |
| Drone | `../../operation-override/assets/sprites/drone-stage-hover.webp` |
| Balloon | `../../operation-override-media/game-try/sprites/balloon-map.webp`, then the same file on `https://mrjkorea.github.io` |
| Moving map | `../../operation-override-media/game-try/map/world-map-loop.mp4`, then the same file on `https://mrjkorea.github.io` |

The loop is 1280×720, the same drawing as the still. It plays only when motion is allowed and the file loads. Otherwise the still stays. If the balloon picture fails, a red and cream balloon is drawn in CSS. `pins-fallback.js` is a copy of the pin file for when that fetch fails.

## Demo and test

From the repo root, with a static server:

```bash
python3 -m http.server 8765
```

Open `http://127.0.0.1:8765/oo-game-try/map/demo.html`.

```bash
node --test oo-game-try/map/test/fly.test.mjs
```

`flyTo` resolves `"done"` when the continue control is activated.
