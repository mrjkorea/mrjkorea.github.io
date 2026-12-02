import type { Soundboard } from "./audio";
import { waitForFilmTime } from "./film-time";
import { DRONE_HOLD_URL, MAGNET_URL } from "./media";
import type { ScriptLine } from "./script";
import { t } from "./i18n";

export type MomentEnd = "done" | "leave";

export type MomentOptions = {
  lines: ScriptLine[];
  messages: Record<string, string>;
  sound: Soundboard;
  filmUrl: string | null;
  stillFor: (line: ScriptLine, index: number) => string;
  voiceFor: (line: ScriptLine) => string[];
  variant: "plain" | "arrival" | "key-won" | "history";
  /** Used when a listed film fails to play. */
  fallbackVariant?: "arrival" | "key-won";
  keycapLabel?: string;
  moment: string;
  caption: (line: ScriptLine) => string;
};

function el(className?: string): HTMLDivElement {
  const node = document.createElement("div");
  if (className) node.className = className;
  return node;
}

/**
 * Play lines on the film clock. A line with at_ms starts when the film reaches
 * that time, even if the previous voice is still going. With no film, each
 * line waits for the previous voice.
 */
export function playCuedLines(args: {
  lines: { atMs?: number | null }[];
  film: () => HTMLMediaElement | null;
  cancelled: () => boolean;
  stopVoice: () => void;
  present: (index: number) => void;
  playVoice: (index: number) => Promise<void>;
  onDone: () => void;
}): void {
  let token = 0;
  const run = (index: number): void => {
    if (args.cancelled()) return;
    const my = ++token;
    args.stopVoice();
    if (index >= args.lines.length) {
      args.onDone();
      return;
    }
    const go = async () => {
      await new Promise((resolve) => {
        if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve(undefined));
        else resolve(undefined);
      });
      if (my !== token || args.cancelled()) return;
      const at = args.lines[index]?.atMs;
      const filmNow = args.film();
      if (filmNow && at) await waitForFilmTime(filmNow, at, () => my !== token || args.cancelled());
      if (my !== token || args.cancelled()) return;
      args.present(index);
      const nextAt = args.lines[index + 1]?.atMs;
      const live = args.film();
      const voice = args.playVoice(index);
      if (live && nextAt) {
        await waitForFilmTime(live, nextAt, () => my !== token || args.cancelled());
        if (my !== token || args.cancelled()) return;
        run(index + 1);
        return;
      }
      await voice;
      if (my !== token || args.cancelled()) return;
      run(index + 1);
    };
    void go();
  };
  run(0);
}

let primedFilm: HTMLVideoElement | null = null;

/** Call during the Start tap, before any await, so Safari will play the film. */
export function primeFilm(url: string): void {
  if (!url || typeof document === "undefined") return;
  const video = document.createElement("video");
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.preload = "auto";
  video.src = url;
  video.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none";
  document.body.append(video);
  void video.play().catch(() => undefined);
  if (primedFilm && primedFilm !== video) {
    primedFilm.pause();
    primedFilm.remove();
  }
  primedFilm = video;
}

function claimPrimedFilm(url: string): HTMLVideoElement | null {
  const video = primedFilm;
  if (!video) return null;
  primedFilm = null;
  const wanted = new URL(url, document.baseURI).href;
  if (video.currentSrc && video.currentSrc !== wanted && video.src !== wanted) {
    video.pause();
    video.remove();
    return null;
  }
  video.style.cssText = "";
  return video;
}

function armFilm(film: HTMLVideoElement, stage: HTMLElement): void {
  const show = () => stage.classList.add("is-playing");
  film.addEventListener("playing", show);
  if (!film.paused && film.currentTime > 0) show();
  const attempt = () => {
    const pending = film.play();
    if (pending && typeof pending.catch === "function") {
      pending.catch(() => {
        if (film.error || !film.isConnected) return;
        window.setTimeout(() => {
          if (!film.isConnected || film.error || !film.paused) return;
          void film.play().catch(() => undefined);
        }, 250);
      });
    }
  };
  attempt();
  film.addEventListener("canplay", () => {
    if (film.paused) void film.play().catch(() => undefined);
  });
}

function paintStill(scene: HTMLElement, url: string): void {
  let img = scene.querySelector<HTMLImageElement>("img.still");
  if (!img) {
    img = document.createElement("img");
    img.className = "still";
    img.alt = "";
    scene.append(img);
  }
  if (img.src !== new URL(url, document.baseURI).href && img.getAttribute("src") !== url) img.src = url;
}

