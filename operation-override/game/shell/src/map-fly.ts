import type { Soundboard } from "./audio";
import { BALLOON_URL } from "./media";
import { asset } from "./media";
import { spotFor, mapSpots, type Spot } from "./places";
import { droneArc, flyArc } from "./travel";
import { teacherSignedIn } from "./teacher";

export type TravelEnd = "done" | "leave";

function el(className: string): HTMLElement {
  const node = document.createElement("div");
  node.className = className;
  return node;
}

/** PR2 balloon arc, used when map/map.js has not landed. */
export function runBalloon(host: HTMLElement, fromId: string, toId: string, doneIds: readonly string[], caption: string, sound: Soundboard, labels: { skip: string; back: string }): Promise<TravelEnd> {
  const from = fromId === "home" ? spotFor("home") : spotFor(fromId);
  const to = spotFor(toId);
  host.replaceChildren();
  const stage = el("stage map");
  stage.dataset.moment = "fly";
  const scene = el("scene");
  const world = el("map-world");
  world.style.backgroundImage = `url("${asset("map/world-map.webp")}")`;
  const fit = () => {
    const box = scene.getBoundingClientRect();
    const ratio = 16 / 9;
    let width = box.width;
    let height = width / ratio;
    if (height > box.height) {
      height = box.height;
      width = height * ratio;
    }
    world.style.width = `${width}px`;
    world.style.height = `${height}px`;
  };
  for (const [id, spot] of Object.entries(mapSpots())) {
    if (id === "home") continue;
    const dot = document.createElement("i");
    dot.className = `spot${doneIds.includes(id) ? " done" : ""}${id === toId ? " here" : ""}`;
    dot.style.left = `${spot[0]}%`;
    dot.style.top = `${spot[1]}%`;
    world.append(dot);
  }
  const drone = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  drone.setAttribute("class", "token drone");
  drone.setAttribute("viewBox", "0 0 64 52");
  drone.setAttribute("aria-hidden", "true");
  drone.innerHTML = `<g fill="none" stroke="#5c6b73" stroke-width="2.4" stroke-linecap="round">
      <line x1="14" y1="12" x2="28" y2="22"/><line x1="50" y1="12" x2="36" y2="22"/>
      <line x1="14" y1="30" x2="28" y2="22"/><line x1="50" y1="30" x2="36" y2="22"/>
    </g>
    <ellipse cx="14" cy="12" rx="8" ry="3.2" fill="#e7eef2"/>
    <ellipse cx="50" cy="12" rx="8" ry="3.2" fill="#e7eef2"/>
    <rect x="24" y="16" width="16" height="12" rx="3" fill="#f4e27a"/>
    <circle cx="32" cy="22" r="2.6" fill="#6b4bb5"/>`;
  const balloon = document.createElement("i");
  balloon.className = "token balloon";
  const img = document.createElement("img");
  img.alt = "";
  img.src = BALLOON_URL;
  img.addEventListener("error", () => balloon.classList.add("is-drawn"));
  balloon.append(img);
  const place = (node: HTMLElement | SVGSVGElement, spot: Spot) => {
    node.style.left = `${spot[0]}%`;
    node.style.top = `${spot[1]}%`;
  };
  place(balloon, flyArc(from, to, 0));
  place(drone, droneArc(from, to, 0));
  world.append(drone, balloon);
  scene.append(world);
  const band = el("subtitle");
  const copy = document.createElement("p");
  copy.textContent = caption;
  band.append(copy);
  stage.append(scene, band);
  host.append(stage);
  fit();
  requestAnimationFrame(fit);
  const onResize = () => fit();
  window.addEventListener("resize", onResize);
  let settled = false;
  let frame = 0;
  let resolveRef: (reason: TravelEnd) => void = () => undefined;
  const finish = (reason: TravelEnd) => {
    if (settled) return;
    settled = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", onResize);
    sound.stopWind();
    resolveRef(reason);
  };
  const back = document.createElement("button");
  back.type = "button";
  back.dataset.back = "1";
  back.textContent = labels.back;
  back.addEventListener("click", () => finish("leave"));
  const bar = el("bar");
  bar.append(back);
  if (teacherSignedIn()) {
    const skip = document.createElement("button");
    skip.type = "button";
    skip.dataset.skip = "1";
    skip.textContent = labels.skip;
    skip.addEventListener("click", () => finish("done"));
    bar.append(skip);
  }
  stage.append(bar);
  const started = performance.now();
  const duration = 4200;
  sound.playArea("map");
  sound.startWind();
  const tick = (now: number) => {
    const t = Math.min(1, (now - started) / duration);
    const ease = t * t * (3 - 2 * t);
    place(balloon, flyArc(from, to, ease));
    place(drone, droneArc(from, to, ease));
    if (t < 1 && !settled) frame = requestAnimationFrame(tick);
    else if (!settled) finish("done");
  };
  frame = requestAnimationFrame(tick);
  return new Promise((resolve) => {
    resolveRef = resolve;
  });
}

export async function flyTo(host: HTMLElement, fromId: string, toId: string, doneIds: readonly string[], caption: string, sound: Soundboard, labels: { skip: string; back: string }): Promise<TravelEnd> {
  try {
    const href = new URL("map/map.js", document.baseURI).href;
    const mod = (await import(/* @vite-ignore */ href)) as {
      flyTo?: (host: HTMLElement, fromId: string, toId: string, opts: { balloonUrl: string; visited?: readonly string[] }) => Promise<TravelEnd>;
    };
    if (typeof mod.flyTo === "function") {
      const result = await mod.flyTo(host, fromId, toId, { balloonUrl: BALLOON_URL, visited: [...doneIds] });
      if (result === "done" || result === "leave") return result;
    }
  } catch {
    /* map.js is owned by the map agent and may not be here yet */
  }
  return runBalloon(host, fromId, toId, doneIds, caption, sound, labels);
}
