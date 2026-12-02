# MRJ English Placement v2 — System Design & Migration Plan

**Status:** Proposal + Working Prototype (`placement/v2/`)  
**Scope:** Replaces the six-part Band 1–6 staircase (`placement/placement.js`, `placement/adaptive.js`) with a staged, continuous Bayesian adaptive placement system while keeping v1 live and untouched during trial.  
**Runtime constraint:** 100% static files for GitHub Pages (plain ES modules, HTML, CSS, JS — zero npm, zero bundler, zero server).

---

## 1. Audit of Placement v1 (Measured Baseline)

An audit of the live placement code (`placement/placement.js`, `placement/adaptive.js`, `placement/mrj-scores.js`, `placement/teacher-corner.js`, `placement/data/*.json`) identified the following measured properties and structural limitations:

| Component | Current Implementation (v1) | Measured Limitation |
| --- | --- | --- |
| **Hub & Flow** (`placement/placement.js`) | 6 independent tiles (`conversation`, `wordMaster`, `grammar`, `phonics`, `reading`, `typing`). Students take parts in any order. | Produces **six disconnected band labels**, no combined MRJ placement level, and no mapping from band to a specific book, lane, or course. |
| **Adaptive Algorithm** (`placement/adaptive.js`) | Fixed 6-band staircase starting at Band 3 (`+1` right, `-1` wrong, clamped `1..6`). Stops at 15 items, or 10 if last 4 answers stayed in one band, or 8 at Band 6 with 4 straight correct. Uniform random item pick within band. | Final placement equals only the **last band visited**, so a single late slip shifts the level by a full band. In a 1,000-trial simulation on the real v1 banks (Section 4.6), v1 achieved **MAE = 1.074 bands** and **31.2% exact-band accuracy**. |
| **Item Banks** (`placement/data/*.json`) | 5 JSON banks totaling **299 items**: Conversation (59), Word Master (90), Grammar (64), Phonics (50), Reading (36). Typing has **0 scored items** (external link to `typing.com`). | Reading has only **6 items per band** (very thin); 0 listening-with-audio items; 0 speaking/read-aloud items; 0 typing/spelling entry items; 0 middle-school Bekbal/X-10 or TOEIC Bridge items. |
| **Score Book** (`placement/mrj-scores.js`) | Posts 1 row per finished part (`program: 'placement'`, `itemType: 'placement_part'`, `itemId: '<part>\|band-<n>'`) to `MRJ Classroom Metrics` Google Sheet (`5.1.0` receiver). | No continuous ability (`theta`), no standard error (`se`), and no combined placement row. |
| **Teacher Corner** (`placement/teacher-corner.js`) | Server-verified PIN via `study_teacher_check` (never hardcoded). | Works cleanly; v2 keeps the same zero-hardcoded-PIN rule. |

---

## 2. Universal Item Schema (`placement.item.v2`)

Every MRJ program bank normalizes into one canonical JSON schema (`placement/v2/schema.mjs`) supporting six item types:

| `type` | Interaction | Auto-Graded? | Primary Domains |
| --- | --- | --- | --- |
| `mc` | Multiple-choice (2–4 options) | Yes (choice index) | Conversation, Vocabulary, Grammar, Phonics |
| `passage_mc` | Reading passage + comprehension MC | Yes (choice index) | Reading, TOEIC RC, Daily News |
| `listening` | Audio clip (`audio.url`) or TTS fallback (`audio.ttsText`) + MC/short answer | Yes | Conversation, Phonics, TOEIC LC |
| `typing` | Exact keyboard/spelling entry (case-insensitive, spacing-aware) | Yes (`accept[]`) | Typing, Operation Override, Spelling Games |
| `short_answer` | Concise fill-in-the-blank (normalized punctuation/spacing) | Yes (`accept[]`) | ZAP Grammar, Bekbal/X-10, Day 5 |
| `speaking` | Read-aloud prompt with 3-point clarity/completion rubric (`0 / 1 / 2`) | Self / Teacher rubric (never accent-scored) | Speaking (Day 4 / Day 6 / SpeakPass) |

