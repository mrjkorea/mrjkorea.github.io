# Art fixes

Replacements for two live stills. The live files under `operation-override/` are unchanged. The media map reads `fixes.json` and swaps the old URL for the file in this folder.

**None of this art is accepted.** Jay has not seen it. Do not mark it accepted.

## Cuba car colour

The script does not name a colour. The close-up and the wider shots of the same car did not match.

| | File | What it shows |
| --- | --- | --- |
| Before | `../operation-override/assets/26-cuba/history-3.webp` | Close-up of the round front of a 1950s car. The body is pale cream in the sun and grey-blue in the shadow. |
| After | `art-fixes/26-cuba-history-3.webp` | The same still, 1280×720. The body is recolored to the turquoise of the car in `greeting.webp` and `history-2.webp`. |

Left as they were: the cream headlight lens, the chrome ring and bar, the cobblestones, and the brush texture. A small cream patch remains on the upper-left of the nose, where the fender meets the street. Those pixels are the same colour as the stones, so painting them also painted the street. That patch was left.

Checked and not replaced, because the car there is already turquoise: `26-cuba/greeting.webp`, `26-cuba/history-2.webp`. No car in `arrival.webp`, `friend.webp`, `key-won.webp`, `history-1.webp`, or `history-4.webp`. The game-try start stills (`stills/26-cuba/arrival-start.webp`, `stills/26-cuba/key-won-start.webp`) show the balloon and the ship, not a car. `assets/stages/L26-cuba.webp` also has a pink car and a white car. Those were not used as the target, because the other story stills of this car agree on turquoise.

## Freeport empty dock

`history-3` is the empty one. The scene note asks for wooden dock boards, ropes, and posts. The picture had those and no boat.

| | File | What it shows |
| --- | --- | --- |
| Before | `../operation-override/assets/15-freeport/history-3.webp` | Dock boards, three posts, ropes, open water. No boat. |
| After | `art-fixes/15-freeport-history-3.webp` | The same still, 1280×720. A wooden rowboat with oars sits in the water between the middle post and the right post, with a soft reflection. |

Checked and not replaced, because a boat or a ship is already there: `history-1.webp` (two boats), `history-2.webp` (a dugout canoe on the sand, which is what that scene note asks for), `history-4.webp` (a ship and workers), `greeting.webp`, and `arrival.webp`. The game-try start stills for Freeport are the balloon arrival and the magnet pull. They are not the dock close-up.

## Nigeria hands

Not a clear bug. No file was published.

Opened `12-nigeria/friend.webp`, `greeting.webp`, `arrival.webp`, `key-won.webp`, `history-1.webp` through `history-4.webp`, and the game-try stills `stills/12-nigeria/arrival-start.webp` and `key-won-start.webp`.

Ngozi's cheek in `friend.webp` is about RGB 183, 116, 68. The waving hand, measured as a connected region, is about 176, 123, 78 at the seed and still brown across the palm. The notebook hand matches the face. Greeting hands are warm brown. The bronze caster in `history-2.webp` has hands that match his face. The hands shaping the wax head in `history-3.webp` are warm brown, including the highlights. `history-1.webp` has no people. The figures in `history-4.webp` are too small to show a separate hand colour. The game-try key-won still does not show Ngozi.

A trial recolor of the friend portrait moved the hand by only a few RGB points and still read as the same brown. It was discarded.

## L37 awful and awkward

Not painted. The lessons-data note says not to.

`oo-game-try/lessons/data-tests/README.md` (on main, section "ART-NEEDED") says no painting is requested for awful or awkward, and that no other single-object aw-begin word is waiting on a picture. L37 in `oo-game-try/lessons/data/L37.json` does not contain those words. Pictures begin uses awl and awning. Those files already exist: `oo-lessons-try/pictures/awl.webp` and `oo-lessons-try/pictures/awning.webp`. `oo-lessons-try/STILL-NEED-ART.txt` says the awful and awkward slots were removed because they are not one clear object, and that kite and bed took those slots.

There is no `awful.webp` and no `awkward.webp`. Harper has `awful.mp3` and `awkward.mp3`, and the lessons-data note says those recordings are unused.

## fixes.json

```json
{
  "../operation-override/assets/26-cuba/history-3.webp": "art-fixes/26-cuba-history-3.webp",
  "../operation-override/assets/15-freeport/history-3.webp": "art-fixes/15-freeport-history-3.webp"
}
```

`oo-game-try/content/media/build-clips.mjs` reads a flat object whose keys start with `../`. From `oo-game-try/index.html`, `art-fixes/<file>.webp` is this folder. This folder does not rewrite `clips.json` or `stills.json`. That rebuild belongs to the media-map files.

Check with:

```
node oo-game-try/art-fixes/check.mjs
```
