# Operation Override lessons (test)

This folder is a test. It does not change the live game. Open it from the site root so the Oslo sounds and the country stages can load.

Phonetic recordings used here (short o, sh, f, t, h, s, n, r) are by margo_heston, Freesound, English Phonemes, 2013, CC BY-NC 4.0. They are fine on this test. They are not cleared for the finished game.

## How to open and play

1. From the repository root, serve the site (`python3 -m http.server`).
2. Open `oo-lessons-try/index.html`.
3. **Play Lesson 20** is the approved Oslo lesson. Tap **Start the lesson**. That tap starts the quiet Oslo chip tune and the father. He says, "For the O key, use your right ring finger." The keyboard is on screen and a holographic hand types O. Then the keyboard hides. There is no timer.
4. Five stages play in order: Meet the key, Practice, Pictures begin, Pictures middle, Challenge. A wrong key in Meet the key sends the boy back to the start of that stage. In Practice and Challenge a wrong key is not accepted, the drone teases, and the right key lights on the keyboard. Pictures use a large picture and the keys o and Enter. Click the picture to hear the word. You never type the word. Enter means the word does not have the sound. Space is spoken once, as the prompt.
5. At the end of each stage the boy walks all the way to the drone. The next stage puts him back on the left. The stage name stays up for 1.6 seconds.
6. **Play the review cinematic** runs the review film without typing: the drone zaps the boy, he goes inside, the inside stage shows, the drone explodes, the boy pops out, and the drone puts itself back together. Each beat has its own picture motion and its own sound.
7. **Play Review 5** is the real review after Lesson 20. There is no father line and no new key. After the zap, the five stages play inside the drone. When Challenge is finished, the explode, pop-out, and reassemble play.
8. **Play in order** walks L01, L02, L03, L04, R01, L05 … L40, R10. Every one of those files is in `data/` now. A missing file would show a clear not-ready page.

On a phone, tap the lit letter, or tap o or Enter on the picture stages. Music on / Music off is on the stage list after the lesson has started.

## Teacher

Students play one lesson at a time. They finish Meet, Practice, Pictures A, Pictures B, and Challenge in that order. They cannot tap a later part. After a part is finished they can play an earlier part of that same lesson again. The next lesson, including a review, stays closed until a teacher checks the one they just finished. Play the review cinematic stays closed until Review 5 is open. A teacher can open it sooner.

Tap **Teacher**, type the password `MRJ43`, and tap **Go**. The password is case-sensitive. Spaces at the ends are ignored. A wrong password does not open the tools. Students do not see Skip, Check, or Do again. The teacher tools stay on only while this tab is open. Closing the tab turns them off. Finished lessons, checks, and how far the student got stay saved.

**Skip this part** moves to the next part. **Go to** opens any lesson. **Do again** clears that lesson so the student has to do it from the start, and the lessons after it close until the teacher checks it again. **Check** is for a finished lesson. That opens the next one. **Teacher off** hides the tools.

## What is in this folder

- `play.html` is the player. It follows the approved Oslo page. Lesson 20 uses the Oslo stage, the Oslo tune, and the Oslo recordings.
- `data/L01.json` through `data/L40.json` and `data/R01.json` through `data/R10.json` are the lessons. `data/L20.json` is the locked Oslo lesson, byte for byte, including the painted otter, cat, on, and dog pictures.
- `data/SAMPLE.json` and `data/schema.json` still show the file shape. The index lists L01–L40 and R01–R10. A missing file is "not ready", not a broken page.
- Country stages are the live game's stills and loops (`operation-override/assets/stages/`). They are not copied and they are not edited. Each letter lesson uses its own quiet original chip tune from `catalog.js`. These are short loops on scales, not real songs. Reviews use a low inside-drone pulse.
- Boy, drone, and father sprites, and the shared tease / upset / happy lines, are reused from `oslo-try/`. New father lines, Harper words, and phonetic files are requested from this folder first (`voice/`, `harper/`, `sounds/`). The player uses the same path under `oslo-try/` only when the test file is not there. Do not add new recordings to `oslo-try/`. This folder does not call Fish.

## Pictures

ox, fish, sun, octopus, rock, sock, pot, and hat are this game's own pictures from the Oslo try.

otter, cat, dog, and on were placeholder drawings. They are now large paintings in the same soft storybook style, made for this test. They are not Read, Write and Type art. They were not in the live game's object set, so a finished object file can replace `pictures/otter.webp`, `pictures/cat.webp`, `pictures/dog.webp`, and `pictures/on.webp` later. The lesson data does not mark them as placeholders.

Other picture words use `../operation-override/assets/objects/` when that file exists, or `../oslo-try/pictures/` for the Oslo set. Rainbow uses `L13-rainbow.webp`. Watermelon uses `L29-watermelon.webp`. Both were opened and they show those things. 80 accepted stills in `pictures/` are now used, with `placeholder` set to false. Those 80 include thermos, unicycle, cobweb, and projector, which replaced thunder, unit, homework, and enjoy. Doubtful picture words were taken out and not kept as a maybe. Where an honest word with a picture and a clear Harper recording was free, it took the slot: L13 and R04 begin ring is now raft, L39 end ring is now swing, and L21 middle bone is now nose. Where no honest word was free, the slot is now a picture without that sound, and the answer is Enter: L24 begin udder is now fish, L38 end prow is now kite, L37 begin awful and awkward are now kite and bed, L21 begin ogre is now kite, L28 end tub is now fish, and L32 begin quill is now fish. L37 begin has two yes pictures, awl and awning. No picture slot is a placeholder or missing. `STILL-NEED-ART.txt` says so.

## Review film

The film plays with this game's boy and drone sprites plus `review/inside-drone.webp`, an original painted inside of the drone (wooden floor, round windows, a furnace heart). It is not a Capcom stage and not Read, Write and Type art. Sounds for zap, transfer, inside, explode, pop, and reassemble are original WebAudio noises in the page. No extra audio files are required for the film.

A filmed SuperGrok upgrade could replace the staged motion later. The page does not need those files:

- `review/zap-transfer.mp4` — this game's drone zaps the boy and pulls him in
- `review/explode-pop.mp4` — the shell bursts and the boy pops out
- `review/rebuild.mp4` — the drone puts itself back together

## Lines you can read

`curriculum.md` writes the Lesson 20 lines and the sample review in plain English.