```json
{
  "schema": "placement.item.v2",
  "id": "v1:reading:b2:007",
  "domain": "reading",
  "subskill": "literal-detail",
  "type": "passage_mc",
  "band": 2,
  "prompt": "What color is Kim's bag?",
  "promptKo": "김의 가방은 무슨 색인가요?",
  "passage": "Kim has a red bag. She puts a book in the bag...",
  "audio": null,
  "choices": ["Green", "Yellow", "Blue", "Red"],
  "answer": 3,
  "accept": null,
  "rubric": null,
  "source": {
    "origin": "placement-v1",
    "file": "placement/data/reading.json",
    "book": "Level B",
    "original": true
  },
  "irt": { "b": -1.35, "a": 1.35, "c": 0.25, "calibrated": false }
}
```

---

## 3. Item Sourcing Map (Measured Counts & Gaps)

All counts below were measured directly from `mrjkorea.github.io` and the `mrjkorea` GitHub organization trees. **Commercial sources are explicitly excluded.**

### 3.1 Available Today in `mrjkorea.github.io` (Direct Offline Load)

| Domain | Source File(s) in This Repo | Measured Items | Bands Covered | Status in Prototype |
| --- | --- | ---: | --- | --- |
| **Conversation** | `placement/data/conversation.json` | **59** (10/10/10/10/10/9) | Bands 1–6 | Loaded by `adaptV1Bank` |
| **Vocabulary** | `placement/data/wordmaster.json` | **90** (15 per band; 100–1200 lists; all 90 have `ko`) | Bands 1–6 | Loaded by `adaptV1Bank` |
| **Grammar (v1)** | `placement/data/grammar.json` | **64** (11/12/12/9/10/10) | Bands 1–6 | Loaded by `adaptV1Bank` |
| **Grammar (MRJ ZAP)** | `middle-school/practice/{g2,g3,g4,b2,b3,b4,r2}-*.json` (83 MRJ ZAP files) | **1,203** normalized (449 MC + 754 concise short-answer) | Bands 2–6 | Supported by `adaptZapPracticeFile` |
| **Phonics** | `placement/data/phonics.json` | **50** (9/8/8/8/9/8; 16 letter, 33 word, 1 sentence) | Bands 1–6 | Loaded by `adaptV1Bank` |
| **Reading** | `placement/data/reading.json` | **36** (6 original MRJ passages per Level A–F) | Levels A–F | Loaded by `adaptV1Bank` |
| **Typing (OO)** | `oo-lessons-try/data/L01..L40.json` (40 lessons) | **675** lesson-word items (531 unique words) | Bands 1–4 | Supported by `adaptOperationOverrideLesson` |
| **Typing & Speaking Starters** | `placement/v2/adapters.mjs` (`mrj-original-v2-starter`) | **24** typing (4/band) + **6** speaking read-aloud (1/band) | Bands 1–6 | Original MRJ items for offline prototype |
| **Writing Prompts** | `essay/data/topics.json` | **745** essay topics (unbanded) | Unbanded | Future writing module (needs level tags) |

**Explicitly Excluded Commercial Content in This Repo:**
- `middle-school/practice/cm1-*.json` and `cm2-*.json` (`chunilmun-grammar-1/2`, 471 playable items) — commercial 천일문 GRAMMAR workbook; `adaptZapPracticeFile()` strictly rejects non-`zap-` bookIds (verified `0` imported in tests).
- `readers/`, `readers-index/`, `readers-test/data.json` — commercial leveled readers; never imported.

### 3.2 Additional School-Owned Org Repositories (Phase 2 Harvest Targets)

