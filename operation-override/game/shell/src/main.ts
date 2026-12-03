import "./style.css";
import { Soundboard } from "./audio";
import { listedStills, parseClips, type ClipsFile } from "./clips";
import { buildMessages, localeInfo, LOCALES, t } from "./i18n";
import { playLesson } from "./lesson-frame";
import { flyTo } from "./map-fly";
import { asset, SFX } from "./media";
import { playMoment, primeFilm } from "./moment";
import { playEndingScene } from "./ending-play";
import { keycapLabel, lessonId, storyOrder } from "./places";
import { loadProgress, markDone, rememberResume, saveProgress, undoDone } from "./progress";
import { regionForLesson } from "./engine/music";
import {
  linesIn,
  loadBundledScript,
  parseScript,
  reviewCinema,
  reviewPass,
  type ScriptLine,
} from "./script";
import { stealForLesson } from "./steal";
import { fallbackStill, momentFilm, momentStill, type MomentKind } from "./stills";
import { installTeacherStub, loadTeacherModule, signInStub, storyIds, teacherPasswordOk } from "./teacher";
import { firstResumePart, isLessonId, isReviewId, nextStoryId, resumePoint, shouldSkipPart, teacherPartName } from "./flow";
import { parseVoiceMap, voiceUrls, type VoiceMap } from "./voice";
import { PLACE_PARTS } from "./travel";
import { segmentFor } from "./timeline";

const sound = new Soundboard();
const progress = loadProgress();
let script: ScriptLine[] = [];
let clips: ClipsFile | null = null;
let voices: VoiceMap = {};
let lineText: Record<string, string> = {};
let uiText: Record<string, string> = {};
let jump: string | null = null;
let unblock: (() => void) | null = null;
let directEnding = false;
let playing = false;

function messages(): Record<string, string> {
  return buildMessages(progress.language ?? "en", script, lineText, uiText);
}

function host(): HTMLElement {
  const node = document.querySelector("#app");
  if (!node) throw new Error("Missing #app");
  return node as HTMLElement;
}

function applyDir(): void {
  const locale = localeInfo(progress.language);
  document.documentElement.lang = locale.id;
  document.documentElement.dir = locale.dir;
}

