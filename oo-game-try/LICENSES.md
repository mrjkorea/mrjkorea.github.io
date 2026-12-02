# Licences for oo-game-try

Written 2 Dec 2026. This file lists every audio and art source this test game is built to load. A public licence is recorded only when a licence page was found. Where none was found, the line says **NOT FOUND**.

Phonetic clips live in `lessons/sounds/`. `node lessons/sounds/check.mjs` checks that set.

## Phonetic sounds that can stay in the finished game

Source: [Open Letter Sounds](https://github.com/purplecomputerorg/openlettersounds) by Purple Computer, voice `marin`, synthetic (OpenAI `gpt-audio-1.5`).

- Clips: `sounds/en-us/marin/{a..z}.wav` at commit `4f3263be3a961587d175f73b19553e3c07a016e5`
- Catalogue: [`sounds/en-us/marin/sounds.json`](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/sounds.json)
- Licence: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) — [`sounds/LICENSE`](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/LICENSE)
- Library page: https://purplecomputerorg.github.io/openlettersounds/

Every a–z entry in that `sounds.json` has `reviewed: true`. No clip in the file has `reviewed: false`. The files below use only those reviewed clips, converted to mono MP3 at 44100 Hz, 128 kb/s, under the file names the lesson player already uses. CC0 does not require credit. The credit is recorded here anyway.