| Curriculum Area | Org Repo(s) | Measured JSON Packs / Files | Planned Domain Feed |
| --- | --- | ---: | --- |
| **Conversation (Day 5)** | `mrjkorea/day5-practice` | 146 JSON files (9 books + 3 review courses) | Conversation + Listening (expand from 59 → 300+) |
| **Conversation Words (Day 2/3)** | `mrjkorea/day2-words` | 294 JSON files (72 unit packs + reviews) | Vocabulary + Listening |
| **Word Master & Games** | `mrjkorea/word-master`, `word-master-toeic`, `news-words`, `ski-jump`, `leap-frog`, `memory-match`, `sound-invaders`, `firefighter-spelling` | 273 JSONs (`word-master`), 63 JSONs (`word-master-toeic`) | Vocabulary + Spelling/Typing (Bands 1–6 + TOEIC) |
| **ZAP Grammar Books** | `mrjkorea/MRJ-Zap-Grammar-Books` | 1,366 JSON files | Grammar (Green 1–4, Blue 1–4, Red 1–2) |
| **Decodable Phonics (1–100)** | `mrjkorea/mrj-decodable-look`, `mrj-decodable-try-*` | 100 decodable books + letter map | Phonics & Read-Aloud Speaking |
| **Middle School Tests** | `mrjkorea/bekbal-unit-practice`, `baekbal-x10-practice-tests`, `practice-tests` | 403 JSON files (`bekbal-unit-practice`) | Middle School Grammar & Reading (school-authored items only; no textbook page scans) |
| **TOEIC Bridge & Speaking** | `mrjkorea/step-up-toeic-bridge`, `mrjkorea/speakpass` | 140 JSONs (LC/RC) + 28 JSONs (`speakpass`) | TOEIC Bridge LC/RC + Speaking rubric prompts |
| **Daily ESL News & Grade 1** | `mrjkorea/daily-news-quiz`, `mrjkorea/skill-builder-g1`, `mrjkorea/culture-class` | 113 quiz JSONs (`daily-news-quiz`), 729 item family JSONs (`skill-builder-g1`) | Upper Reading (Level E–F+) & Starter Phonics/Grammar |

### 3.3 Bank Gaps & Recommended Item Targets

| Domain | Today in `placement/data/` | Target Bank Size (for low exposure & SE ≤ 0.40) | Gap & Action Needed |
| --- | ---: | ---: | --- |
| **Reading** | **36** (6/band) — **THIN** | **120** (20/band) | **+84 original MRJ passages** (highest priority; 6/band risks exhaustion on retakes). |
| **Listening** | **0** | **90** (15/band) | **+90 audio items** harvested from `day5-practice` + `step-up-toeic-bridge` LC + Harper audio. |
| **Speaking** | **0** (6 starter prompts in v2) | **36** (6/band) | **+30 read-aloud & picture-response prompts** from Decodable 1–100, Day 4 Pronounce, and SpeakPass. |
| **Typing** | **0** (675 OO words in repo + 24 starters) | **120** (20/band) | Bundle curated 20/band subset from `oo-lessons-try` (Bands 1–4) + `firefighter-spelling` / `typing-kids` (Bands 5–6). |
| **Phonics** | **50** (8–9/band) | **90** (15/band) | **+40 items** from `mrj-decodable-look` (books 21–100) and `skill-builder-g1`. |
| **Conversation** | **59** (9–10/band) | **120** (20/band) | **+61 items** harvested from `day5-practice` Int 3 / Int 2 units. |
| **Grammar** | **64** (+1,203 MRJ ZAP in repo) | **180** (30/band) | Curate 30/band from `placement/data/grammar.json` + MRJ ZAP (`zap-green-1` needs ~15 Band 1 items). |
| **Vocabulary** | **90** (15/band) | **150** (25/band) | Adequate today; add +60 from `word-master-toeic` and `day2-words` for Band 6 ceiling. |

---

## 4. Staged Continuous Adaptive Engine (`placement/v2/engine.mjs`)

### 4.1 Psychometric Model (3PL Bayesian EAP)
- **Ability scale:** Continuous \(\theta \in [-3.0, +3.0]\) per domain. Band anchors map Bands 1–6 to `{-2.25, -1.35, -0.45, +0.45, +1.35, +2.25}` with within-band position offsets (`±0.25`).
- **Response model:** 3-parameter logistic (3PL) probability:
  \[
  P(u = 1 \mid \theta; a, b, c) = c + \frac{1 - c}{1 + e^{-a(\theta - b)}}
  \]
  Default guessing \(c = 1/\text{choices}\) for MC/passage/listening, \(c = 0.02\) for typing/short-answer, \(c = 0.05\) for speaking; default discrimination \(a \in [1.15, 1.45]\).