async function fetchJson(url: string): Promise<unknown | null> {
  try {
    const response = await fetch(new URL(url, document.baseURI).href);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

function stringMap(data: unknown): Record<string, string> {
  if (!data || typeof data !== "object") return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

async function loadContent(): Promise<void> {
  try {
    const response = await fetch(new URL("content/script/en.csv", document.baseURI).href);
    if (response.ok) {
      const parsed = parseScript(await response.text());
      if (parsed.some((line) => line.lineId === "opening.film.01")) script = parsed;
    }
  } catch {
    /* bundled script */
  }
  if (script.length === 0) script = loadBundledScript();
  clips = parseClips(await fetchJson("content/clips.json"));
  voices = parseVoiceMap(await fetchJson("content/voice-map.json"));
}

async function loadLanguagePack(): Promise<void> {
  const lang = progress.language ?? "en";
  const englishUi = stringMap(await fetchJson("content/locale/en.ui.json"));
  const localUi = lang === "en" ? {} : stringMap(await fetchJson(`content/locale/${lang}.ui.json`));
  uiText = { ...englishUi, ...localUi };
  lineText = lang === "en" ? {} : stringMap(await fetchJson(`content/locale/${lang}.json`));
}

function caption(line: ScriptLine): string {
  return (messages()[line.lineId] ?? line.text).replace(/\s+/g, " ").trim();
}

function labels(): { skip: string; back: string } {
  return { skip: t(messages(), "ui.skip"), back: t(messages(), "ui.back") };
}

async function showLanguages(): Promise<void> {
  applyDir();
  const root = host();
  root.replaceChildren();
  const card = document.createElement("div");
  card.className = "menu";
  card.style.backgroundImage = `url("${asset("opening/opening-film.webp")}")`;
  const title = document.createElement("h1");
  title.textContent = t(messages(), "ui.title.game");
  const prompt = document.createElement("p");
  prompt.className = "banner";
  prompt.textContent = t(messages(), "ui.settings.language");
  const grid = document.createElement("div");
  grid.className = "lang-grid";
  for (const locale of LOCALES) {
    const button = document.createElement("button");
    button.className = "choice";
    button.type = "button";
    button.textContent = locale.label;
    button.dir = locale.dir;
    button.addEventListener("click", () => {
      sound.unlock();
      sound.menu();
      progress.language = locale.id;
      saveProgress(progress);
      void (async () => {
        await loadLanguagePack();
        applyDir();
        showTitle();
      })();
    });
    grid.append(button);
  }
  card.append(title, prompt, grid);
  root.append(card);
}

function showTitle(): void {
  applyDir();
  const root = host();
  root.replaceChildren();
  const card = document.createElement("div");
  card.className = "title-card";
  card.dataset.screen = "title";
  card.style.backgroundImage = `url("${asset("opening/opening-film.webp")}")`;
  const title = document.createElement("h1");
  title.textContent = t(messages(), "ui.title.game");
  const banner = document.createElement("p");
  banner.className = "banner";
  banner.dataset.testid = "test-banner";
  banner.textContent = t(messages(), "ui.test.banner");
  const play = document.createElement("button");
  play.className = "choice";
  play.type = "button";
  play.dataset.action = "start";
  const started = progress.doneIds.length > 0;
  play.textContent = started ? t(messages(), "ui.menu.continue") : t(messages(), "ui.menu.start");
  const language = document.createElement("button");
  language.className = "choice";
  language.type = "button";
  language.textContent = t(messages(), "ui.settings.language");
  const teacher = document.createElement("button");
  teacher.className = "choice";
  teacher.type = "button";
  teacher.dataset.action = "teacher";
  teacher.textContent = t(messages(), "ui.teacher.button");
  play.addEventListener("click", () => {
    sound.unlock();
    const step = directEnding ? "ending" : nextStudentStep();
    if (step === "opening") {
      const opening = momentFilm(clips, "opening", "opening");
      if (opening) primeFilm(opening);
    }
    sound.menu();
    beginStory(step);
  });
  language.addEventListener("click", () => {
    sound.unlock();
    void showLanguages();
  });
  teacher.addEventListener("click", () => {
    sound.unlock();
    sound.menu();
    openTeacher();
  });
  card.append(title, banner, play, language, teacher);
  root.append(card);
  sound.playArea("title");
}

function nextStudentStep(): string {
  return resumePoint(progress).id;
}

function remember(id: string, part: string): void {
  rememberResume(progress, id, part, teacherPartName(part));
}

function openTeacher(): void {
  const api = window.OOTeacher;
  if (api && api.source !== "shell-stub") {
    api.open();
    return;
  }
  const root = host();
  const sheet = document.createElement("div");
  sheet.className = "sheet";
  const panel = document.createElement("form");
  panel.className = "panel";
  panel.addEventListener("submit", (event) => event.preventDefault());
  if (!api?.isOn()) {
    const label = document.createElement("label");
    label.textContent = t(messages(), "ui.teacher.password");
    const input = document.createElement("input");
    input.type = "password";
    const go = document.createElement("button");
    go.className = "choice";
    go.type = "button";
    go.textContent = t(messages(), "ui.teacher.button");
    const wrong = document.createElement("p");
    go.addEventListener("click", () => {
      if (!signInStub(input.value) || !teacherPasswordOk(input.value)) {
        wrong.textContent = t(messages(), "ui.teacher.wrong");
        sound.bad();
        return;
      }
      sound.win();
      sheet.remove();
      openTeacher();
    });
    const close = document.createElement("button");
    close.className = "choice";
    close.type = "button";
    close.textContent = t(messages(), "ui.menu.back");
    close.addEventListener("click", () => sheet.remove());
    label.append(input);
    panel.append(label, go, wrong, close);
  } else {
    const note = document.createElement("p");
    note.textContent = t(messages(), "ui.teacher.unlocked");
    const select = document.createElement("select");
    for (const id of storyIds()) {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = id;
      select.append(option);
    }
    const go = document.createElement("button");
    go.className = "choice";
    go.type = "button";
    go.textContent = t(messages(), "ui.teacher.jump");
    go.addEventListener("click", () => {
      sheet.remove();
      beginStory(select.value);
    });
    const skip = document.createElement("button");
    skip.className = "choice";
    skip.type = "button";
    skip.textContent = t(messages(), "ui.teacher.skip");
    skip.addEventListener("click", () => {
      api?.skip(select.value);
      sheet.remove();
      showTitle();
    });
    const again = document.createElement("button");
    again.className = "choice";
    again.type = "button";
    again.textContent = t(messages(), "ui.won.again");
    again.addEventListener("click", () => {
      api?.doAgain(select.value);
      undoDone(progress, select.value);
      sheet.remove();
      beginStory(select.value);
    });
    const exit = document.createElement("button");
    exit.className = "choice";
    exit.type = "button";
    exit.textContent = t(messages(), "ui.teacher.exit");
    exit.addEventListener("click", () => {
      api?.off();
      sheet.remove();
      showTitle();
    });
    const close = document.createElement("button");
    close.className = "choice";
    close.type = "button";
    close.textContent = t(messages(), "ui.menu.back");
    close.addEventListener("click", () => sheet.remove());
    panel.append(note, select, go, skip, again, exit, close);
  }
  sheet.append(panel);
  root.append(sheet);
}

function showWait(id: string): Promise<"again" | "leave"> {
  const root = host();
  root.replaceChildren();
  const card = document.createElement("div");
  card.className = "menu";
  card.dataset.moment = "wait";
  card.dataset.wait = id;
  const title = document.createElement("h1");
  title.textContent = id;
  const note = document.createElement("p");
  note.className = "banner";
  note.textContent = t(messages(), "ui.wait.teacher");
  const again = document.createElement("button");
  again.className = "choice";
  again.type = "button";
  again.textContent = t(messages(), "ui.wait.check");
  const teacher = document.createElement("button");
  teacher.className = "choice";
  teacher.type = "button";
  teacher.textContent = t(messages(), "ui.teacher.button");
  const back = document.createElement("button");
  back.className = "choice";
  back.type = "button";
  back.textContent = t(messages(), "ui.back");
  card.append(title, note, again, teacher, back);
  root.append(card);
  return new Promise((resolve) => {
    const done = (reason: "again" | "leave") => {
      unblock = null;
      resolve(reason);
    };
    unblock = () => done("leave");
    again.addEventListener("click", () => done("again"));
    teacher.addEventListener("click", () => openTeacher());
    back.addEventListener("click", () => done("leave"));
  });
}

function beginStory(id: string): void {
  jump = id;
  if (unblock) {
    unblock();
    return;
  }
  if (playing) return;
  playing = true;
  void runFrom(id).finally(() => {
    playing = false;
  });
}

async function ensureOpen(id: string): Promise<"ok" | "leave"> {
  const api = window.OOTeacher;
  if (id === "ending" && directEnding) return "ok";
  while (api && !api.canOpen(id)) {
    const choice = await showWait(id);
    if (choice === "leave") return "leave";
  }
  return "ok";
}

async function playLines(
  lines: ScriptLine[],
  kind: MomentKind,
  folder: string,
  moment: string,
  variant: "plain" | "arrival" | "key-won" | "history",
  label = "",
  stillFor?: (line: ScriptLine, index: number) => string,
  loop = false,
): Promise<"done" | "leave"> {
  const filmUrl = momentFilm(clips, kind, folder);
  const hold = variant === "arrival" || variant === "key-won" ? variant : undefined;
  const shown = filmUrl && hold ? "plain" : variant;
  return playMoment(host(), {
    lines,
    messages: messages(),
    sound,
    filmUrl,
    stillFor: stillFor ?? ((line, index) => momentStill(clips, kind, folder, line, index)),
    voiceFor: (line) => voiceUrls(voices, line),
    variant: shown,
    fallbackVariant: filmUrl ? hold : undefined,
    keycapLabel: label,
    loop,
    moment,
    caption,
  });
}

function reviewStill(line: ScriptLine): string {
  const noted = line.sceneNote.match(/([0-9]{2}-[a-z0-9-]+\/history-\d)/i);
  if (noted?.[1]) return asset(`${noted[1]}.webp`);
  if (/\/history-\d/.test(line.sceneFile)) return asset(`${line.sceneFile}.webp`);
  return asset("opening/opening-film.webp");
}

async function playPlace(id: string): Promise<"done" | "leave"> {
  const place = stealForLesson(id);
  const n = place.n;
  sound.playRegion(regionForLesson(n));
  const folder = place.folder;
  const fromId = n === 1 ? "home" : lessonId(n - 1);
  const label = keycapLabel(id);
  const startPart = progress.resume?.id === id ? progress.resume.part : firstResumePart(id);
  for (const part of PLACE_PARTS) {
    if (jump) return "leave";
    if (shouldSkipPart(id, part, startPart)) continue;
    remember(id, part);
    let result: "done" | "leave" = "done";
    if (part === "fly") {
      const captionText = `${t(messages(), "ui.card.place", { n })} · ${t(messages(), `ui.place.${String(n).padStart(2, "0")}`)}`;
      result = await flyTo(host(), fromId, id, progress.doneIds, captionText, sound, labels());
    } else if (part === "arrival") {
      result = await playLines(segmentFor(script, folder, "arrival").lines, "arrival", folder, "arrival", "arrival", label);
    } else if (part === "history") {
      result = await playLines(segmentFor(script, folder, "history").lines, "history-film", folder, "history", "history");
    } else if (part === "greet") {
      result = await playLines(segmentFor(script, folder, "greeting").lines, "greeting", folder, "greet", "plain");
    } else if (part === "key") {
      result = await playLines(segmentFor(script, folder, "friend-loop").lines, "friend-loop", folder, "key", "plain", label, undefined, true);
    } else if (part === "lesson") {
      sound.stopMusic();
      result = await playLesson(host(), id, progress.language ?? "en", messages());
      sound.playRegion(regionForLesson(n));
    } else if (part === "won") {
      result = await playLines(segmentFor(script, folder, "key-won").lines, "key-won", folder, "won", "key-won", label);
    } else if (part === "bye") {
      const bye = segmentFor(script, folder, "friend-bye").lines;
      if (bye.length > 0) result = await playLines(bye, "friend-loop", folder, "bye", "plain", "", undefined, true);
    }
    if (result === "leave" || jump) return "leave";
  }
  return "done";
}

async function playReview(id: string): Promise<"done" | "leave"> {
  const startPart = progress.resume?.id === id ? progress.resume.part : firstResumePart(id);
  sound.playArea("lesson");
  if (!shouldSkipPart(id, "review", startPart)) {
    remember(id, "review");
    const result = await playLines(reviewCinema(script, id), "greeting", "review", "review", "plain", "", (line) => reviewStill(line));
    if (result === "leave") return "leave";
  }
  if (!shouldSkipPart(id, "lesson", startPart)) {
    remember(id, "lesson");
    sound.stopMusic();
    const result = await playLesson(host(), id, progress.language ?? "en", messages());
    if (result === "leave") return "leave";
  }
  remember(id, "review-pass");
  sound.playArea("lesson");
  return playLines(reviewPass(script, id), "greeting", "review", "review-pass", "plain", "", () => asset("opening/opening-film.webp"));
}

async function playEnding(): Promise<"done" | "leave"> {
  remember("ending", "ending");
  sound.playArea("ending");
  const listed = listedStills(clips, "ending", "ending");
  const stills = listed.length > 0 ? listed : [0, 1, 2, 3, 4].map((index) => fallbackStill("ending", "ending", undefined, index));
  return playEndingScene(host(), sound, messages(), stills);
}

async function playOpening(): Promise<"done" | "leave"> {
  remember("opening", "opening");
  sound.playArea("title");
  return playLines(linesIn(script, "opening"), "opening", "opening", "opening", "plain");
}

async function playTarget(id: string): Promise<"done" | "leave"> {
  const gate = await ensureOpen(id);
  if (gate === "leave") return "leave";
  if (id === "opening") return playOpening();
  if (id === "ending") return playEnding();
  if (isReviewId(id)) return playReview(id);
  if (isLessonId(id)) return playPlace(id);
  return "done";
}

function showDone(): void {
  const root = host();
  root.replaceChildren();
  const card = document.createElement("div");
  card.className = "menu";
  const title = document.createElement("h1");
  title.textContent = t(messages(), "ui.title.game");
  const note = document.createElement("p");
  note.className = "banner";
  note.textContent = t(messages(), "ui.end.thanks");
  const button = document.createElement("button");
  button.className = "choice";
  button.type = "button";
  button.textContent = t(messages(), "ui.menu.start");
  button.addEventListener("click", () => showTitle());
  card.append(title, note, button);
  root.append(card);
  sound.playArea("ending");
}

async function runFrom(start: string): Promise<void> {
  applyDir();
  let cursor = start;
  while (cursor) {
    if (jump) {
      cursor = jump;
      jump = null;
    }
    const result = await playTarget(cursor);
    if (jump) {
      cursor = jump;
      jump = null;
      continue;
    }
    if (result === "leave") {
      showTitle();
      return;
    }
    markDone(progress, cursor);
    const teacherApi = window.OOTeacher;
    if (typeof teacherApi?.markFinished === "function") teacherApi.markFinished(cursor);
    else teacherApi?.markChecked(cursor);
    const next = nextStoryId(cursor);
    if (!next) break;
    remember(next, firstResumePart(next));
    cursor = next;
  }
  showDone();
}

function readLangParam(): void {
  const params = new URLSearchParams(window.location.search);
  if (params.get("part") === "ending") directEnding = true;
  const lang = params.get("lang");
  if (!lang) return;
  if (!LOCALES.some((item) => item.id === lang)) return;
  progress.language = lang;
  saveProgress(progress);
}

async function main(): Promise<void> {
  readLangParam();
  await loadContent();
  const loaded = await loadTeacherModule();
  if (!loaded || !window.OOTeacher) installTeacherStub(progress);
  window.OOTeacher?.on?.((detail) => {
    if (detail?.action !== "goto" || !detail.id) return;
    beginStory(detail.id);
  });
  void sound.warmClips(SFX);
  await loadLanguagePack();
  applyDir();
  if (!progress.language) void showLanguages();
  else showTitle();
}

void main();
