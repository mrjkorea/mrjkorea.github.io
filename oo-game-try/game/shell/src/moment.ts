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
    film = document.createElement("video");
    film.className = "film";
    film.muted = true;
    film.playsInline = true;
    film.preload = "auto";
    film.src = options.filmUrl;
    film.addEventListener("error", () => {
      film?.remove();
      film = null;
      if (options.fallbackVariant) mountHold(options.fallbackVariant);
      const line = options.lines[0];
      if (line) paintStill(scene, options.stillFor(line, 0));
    });
    scene.append(film);
    void film.play().catch(() => {
      film?.remove();
      film = null;
    });
  }

  let settled = false;
  let token = 0;
  let resolveRef: (reason: MomentEnd) => void = () => undefined;
  const finish = (reason: MomentEnd) => {
    if (settled) return;
    settled = true;
    token += 1;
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

  const show = (index: number) => {
    const line = options.lines[index];
    const my = ++token;
    options.sound.stopVoice();
    if (!line) {
      finish("done");
      return;
    }
    const still = options.stillFor(line, index);
    paintStill(scene, still);
    copy.textContent = options.caption(line);
    name.textContent = line.speaker;
    who.hidden = false;
    mouth.dataset.talking = "no";
    const after = () => {
      if (my !== token || settled) return;
      show(index + 1);
    };
    const run = async () => {
      await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
      if (my !== token || settled) return;
      if (film && line.atMs) await waitForFilmTime(film, line.atMs, () => my !== token || settled);
      if (my !== token || settled) return;
      await options.sound.playCue(options.voiceFor(line), options.caption(line), {
        onStart: () => {
          if (my === token) mouth.dataset.talking = "yes";
        },
        onEnd: () => {
          mouth.dataset.talking = "no";
        },
      });
      after();
    };
    void run();
  };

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
    show(0);
  }

  return new Promise((resolve) => {
    resolveRef = resolve;
  });
}