- **Estimation:** Bayesian **Expected A Posteriori (EAP)** over a 61-point quadrature grid (`-3.0` to `+3.0`, step `0.1`) with prior \(N(\mu_0, 1.25^2)\). EAP never diverges on all-correct or all-wrong sequences and yields an exact posterior standard error \(\text{SE}(\hat{\theta})\) after every item.
- **Empirical calibration loop:** Once 50+ student responses accumulate per item in `ClassroomMetrics`, an offline script updates `irt.b` and `irt.a` using empirical pass rates and item-total correlations (`calibrated: true`) without changing engine code.

### 4.2 Staged Domain Routing & Item Selection
1. **Stage 1 — Cross-Domain Screener (`screener`):** Administers 2 adaptive items per active domain (10–12 items total) in round-robin order so every domain gets an immediate initial \(\hat{\theta}\) and the engine can detect early-exit needs.
2. **Stage 2 — Targeted Deep Adaptive (`deep`):** Processes active domains in goal-priority order. Within each domain, selects an unused item maximizing **Fisher Information** \(I(\hat{\theta})\) (with seeded top-2 tie-breaking for exposure control).
3. **Floor & Ceiling Verification:** If \(\hat{\theta} \le -1.6\) and no Band 1 item has been administered yet, forces a Band 1 floor check; if \(\hat{\theta} \ge +1.6\) and no Band 6 item has been administered yet, forces a Band 6 ceiling check.
4. **Stop Rules (per domain):** Stops when `(itemsAnswered >= minItems && se <= targetSE && floor/ceiling verified)` OR `itemsAnswered >= maxItems` OR `unused.length === 0` (`bank_exhausted` — handles thin banks like Reading gracefully without crashing).
5. **No Repeats:** Enforced globally by canonical `item.id` in `usedIds`.
6. **Deterministic Replay Logs:** Every session emits `placement.replay.v2` (`seed`, `goal`, `events[]` with `itemId`, `response`, `correct`, `rtMs`, `thetaAfter`, `seAfter`). `replaySession(log, bank)` reproduces the exact `theta`, `se`, and placement level bit-for-bit.

### 4.3 Early-Exit Policy (Young / Very Weak Students)
If after Stage 1 Screener a student scores `< 25%` overall, misses all screener items in Reading/Grammar/Conversation, and has average \(\hat{\theta} < -1.1\), the session transitions to `foundation_exit`: upper domains close immediately (`stopReason: 'early_exit'`) and the student only completes a gentle Phonics + Basic Vocabulary check (total session **~18–26 items** instead of 55–72).

### 4.4 Measured Improvement: v1 Staircase vs v2 Continuous EAP
Measured via `node placement/v2/test/engine.test.mjs` across **1,000 paired domain trials** (200 simulated students spanning \(\theta \in [-2.4, +2.4]\) × 5 real `placement/data/*.json` banks):

| Metric (N = 1,000 trials on real v1 banks) | v1 Staircase (`placement/adaptive.js`) | v2 EAP CAT (`placement/v2/engine.mjs`) | Change |
| --- | ---: | ---: | --- |
| **Band MAE** (lower is better) | `1.074` bands | **`0.491` bands** | **-54.3% error** |
| **Band RMSE** (lower is better) | `1.466` bands | **`0.746` bands** | **-49.1% error** |
| **Exact Band Accuracy** | `31.2%` | **`54.2%`** | **+23.0 pp** |
| **Within ±1 Band Accuracy** | `73.3%` | **`96.7%`** | **+23.4 pp** |
| **Average Items / Domain** | `14.2` | `15.0` | comparable budget |

---

## 5. Session Length Policy