| File | Sound | Clip | IPA | Keywords in sounds.json |
|---|---|---|---|---|
| `lessons/sounds/01-f.mp3` | f | [f.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/f.wav) | /f/ | fish, fan, fun |
| `lessons/sounds/02-short-a.mp3` | short a | [a.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/a.wav) | /æ/ | apple, cat, hat |
| `lessons/sounds/03-t.mp3` | t | [t.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/t.wav) | /t/ | top, ten, tub |
| `lessons/sounds/04-c.mp3` | hard c | [c.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/c.wav) | /k/ | cat, cup, cot |
| `lessons/sounds/05-j.mp3` | j | [j.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/j.wav) | /dʒ/ | jam, jet, jug |
| `lessons/sounds/06-h.mp3` | h | [h.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/h.wav) | /h/ | hat, hop, hen |
| `lessons/sounds/07-short-i.mp3` | short i | [i.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/i.wav) | /ɪ/ | itch, sit, pig |
| `lessons/sounds/08-s.mp3` | s | [s.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/s.wav) | /s/ | sun, sit, sock |
| `lessons/sounds/09-k.mp3` | k | [k.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/k.wav) | /k/ | kite, kid, kit |
| `lessons/sounds/11-d.mp3` | d | [d.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/d.wav) | /d/ | dog, dig, dad |
| `lessons/sounds/12-n.mp3` | n | [n.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/n.wav) | /n/ | nest, nap, nut |
| `lessons/sounds/13-r.mp3` | r | [r.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/r.wav) | /ɹ/ | red, run, rug |
| `lessons/sounds/14-short-e.mp3` | short e | [e.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/e.wav) | /ɛ/ | egg, bed, pet |
| `lessons/sounds/20-short-o.mp3` | short o | [o.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/o.wav) | /ɑ/ | octopus, hot, pot |
| `lessons/sounds/22-l.mp3` | l | [l.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/l.wav) | /l/ | lip, leg, lap |
| `lessons/sounds/23-p.mp3` | p | [p.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/p.wav) | /p/ | pig, pan, pot |
| `lessons/sounds/24-short-u.mp3` | short u | [u.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/u.wav) | /ʌ/ | up, cup, bus |
| `lessons/sounds/25-g.mp3` | hard g | [g.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/g.wav) | /ɡ/ | goat, gum, gap |
| `lessons/sounds/27-m.mp3` | m | [m.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/m.wav) | /m/ | moon, map, mug |
| `lessons/sounds/28-b.mp3` | b | [b.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/b.wav) | /b/ | ball, bat, bed |
| `lessons/sounds/29-w.mp3` | w | [w.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/w.wav) | /w/ | web, wet, wig |
| `lessons/sounds/31-v.mp3` | v | [v.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/v.wav) | /v/ | van, vet, vest |
| `lessons/sounds/32-qu.mp3` | qu | [q.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/q.wav) | /kw/ | queen, quick, quack |
| `lessons/sounds/33-y.mp3` | y | [y.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/y.wav) | /j/ | yes, yak, yum |
| `lessons/sounds/34-z.mp3` | z | [z.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/z.wav) | /z/ | zoo, zip, zap |
| `lessons/sounds/40-x.mp3` | x | [x.wav](https://github.com/purplecomputerorg/openlettersounds/blob/4f3263be3a961587d175f73b19553e3c07a016e5/sounds/en-us/marin/x.wav) | /ks/ | fox, box, six |

## Phonetic sounds that are test only — NOT CLEARED

These 15 files are byte copies of the current test clips. Recorder: margo_heston. Pack: [English Phonemes](https://freesound.org/people/margo_heston/packs/12249/), Freesound, 2 July 2013. Licence: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). **TEST ONLY.** Fine for this test. **NOT CLEARED** for the finished game.

Open Letter Sounds has no clip for these. A CC0, public-domain, or CC BY recording of the isolated sound was not found (see the search notes below). Each one is **cut from a Harper word on the Mac**. The Mac worker makes that recording. The Harper word already in `oo-lessons-try/harper/` is named so the cut has a source. Do not speak the letter name in place of the sound.

| File | Sound | Test source | Harper word to cut |
|---|---|---|---|
| `lessons/sounds/10-th.mp3` | voiceless th /θ/ | [Th.wav](https://freesound.org/people/margo_heston/sounds/193320/) “th” as in “thanks” | `harper/thumb.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/15-ee.mp3` | ee /i/ | [Ee.wav](https://freesound.org/people/margo_heston/sounds/193267/) long “e” | `harper/see.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/16-long-a.mp3` | long a /eɪ/ | [Ay.wav](https://freesound.org/people/margo_heston/sounds/193262/) long “a” | `harper/cake.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/17-long-i.mp3` | long i /aɪ/ | [Aye.wav](https://freesound.org/people/margo_heston/sounds/193269/) long “i” | `harper/kite.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/18-sh.mp3` | sh /ʃ/ | Shh.wav, “shh” as in “washboard”, same pack. Individual sound page: **NOT FOUND** | `harper/ship.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/19-ch.mp3` | ch /tʃ/ | [Ch.wav](https://freesound.org/people/margo_heston/sounds/193305/) “ch” as in Charlie | `harper/cheese.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/21-long-o.mp3` | long o /oʊ/ | [Ohh.wav](https://freesound.org/people/margo_heston/sounds/193285/) long “o” | `harper/bone.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/26-long-u.mp3` | long u /ju/ | [Ewe.wav](https://freesound.org/people/margo_heston/sounds/193271/) liquid “u” | `harper/use.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/30-wh.mp3` | wh /hw/ as in white | [Hw.wav](https://freesound.org/people/margo_heston/sounds/193311/) “hw” as in “white” | `harper/whale.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/35-short-oo.mp3` | short oo /ʊ/ | [oo.wav](https://freesound.org/people/margo_heston/sounds/193319/) “oo” as in “book” | `harper/book.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/36-long-oo.mp3` | long oo /u/ | [Ooo.wav](https://freesound.org/people/margo_heston/sounds/193309/) “ooo” as in “cool” | `harper/moon.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/37-aw.mp3` | aw /ɔ/ | [Au.wav](https://freesound.org/people/margo_heston/sounds/193306/) “au” as in “tall” | `harper/saw.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/38-ou.mp3` | ou /aʊ/ | [Oww.wav](https://freesound.org/people/margo_heston/sounds/193308/) “oww” as in “ouch” (same bytes as `38-ow.mp3`) | `harper/out.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/38-ow.mp3` | ow /aʊ/ | same Oww.wav as `38-ou.mp3` | `harper/cow.mp3` — cut from a Harper word on the Mac |
| `lessons/sounds/39-ng.mp3` | ng /ŋ/ | [Nng.wav](https://freesound.org/people/margo_heston/sounds/193310/) “ng” as in “sing” | `harper/sing.mp3` — cut from a Harper word on the Mac |

Per-file notes for the test copies are also in `oo-lessons-try/sounds/CREDITS.txt`. `18-sh.mp3` comes from `oslo-try/sounds/18-sh.mp3`. The other fourteen come from `oo-lessons-try/sounds/`.

## Sources checked and left unused

These were found while looking for the 15 sounds above. They are not in `lessons/sounds/`.

- Wikimedia Commons IPA recordings. The brief records them as CC BY-SA 3.0. That licence is outside CC0, public domain, and CC BY. Not used.
- [vocamax/ipa-audios](https://github.com/vocamax/ipa-audios) labels its American English clips CC BY 3.0 from YouTube channel “Elise Linh learn English”. The same README says the licence is “as labeled by the uploader, not confirmed”, `verified` stays false, and the consonant video looks like a compilation. Not used.
- [Freesound 842626, letters_phonemes by drummy](https://freesound.org/people/drummy/sounds/842626/) is Creative Commons 0, one 51-second file of “the letters of the alphabet plus various other phonemes”, with no segment list. The original file needs a Freesound login. Not cut, so a letter name is not shipped as a sound.
- Feed the Monster US English (`curiouslearning/ftm-languagepacks`, `USENGLISH/sounds/letters/`) has short `sh.wav`, `ch.wav`, `ee.wav`, and `wh.wav`. The repo `LICENSE` is BSD 2-Clause. The note that points at those packs says the audio can be used “as Creative Commons” and does not name CC BY. Not used.
- [xiaozhah/phoneme_audio](https://github.com/xiaozhah/phoneme_audio) takes its audio from the Oxford Dictionary. No CC licence was found. Not used.
- University of Iowa Sounds of Speech is copyright University of Iowa Research Foundation. Not used.
- The earlier single-letter test clips from the same margo_heston pack (f, short a, t, c, h, short i, s, k, n, r, short e, short o, l, p, short u, m, v, z, x) are CC BY-NC 4.0. They are replaced by the CC0 files above and are not copied into this folder.

## Story voice

Spoken lines for the story and the lessons are recordings made for this game. A public licence URL was **NOT FOUND**.

Voices, from `oo-lessons-try/AUDIO-NEEDED.txt`:

- Miss Harper (keyboard, what to type, “space”, real words, “the letter X”): Fish `736de7d32d7949469ba4664bce9f3f32`, model s2.1-pro-free
- Father, one short how-to line: Fish `811060e4f28a411da6e3cd92e0a40a6e`
- Drone and AI, HAL voice 3: Fish `9cb0315c0f084aa1befa4f3afe46d23d`
- Boy: Fish `60098e44a13341a496ee9b28612f5977`

Jay’s voice `a79698cbbba6435d86ee335fbd999c41` is not used. Dolly is not used. Test copies of Harper words sit in `oo-lessons-try/harper/` and `oslo-try/harper/`. New story lines for this test are served from `https://mrjkorea.github.io/operation-override-media/game-try/voice/` (`voice/rerecord-57/` and `voice/fish-21/`). That folder’s README calls the whole of `game-try` **TEST ONLY**.

## Films and stills

`https://mrjkorea.github.io/operation-override-media/game-try/README.md` (2 Dec 2026) says the folder is **TEST ONLY**, the live game does not read it, and films there are web re-encodes of files in Jay’s Mac folder `places-from-drive`. A public licence URL for those films and stills was **NOT FOUND**. The same README says only five history films are accepted (Mexico, Berlin, Zurich, Cook Islands, South Africa). The ending film is the old 27 Nov file. Greeting and friend-loop films are not in that folder yet.

Older silent story films are at `https://mrjkorea.github.io/operation-override-media/`. The media README describes the encode and does not state a public licence. Licence: **NOT FOUND**.

Painted stills the lessons already show from `operation-override/assets/` (place stills, stage art, object pictures, sprites, the world map) have no licence file in this repo. `oslo-try/README.txt` calls the pictures the game’s own art. Public licence: **NOT FOUND**.

## Sound effects

`operation-override/assets/audio/sfx/` and `oslo-try/sfx/` hold `blip.mp3`, `click.mp3`, `right.mp3`, `step.mp3`, `win.mp3`, and `wrong.mp3`. A public licence URL was **NOT FOUND**.

`oo-lessons-try/AUDIO-NEEDED.txt` says the country tunes, the inside-drone pulse, and the review film sounds are original WebAudio in the lesson page. They are not audio files.
