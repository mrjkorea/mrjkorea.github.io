# Operation Override — test game

This is a **test**, not the finished game. Films and voices are not final. Phonetic sounds are CC BY-NC, for this test only.

Open `index.html` (on GitHub Pages: `https://mrjkorea.github.io/oo-game-try/`). Tap **Start** once so the browser will play sound. **Sound** in the corner turns music and voice on or off.

The page is English until you pick another language. Arabic captions and buttons use right-to-left layout. Words the student types stay English, left to right. The title stays "Operation Override".

## What you play

Opening, then each place in order, then the ending.

For a place: balloon flight, the drone steals the keycap, the friend greets you, the friend names the letter, a short history, the lesson, then Dad's magnet pulls the keycap back. A review comes after every fourth lesson (after L04, L08, … L40). The ending is the v2 film. The voices start at the times in that film. Before the station falls, the boy types SUDO OVERRIDE SHUT DOWN ALL ROGUE AI NETWORKS NOW. A wrong letter waits. There is no clock. The page for that ending is `ending/`, which opens the game on the ending.

Travel is Dad's red and cream balloon. If `map/map.js` is missing, the page draws the flight itself on the world map. The balloon picture is `operation-override-media/game-try/sprites/balloon-map.webp`.

Lessons and reviews open inside the page. The page asks for `lessons/play.html?id=L01&embed=1&lang=…`. Until that file exists, it uses `../oo-lessons-try/play.html` with the same query. The published player does not send a finished message. Leaving that player (its Index or All lessons link) counts as leaving the lesson. Finishing it (the stage marked all-clear) counts as done. The shell's own Back button during a lesson also leaves, and does not mark the lesson done.

## Pictures and sound

Films and stills come from `content/clips.json`. A film plays when that slot has a url. A null slot is a still only. The still stays up for the voice lines of that moment. If a key-won film is missing, or the film fails to load, the page shows the start still, Dad's magnet, and a blank keycap (the game draws the letter) moving to the magnet. The drone's hold is empty after that. An arrival without a film shows the arrival start still and the drone holding the keycap. Old `arrival.webp` and `key-won.webp` files are not used.

Captions come from `content/script/en.csv` and `content/locale/<lang>.json`. Voice files come from `content/voice-map.json`, then `../operation-override/assets/audio/…`. A missing voice file does not use the browser's own speech. The caption stays up long enough to read, and the mouth does not move. A moving mouth only happens while a real voice file is playing, and only after the person is on screen.

Paths in those content files that start with `../operation-override-media/` are loaded from `https://mrjkorea.github.io/operation-override-media/`. Paths under `../operation-override/assets/` stay on this site.

## Teacher

If `teacher/teacher.js` is present, the page uses it. Students go in order. The next place stays closed until the teacher checks the one before it. The teacher can skip or do a part again.

If that file is missing, a stand-in lets the next part open as soon as the previous one is finished. The same password, MRJ43, opens the stand-in tools. Progress for the story is `oo-game-try-story-v1`. The teacher key is `oo-game-try-progress-v1`.

## How this folder is split

This page and `game/` are the story shell. Other folders here (`content/`, `lessons/`, `teacher/`, `map/`, and the rest) belong to other work. The shell only reads them. See `BUILD-NOTES.md` to rebuild the page or to point a moment at a new film.