| Goal Profile | Active Domains | Typical Full Length | Max Cap | Early-Exit Length |
| --- | --- | --- | --- | --- |
| `general` (All-Round) | Conversation, Vocab, Grammar, Reading, Phonics, Typing | 48–66 items (~18–25 min) | 72 | 18–26 items |
| `elementary` (Phonics Focus) | Phonics, Vocab, Conversation, Reading, Grammar, Typing | 42–56 items (~15–20 min) | 60 | 18–24 items |
| `middle_school` (MS Prep) | Grammar, Reading, Vocab, Conversation, Typing | 44–62 items (~18–24 min) | 68 | 18–24 items |
| `toeic_bridge` (Bridge Track) | Reading, Vocab, Grammar, Conversation | 40–54 items (~16–22 min) | 60 | 16–22 items |

---

## 6. Combined Placement Level & Curriculum Mapping

A precision-weighted composite \(\hat{\theta}_{\text{total}}\) maps to **9 MRJ Overall Placement Levels** aligned directly to `courses.json`:

| Level | Composite \(\hat{\theta}\) | Conversation Book | Word Master | Grammar Lane | Decodable Band | Reading (MRJ) | Typing / OO |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **L1 Pre-Basic** | `< -1.75` | Basic A (U1 + Phonics) | 100 | ZAP Green 1 | Books 1–20 | Level A | OO L01–L10 |
| **L2 Basic A** | `-1.75 .. -1.20` | Basic A | 100 | ZAP Green 1–2 | Books 1–20 | Level A | OO L01–L15 |
| **L3 Basic B** | `-1.20 .. -0.65` | Basic B | 200 | ZAP Green 2 | Books 21–40 | Level B | OO L11–L20 |
| **L4 Basic C** | `-0.65 .. -0.10` | Basic C | 300 | ZAP Green 3 | Books 41–60 | Level C | OO L21–L30 |
| **L5 Int 3 A** | `-0.10 .. +0.45` | Int 3 A / Basic Review | 500 | ZAP Green 4 / Blue 1 | Books 61–80 | Level D | OO L31–L40 |
| **L6 Int 3 B** | `+0.45 .. +0.95` | Int 3 B | 500–800 | ZAP Blue 2 | Books 81–100 | Level D–E | Typing Kids / typing.com |
| **L7 Int 3 C** | `+0.95 .. +1.45` | Int 3 C | 800 | ZAP Blue 3–4 (MS Prep) | Graduated | Level E | typing.com (25+ WPM) |
| **L8 Int 2 A** | `+1.45 .. +1.95` | Int 2 A / Int 3 Review | 1200 | ZAP Blue 4 / Red 2 | Graduated | Level F | typing.com + Essay |
| **L9 Int 2 B/C+** | `≥ +1.95` | Int 2 B/C + News/Essay | 1200 / TOEIC | ZAP Red 2 + Bekbal/X-10 | Graduated | Level F + News | Fluent + TOEIC Bridge |

Track advisories trigger automatically when domain thresholds are met (e.g., Grammar & Reading Band ≥ 4 → Middle School Bekbal/X-10 ready; Overall ≥ L7 & Vocab/Reading ≥ Band 5 → Step Up TOEIC Bridge ready).

---

## 7. Printable Bilingual Parent Report (A4)

Implemented in `placement/v2/report.mjs` and `placement/v2/styles.css` (`@page { size: A4 portrait; margin: 10mm; }`):
- **Single-page A4 layout** with `.no-print` hiding all site navigation, buttons, and header chrome.
- **Bilingual (English + Korean)** throughout: header metadata, overall level badge (`L1–L9`), concrete book/program grid, per-domain ability table with visual progress bar + confidence indicator, **3 Strengths**, **3 Next Steps**, and **Can-Do / Building-Next** boxes.

---

## 8. Privacy, Fairness & Content Ownership