export function playMoment(host: HTMLElement, options: MomentOptions): Promise<MomentEnd> {
  host.replaceChildren();
  const stage = el(`stage film ${options.variant}`);
  stage.dataset.moment = options.moment;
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
  const mountHold = (variant: "arrival" | "key-won") => {
    if (scene.querySelector(".hold")) return;
    const hold = document.createElement("img");
    hold.className = "hold";
    hold.alt = "";
    hold.src = DRONE_HOLD_URL;
    scene.append(hold);
    if (variant !== "key-won") return;
    const magnet = document.createElement("img");
    magnet.className = "magnet";
    magnet.alt = "";
    magnet.src = MAGNET_URL;
    const cap = el("keycap pull");
    cap.dataset.keycap = options.keycapLabel ?? "";
    cap.textContent = options.keycapLabel ?? "";
    cap.addEventListener("animationend", () => stage.classList.add("hold-empty"));
    scene.append(magnet, cap);
  };
  if (options.variant === "arrival" || options.variant === "key-won") mountHold(options.variant);
  const band = el("caption");
  const copy = document.createElement("p");
  band.append(copy);
  const bar = el("bar");
  const back = document.createElement("button");
  back.type = "button";
  back.dataset.back = "1";
  back.textContent = t(options.messages, "ui.back");
  const skip = document.createElement("button");
  skip.type = "button";
  skip.dataset.skip = "1";
  skip.textContent = t(options.messages, "ui.skip");
  bar.append(back, skip);
  stage.append(scene, band, bar);
  host.append(stage);

  let film: HTMLVideoElement | null = null;
  if (options.filmUrl) {
    film = claimPrimedFilm(options.filmUrl) ?? document.createElement("video");
    film.className = "film";
    film.muted = true;
    film.defaultMuted = true;
    film.playsInline = true;
    film.setAttribute("muted", "");
    film.setAttribute("playsinline", "");
    film.setAttribute("webkit-playsinline", "");
    film.preload = "auto";
    if (film.getAttribute("src") !== options.filmUrl) film.src = options.filmUrl;
    film.addEventListener("error", () => {
      film?.remove();
      film = null;
      stage.classList.remove("is-playing");
      if (options.fallbackVariant) mountHold(options.fallbackVariant);
      const line = options.lines[0];
      if (line) paintStill(scene, options.stillFor(line, 0));
    });
    scene.append(film);
    armFilm(film, stage);
  }

  let settled = false;
  let resolveRef: (reason: MomentEnd) => void = () => undefined;
  const finish = (reason: MomentEnd) => {
    if (settled) return;
    settled = true;
    options.sound.stopVoice();
    if (film) {
      film.pause();
      film.removeAttribute("src");
      film.load();
    }
    resolveRef(reason);
  };
  back.addEventListener("click", () => finish("leave"));
  skip.addEventListener("click", () => finish("done"));

  if (options.lines.length === 0) {
    paintStill(scene, options.stillFor({ sceneNote: "", text: "" } as ScriptLine, 0));
    copy.textContent = "";
    // A film with no lines (the arrival) plays to its end; no film: a short still.
    const startedAt = Date.now();
    const poll = () => {
      if (settled) return;
      if (!film || film.ended || Date.now() - startedAt > 15000) {
        finish("done");
        return;
      }
      window.setTimeout(poll, 250);
    };
    window.setTimeout(poll, film ? 250 : 600);
  } else {
    playCuedLines({
      lines: options.lines,
      film: () => film,
      cancelled: () => settled,
      stopVoice: () => options.sound.stopVoice(),
      present: (index) => {
        const line = options.lines[index];
        if (!line) return;
        paintStill(scene, options.stillFor(line, index));
        copy.textContent = options.caption(line);
        name.textContent = line.speaker;
        who.hidden = false;
        mouth.dataset.talking = "no";
      },
      playVoice: (index) => {
        const line = options.lines[index];
        if (!line) return Promise.resolve();
        return options.sound.playCue(options.voiceFor(line), options.caption(line), {
          onStart: () => {
            mouth.dataset.talking = "yes";
          },
          onEnd: () => {
            mouth.dataset.talking = "no";
          },
        });
      },
      onDone: () => finish("done"),
    });
  }

  return new Promise((resolve) => {
    resolveRef = resolve;
  });
}
