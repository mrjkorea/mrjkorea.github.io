import type { Soundboard } from "./audio";
import {
  ENDING_CUES,
  ENDING_FILM_URL,
  MASTER_LINE,
  TYPING_PAUSE_MS,
  cuesAfterTyping,
  cuesBeforeTyping,
  endingVoiceUrl,
  nextHeckle,
  nextTyped,
  typingHoldMs,
  type EndingCue,
} from "./ending";
import { t } from "./i18n";
import { teacherSignedIn } from "./teacher";

export type EndingEnd = "done" | "leave";

function el(className?: string): HTMLDivElement {
  const node = document.createElement("div");
  if (className) node.className = className;
  return node;
}

/**
 * Plays ending-v2 on this page. A missing film shows the stills and the same lines.
 * The master key is typed at the pause before shot s6. Wrong letters wait. No clock.
 */
export function playEndingScene(
  host: HTMLElement,
  sound: Soundboard,
  messages: Record<string, string>,
  stills: string[],
): Promise<EndingEnd> {
  host.replaceChildren();
  const stage = el("stage film ending-scene");
  stage.dataset.moment = "ending";
  stage.dataset.timer = "0";
  const scene = el("scene");
  const who = el("who");
  const mouth = document.createElement("span");
  mouth.className = "mouth";
  mouth.dataset.talking = "no";
  const name = document.createElement("span");
  name.className = "who-name";
  who.append(mouth, name);
  who.hidden = true;
  scene.append(who);
  const pictures = stills.length > 0 ? stills : [];
  const paintStill = (index: number) => {
    if (pictures.length === 0) return;
    const url = pictures[index % pictures.length] ?? pictures[0];
    let img = scene.querySelector<HTMLImageElement>("img.still");
    if (!img) {
      img = document.createElement("img");
      img.className = "still";
      img.alt = "";
      scene.append(img);
    }
    if (url && img.getAttribute("src") !== url) img.src = url;
  };
  paintStill(0);

  const video = document.createElement("video");
  video.className = "film";
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.preload = "auto";
  video.dataset.ending = "film";
  video.src = ENDING_FILM_URL;
  video.addEventListener("playing", () => stage.classList.add("is-playing"));
  scene.append(video);

  const band = el("caption");
  const copy = document.createElement("p");
  copy.dir = "ltr";
  band.append(copy);
  const card = el("type-card");
  card.dataset.ending = "type";
  card.hidden = true;
  const hint = document.createElement("p");
  hint.className = "type-hint";
  hint.textContent = t(messages, "ui.ending.type");
  const target = document.createElement("p");
  target.className = "type-target";
  target.dir = "ltr";
  target.dataset.master = MASTER_LINE;
  target.textContent = MASTER_LINE;
  const progress = document.createElement("p");
  progress.className = "type-progress";
  progress.dir = "ltr";
  progress.dataset.typed = "";
  card.append(hint, target, progress);
  scene.append(card);

  const bar = el("bar");
  const back = document.createElement("button");
  back.type = "button";
  back.dataset.back = "1";
  back.textContent = t(messages, "ui.back");
  bar.append(back);
  let skip: HTMLButtonElement | null = null;
  if (teacherSignedIn()) {
    skip = document.createElement("button");
    skip.type = "button";
    skip.dataset.skip = "1";
    skip.textContent = t(messages, "ui.skip");
    bar.append(skip);
  }
  stage.append(scene, band, bar);
  host.append(stage);

  let settled = false;
  let typing = false;
  let typed = "";
  let typedDone = false;
  let heckle: HTMLAudioElement | null = null;
  let heckleIndex = -1;
  let stillsMode = false;
  let resolveEnd: (reason: EndingEnd) => void = () => undefined;
  let resolveTyping: (() => void) | null = null;
  const played = new Set<string>();
  const holdMs = typingHoldMs();

  const finish = (reason: EndingEnd) => {
    if (settled) return;
    settled = true;
    typing = false;
    window.clearInterval(timer);
    window.removeEventListener("keydown", onKey);
    sound.stopVoice();
    video.pause();
    video.removeAttribute("src");
    video.load();
    resolveTyping?.();
    resolveEnd(reason);
  };

  const speakCue = (cue: EndingCue) => {
    who.hidden = false;
    name.textContent = cue.speaker;
    mouth.dataset.talking = "no";
    copy.textContent = cue.text;
    return sound.playCue(endingVoiceUrl(cue.lineId), cue.text, {
      onStart: () => {
        if (!settled) mouth.dataset.talking = "yes";
      },
      onEnd: () => {
        mouth.dataset.talking = "no";
      },
    });
  };

  const renderTyped = () => {
    progress.dataset.typed = typed;
    progress.textContent = typed;
  };

  const openTyping = () => {
    if (typedDone || typing || settled) return;
    typing = true;
    sound.stopVoice();
    mouth.dataset.talking = "no";
    card.hidden = false;
    band.hidden = true;
    renderTyped();
    if (!resolveTyping) {
      void new Promise<void>((resolve) => {
        resolveTyping = resolve;
      });
    }
  };

  const closeTyping = () => {
    typedDone = true;
    typing = false;
    card.hidden = true;
    band.hidden = false;
    const done = resolveTyping;
    resolveTyping = null;
    done?.();
  };

  const onKey = (event: KeyboardEvent) => {
    if (!typing || settled) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== " " && event.key.length !== 1) return;
    event.preventDefault();
    const next = nextTyped(typed, event.key);
    if (next === typed) {
      const playing = !!(heckle && !heckle.paused && !heckle.ended);
      const cue = nextHeckle(playing, heckleIndex);
      if (cue) {
        heckleIndex = cue.index;
        const audio = new Audio(cue.url);
        heckle = audio;
        void audio.play().catch(() => undefined);
      }
      return;
    }
    typed = next;
    sound.ok();
    renderTyped();
    if (typed.length < MASTER_LINE.length) return;
    closeTyping();
    sound.win();
    if (stillsMode || video.error) return;
    try {
      video.currentTime = TYPING_PAUSE_MS / 1000;
    } catch {
      /* the film will resume from wherever it is held */
    }
    void video.play().catch(() => undefined);
  };

  const tick = () => {
    if (settled || stillsMode || typing || video.error) return;
    const ms = video.currentTime * 1000;
    if (!typedDone && ms >= holdMs) {
      video.pause();
      try {
        if (video.currentTime * 1000 > holdMs + 80) video.currentTime = holdMs / 1000;
      } catch {
        /* keep the held frame */
      }
      openTyping();
      return;
    }
    for (const cue of ENDING_CUES) {
      if (played.has(cue.lineId)) continue;
      if (!typedDone && cue.atMs >= TYPING_PAUSE_MS) continue;
      if (ms + 50 < cue.atMs) continue;
      played.add(cue.lineId);
      if (ms <= cue.atMs + cue.durMs + 1500) void speakCue(cue);
    }
  };

  const timer = window.setInterval(tick, 40);
  video.addEventListener("timeupdate", tick);
  video.addEventListener("ended", () => {
    if (settled || !typedDone) return;
    finish("done");
  });

  const runStills = async () => {
    if (settled || stillsMode) return;
    stillsMode = true;
    video.remove();
    let index = 0;
    for (const cue of cuesBeforeTyping()) {
      if (settled) return;
      paintStill(index);
      index += 1;
      await speakCue(cue);
    }
    if (settled) return;
    openTyping();
    await new Promise<void>((resolve) => {
      if (typedDone || settled) {
        resolve();
        return;
      }
      const previous = resolveTyping;
      resolveTyping = () => {
        previous?.();
        resolve();
      };
    });
    if (settled) return;
    for (const cue of cuesAfterTyping()) {
      if (settled) return;
      paintStill(index);
      index += 1;
      await speakCue(cue);
    }
    finish("done");
  };

  video.addEventListener("error", () => {
    void runStills();
  });
  window.addEventListener("keydown", onKey);
  back.addEventListener("click", () => finish("leave"));
  skip?.addEventListener("click", () => finish("done"));

  const started = video.play();
  if (started && typeof started.catch === "function") {
    started.catch(() => {
      window.setTimeout(() => {
        if (video.error) {
          void runStills();
          return;
        }
        void video.play().catch(() => {
          void runStills();
        });
      }, 300);
    });
  }

  return new Promise((resolve) => {
    resolveEnd = resolve;
  });
}