1. **No commercial reading brands:** Zero references to Lexile, Accelerated Reader (AR), or Raz-Kids in UI, code, or reports. Reading levels use strictly MRJ's own `Level A–F`.
2. **No commercial item copying:** All placement items are MRJ-authored (`placement/data/`, MRJ ZAP, Operation Override, Day 5, Word Master). Commercial workbooks (`chunilmun-grammar-*`) and commercial readers (`readers-test/`) are hard-blocked in adapters.
3. **No accent scoring:** Speaking items (`type: 'speaking'`) use a 3-point intelligibility & task-completion rubric (`0 / 1 / 2`) — Korean-accented clear English receives full credit. No student audio is recorded or uploaded.
4. **Minimal data:** Only the existing MRJ student ID and summary score rows (`theta`, `se`, `level`, `attempt`) are posted to `MRJ Classroom Metrics`. Signed-out and local preview sessions post nothing.
5. **No hardcoded credentials:** Teacher unlock continues to use `study_teacher_check` on the server; no PINs exist anywhere in `placement/v2/`.

---

## 9. Migration Plan & Side-by-Side Trial Week

### 9.1 Score Book Compatibility (`MRJ Classroom Metrics`)
- Placement v1 posts `program: 'placement'`, `itemType: 'placement_part'`, `itemId: '<part>|band-<n>'`.
- Placement v2 posts `program: 'placement'`, `itemType: 'placement_v2'`, `itemId: 'v2|overall|L<n>'` and `v2|<domain>|band-<n>`, with `metadata_json` carrying `{ domain, level, theta, se, attempt, goal, sessionId }`.
- Because `item_type` and `item_id` are cleanly namespaced, **existing v1 rows and Teacher Dashboard queries remain 100% intact**.

### 9.2 Rollout Steps
1. **Week 0 (This PR):** Merge `placement/v2/` and `docs/placement/P2-DESIGN.md` without modifying `placement/placement.js`, `placement/adaptive.js`, or `index.html`. Live `#placement` is completely unaffected.
2. **Week 1 (Side-by-Side Trial):** Teachers open `https://mrjkorea.github.io/placement/v2/` with 10–20 trial students (spanning Basic A through Int 2 / Middle School). Compare v2 placements + printed A4 reports against teacher judgment and existing v1 bands. Download replay JSON logs for any disagreements.
3. **Week 2 (Bank Expansion):** Add +84 original Reading passages (to reach 20/band) and curate Day 5 Listening + ZAP Grammar + OO Typing packs into `placement/v2/data/`.
4. **Week 3 (Cutover):** Update `#placement` route in `app.js` / `placement/placement.js` to launch v2 by default, keeping a `"Classic 6-Part Placement (v1)"` fallback link for 30 days.
5. **Rollback:** Because v1 files remain intact during trial, rolling back is a single hash-link revert with zero data migration needed.

---

## Live state — 2026-12-02 (implemented by Placement Test)

The prototype is now the real Placement test at `/placement/v2/index.html`, reached from
Study World → Placement.

| Item | Prototype | Live |
|---|---|---|
| Item supply | 5 v1 banks (299 items) in the browser | one built bank `placement/data/bank-v2.json`: 1,200 items (v1 299 + 895 MRJ ZAP grammar + 6 speaking), rebuilt by `placement/v2/build-bank.mjs` |
| Two-choice items | served | never served (a coin toss is not a test item) |
| Typing | a scored domain | out of scoring; typing.com practice link only |
| Per-question record | band only | every score row carries `metadata.items` = `itemId=1;itemId=0` |
| Report | levels | levels + item counts + an explicit "does not measure speaking, writing, listening" line |
| Sign-in | none on the page | shared Study World sign-in (`mrj-signin`), results post to the score book |

Measured (N=3,000 simulated students, real bank, `placement/v2/test/benchmark.mjs`):

| Engine | Exact band | Within one band | MAE | Items | Same band on retake |
|---|---|---|---|---|---|
| v1 staircase | 41.9% | 83.8% | 0.77 | 14.2 | 42.2% |
| v2 engine | 64.7% | 99.9% | 0.35 | 61.2 | 69.1% |

Still thin and known: reading (36 items, 6 per band), phonics (50), conversation (59).
Reading needs new original passages before a third retake repeats questions.
