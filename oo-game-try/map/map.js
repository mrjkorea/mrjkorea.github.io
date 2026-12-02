/**
 * Balloon travel between the 40 places.
 *
 * The story shell calls flyTo(host, fromId, toId, opts). The screen stays up
 * until a tap, Enter, or Space ("done") or Leave / Escape ("leave"). Nothing
 * on this screen uses a countdown. Dad and the boy ride in the balloon.
 * The drone flies ahead on its own. There is no walking between countries.
 *
 * fromId / toId: "home", "L01".."L40", or "1".."40". The opening flight is
 * flyTo(host, "home", "L01"). Home is not in map-pins.json. Its spot is the
 * engine map at content/map-spots.json (commit 377e03d): 18% across, 42% down.
 */
import { FALLBACK_PINS } from "./pins-fallback.js";

const SVG = "http://www.w3.org/2000/svg";

/** @type {[number, number]} percent of the 1280×720 map */
export const HOME_PERCENT = [18, 42];

export const PROGRESS_KEY = "oo-game-try-progress-v1";

export const COPY = {
  subtitle: "Dad and the boy ride in the balloon. The drone flies ahead.",
  continue: "We're here",
  leave: "Leave",
  home: "Home",
  notFound: "NOT FOUND",
};

const moduleDir = import.meta.url;

export const ASSETS = {
  pins: new URL("../../operation-override/assets/map/map-pins.json", moduleDir).href,
  still: new URL("../../operation-override/assets/map/world-map.webp", moduleDir).href,
  drone: new URL("../../operation-override/assets/sprites/drone-stage-hover.webp", moduleDir).href,
  balloon: [
    new URL("../../operation-override-media/game-try/sprites/balloon-map.webp", moduleDir).href,
    "https://mrjkorea.github.io/operation-override-media/game-try/sprites/balloon-map.webp",
  ],
  loop: [
    new URL("../../operation-override-media/game-try/map/world-map-loop.mp4", moduleDir).href,
    "https://mrjkorea.github.io/operation-override-media/game-try/map/world-map-loop.mp4",
  ],
};

const flights = new WeakMap();

/**
 * Quadratic arc above the straight line. Screen y grows downward, so the
 * middle of the path is the smaller y. Same curve as the story-try engine.
 * @param {[number, number]} from
 * @param {[number, number]} to
 * @param {number} t
 * @returns {[number, number]}
 */
export function flyArc(from, to, t) {
  const clamped = Math.min(1, Math.max(0, t));
  const lift = Math.min(22, 7 + Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.22);
  const cx = (from[0] + to[0]) / 2;
  const cy = (from[1] + to[1]) / 2 - lift;
  const u = 1 - clamped;
  const x = u * u * from[0] + 2 * u * clamped * cx + clamped * clamped * to[0];
  const y = u * u * from[1] + 2 * u * clamped * cy + clamped * clamped * to[1];
  return [x, y];
}

/** The drone leads along the same arc and sits a little higher than the basket. */
export function droneArc(from, to, t) {
  const lead = flyArc(from, to, Math.min(1, t + 0.16));
  return [lead[0], lead[1] - 3.2];
}

export function controlPoint(from, to) {
  const lift = Math.min(22, 7 + Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.22);
  return [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - lift];
}

/** @param {unknown} id */
export function normalizeId(id) {
  if (id == null) return "home";
  const text = String(id).trim();
  if (!text) return "home";
  const lower = text.toLowerCase();
  if (lower === "home" || lower === "opening" || lower === "start") return "home";
  const match = lower.match(/^l?(\d{1,2})$/);
  if (!match) return text;
  const n = Number(match[1]);
  if (n < 1 || n > 40) return text;
  return `L${String(n).padStart(2, "0")}`;
}

/**
 * @param {{ width?: number, height?: number, places?: { id: string, x: number, y: number }[] }} sheet
 * @param {unknown} id
 * @returns {[number, number] | null}
 */
export function spotFor(sheet, id) {
  const key = normalizeId(id);
  if (key === "home") return HOME_PERCENT.slice();
  const pin = (sheet?.places || []).find((place) => place.id === key);
  if (!pin) return null;
  const width = sheet.width || 1280;
  const height = sheet.height || 720;
  return [(pin.x / width) * 100, (pin.y / height) * 100];
}

/**
 * @param {HTMLElement} host
 * @param {string | number | null | undefined} fromId
 * @param {string | number | null | undefined} toId
 * @param {object} [opts]
 * @param {string[]} [opts.visited] lesson ids that already show a blank keycap
 * @param {{ places: object[], width?: number, height?: number }} [opts.pins]
 * @param {string} [opts.pinsUrl]
 * @param {boolean} [opts.reducedMotion]
 * @param {"ltr" | "rtl"} [opts.dir]
 * @param {string} [opts.lang]
 * @param {Record<string, string>} [opts.names] localized place names
 * @param {{ title?: string, subtitle?: string, continue?: string, leave?: string, home?: string, notFound?: string }} [opts.text]
 * @returns {Promise<"done" | "leave">}
 */
export async function flyTo(host, fromId, toId, opts) {
  if (!host || typeof host.append !== "function" || typeof host.replaceChildren !== "function") {
    throw new Error("flyTo host must be an element");
  }
  const options = opts && typeof opts === "object" ? opts : {};
  const previous = flights.get(host);
  if (previous) previous("leave");

  let settled = false;
  let stage = null;
  const cleanups = [];
  let resolvePromise = () => {};
  let rejectPromise = () => {};
  const promise = new Promise((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });

  const finish = (reason) => {
    if (settled) return;
    settled = true;
    if (flights.get(host) === finish) flights.delete(host);
    for (const fn of cleanups) {
      try { fn(); } catch { /* listener already gone */ }
    }
    if (stage && typeof stage.remove === "function") stage.remove();
    resolvePromise(reason === "leave" ? "leave" : "done");
  };
  flights.set(host, finish);

  try {
    const sheet = await sheetFor(options);
    if (settled) return promise;
    stage = mount(host, sheet, fromId, toId, options, finish, cleanups);
  } catch (error) {
    if (flights.get(host) === finish) flights.delete(host);
    if (!settled) {
      settled = true;
      rejectPromise(error);
    }
  }
  return promise;
}

async function sheetFor(options) {
  if (options.pins && Array.isArray(options.pins.places) && options.pins.places.length) {
    return options.pins;
  }
  const urls = [];
  if (options.pinsUrl) urls.push(options.pinsUrl);
  urls.push(ASSETS.pins);
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const data = await response.json();
      if (data && Array.isArray(data.places) && data.places.length) return data;
    } catch {
      /* the snapshot below still draws the map */
    }
  }
  return FALLBACK_PINS;
}

function mount(host, sheet, fromId, toId, options, finish, cleanups) {
  ensureCss();
  const fromKey = normalizeId(fromId);
  const toKey = normalizeId(toId);
  const fromSpot = spotFor(sheet, fromKey) || HOME_PERCENT.slice();
  const foundTo = spotFor(sheet, toKey);
  const toSpot = foundTo || fromSpot.slice();
  const missingTo = !foundTo;
  const reduced = missingTo || wantsReduced(options);
  const visited = new Set(visitedIds(options));
  const toPin = (sheet.places || []).find((place) => place.id === toKey) || null;
  const text = copyFor(options, toPin, toKey);
  const dir = options.dir === "rtl" || documentDir() === "rtl" ? "rtl" : "ltr";

  const section = el("section", "oo-map");
  section.dataset.ooFrom = fromKey;
  section.dataset.ooTo = toKey;
  section.dataset.ooMotion = reduced ? "reduced" : "fly";
  section.dataset.ooMissing = missingTo ? "1" : "0";
  if (reduced) section.classList.add("is-reduced");
  section.setAttribute("role", "region");
  section.setAttribute("dir", dir);
  section.setAttribute("aria-label", `${text.title}. ${text.subtitle}`);
  if (options.lang) section.setAttribute("lang", String(options.lang));

  const leave = el("button", "oo-leave");
  leave.type = "button";
  leave.dataset.ooLeave = "1";
  leave.textContent = text.leave;
  leave.addEventListener("click", (event) => {
    if (event && typeof event.stopPropagation === "function") event.stopPropagation();
    finish("leave");
  });

  const stage = el("div", "oo-map-stage");
  const fitBox = el("div", "oo-map-fit");
  const world = el("div", "oo-map-world");
  world.dir = "ltr";
  world.style.backgroundImage = `url("${ASSETS.still}")`;

  const still = el("img", "oo-map-still");
  still.alt = "";
  still.decoding = "async";
  still.src = ASSETS.still;
  world.append(still);

  const route = document.createElementNS(SVG, "svg");
  route.setAttribute("class", "oo-route");
  route.setAttribute("viewBox", "0 0 100 100");
  route.setAttribute("preserveAspectRatio", "none");
  route.setAttribute("aria-hidden", "true");
  if (!missingTo) {
    const curve = controlPoint(fromSpot, toSpot);
    const d = `M ${num(fromSpot[0])} ${num(fromSpot[1])} Q ${num(curve[0])} ${num(curve[1])} ${num(toSpot[0])} ${num(toSpot[1])}`;
    for (const name of ["oo-route-shadow", "oo-route-line"]) {
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("class", name);
      path.setAttribute("d", d);
      route.append(path);
    }
  }
  world.append(route);

  for (const place of sheet.places || []) {
    const spot = spotFor(sheet, place.id);
    if (!spot) continue;
    const pin = el("span", "oo-pin");
    pin.dataset.ooPin = place.id;
    pin.style.left = pct(spot[0]);
    pin.style.top = pct(spot[1]);
    pin.title = place.name && place.place && place.name !== place.place
      ? `${place.name}, ${place.place}`
      : (place.place || place.name || place.id);
    if (visited.has(place.id)) {
      pin.classList.add("is-visited");
      const stamp = el("span", "oo-stamp");
      stamp.dataset.ooStamp = place.id;
      stamp.setAttribute("aria-hidden", "true");
      pin.append(stamp);
    } else {
      pin.append(el("span", "oo-dot"));
    }
    if (place.id === toKey) pin.classList.add("is-here");
    world.append(pin);
  }

  if (fromKey === "home") {
    const home = el("span", "oo-home");
    home.dataset.ooHome = "1";
    home.style.left = pct(HOME_PERCENT[0]);
    home.style.top = pct(HOME_PERCENT[1]);
    home.append(el("span", "oo-dot"));
    const homeLabel = el("span", "oo-flag");
    homeLabel.textContent = text.home;
    home.append(homeLabel);
    world.append(home);
  }

  if (toPin) {
    const flag = el("span", "oo-flag oo-flag-to");
    flag.dataset.ooFlag = toKey;
    flag.textContent = shortName(toPin, toKey, options);
    flag.style.left = pct(toSpot[0]);
    flag.style.top = pct(toSpot[1]);
    if (toSpot[1] > 76) flag.classList.add("is-side");
    if (toSpot[0] > 86) flag.classList.add("is-left");
    world.append(flag);
  }

  const droneParts = token("oo-drone");
  const drone = droneParts.node;
  drone.dataset.ooDrone = "1";
  attachSprite(drone, droneParts.img, [ASSETS.drone]);

  const balloonParts = token("oo-balloon");
  const balloon = balloonParts.node;
  balloon.dataset.ooBalloon = "1";
  attachSprite(balloon, balloonParts.img, ASSETS.balloon);
  if (toSpot[0] < fromSpot[0] - 0.4) {
    balloon.classList.add("face-left");
    drone.classList.add("face-left");
  }
  world.append(drone, balloon);

  fitBox.append(world);
  stage.append(fitBox);

  const dock = el("div", "oo-dock");
  const title = el("h2", "oo-title");
  title.dataset.ooTitle = "1";
  title.textContent = text.title;
  const subtitle = el("p", "oo-subtitle");
  subtitle.textContent = text.subtitle;
  const button = el("button", "oo-continue");
  button.type = "button";
  button.dataset.ooContinue = "1";
  button.textContent = text.continue;
  dock.append(title, subtitle, button);

  section.append(leave, stage, dock);
  section.addEventListener("click", (event) => {
    const target = event && event.target;
    if (target && typeof target.closest === "function" && target.closest("[data-oo-leave]")) return;
    finish("done");
  });

  host.replaceChildren(section);

  let progress = reduced ? 1 : 0;
  let frame = 0;
  const place = (t) => {
    progress = t;
    const basket = flyArc(fromSpot, toSpot, t);
    const lead = droneArc(fromSpot, toSpot, t);
    balloon.style.left = pct(basket[0]);
    balloon.style.top = pct(basket[1]);
    const worldBox = world.getBoundingClientRect();
    const balloonBox = balloon.getBoundingClientRect();
    let droneTop = lead[1] - 18;
    let nudge = droneNudge(world, balloon, fromSpot, toSpot);
    if (worldBox.height > 8 && balloonBox.height > 8 && balloonBox.height < worldBox.height * 0.6) {
      const gap = 36;
      droneTop = ((balloonBox.top - gap - worldBox.top) / worldBox.height) * 100;
    }
    if (droneTop < 4) {
      droneTop = 4;
      const dir = Math.sign(toSpot[0] - fromSpot[0]) || 1;
      const beside = dir * Math.max(balloonBox.width, 48) * 1.25;
      if (Math.abs(beside) > Math.abs(nudge)) nudge = beside;
    }
    drone.style.left = pct(lead[0]);
    drone.style.top = pct(clamp(droneTop, 4, 92));
    drone.style.marginLeft = `${nudge}px`;
  };

  const fit = () => {
    const box = fitBox.getBoundingClientRect();
    if (!box || box.width < 8 || box.height < 8) return false;
    const ratio = 16 / 9;
    let width = box.width;
    let height = width / ratio;
    if (height > box.height) {
      height = box.height;
      width = height * ratio;
    }
    world.style.width = `${Math.floor(width)}px`;
    world.style.height = `${Math.floor(height)}px`;
    return true;
  };

  const refit = () => {
    if (fit()) place(progress);
  };
  refit();
  let tries = 0;
  const retryFit = () => {
    if (section.dataset.ooClosed === "1") return;
    if (fit()) {
      place(progress);
      return;
    }
    tries += 1;
    if (tries < 8 && typeof globalThis.requestAnimationFrame === "function") {
      globalThis.requestAnimationFrame(retryFit);
    }
  };
  if (typeof globalThis.requestAnimationFrame === "function") globalThis.requestAnimationFrame(retryFit);

  const onResize = () => refit();
  window.addEventListener("resize", onResize);
  cleanups.push(() => window.removeEventListener("resize", onResize));
  if (typeof globalThis.ResizeObserver === "function") {
    const observer = new ResizeObserver(() => refit());
    observer.observe(fitBox);
    cleanups.push(() => observer.disconnect());
  }

  balloonParts.img.addEventListener("load", () => place(progress));

  if (!reduced) startFlight();
  else {
    place(1);
    section.classList.add("is-landed");
  }

  if (!reduced) attachLoop(world, cleanups);

  const onKey = (event) => {
    if (!event || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Escape") {
      if (typeof event.preventDefault === "function") event.preventDefault();
      finish("leave");
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target;
    if (target && typeof target.closest === "function" && target.closest("[data-oo-leave]")) return;
    if (typeof event.preventDefault === "function") event.preventDefault();
    finish("done");
  };
  window.addEventListener("keydown", onKey);
  cleanups.push(() => window.removeEventListener("keydown", onKey));
  cleanups.push(() => { section.dataset.ooClosed = "1"; });
  cleanups.push(() => {
    if (frame && typeof globalThis.cancelAnimationFrame === "function") {
      globalThis.cancelAnimationFrame(frame);
    }
  });

  try { button.focus(); } catch { /* the tap target is still on screen */ }

  function startFlight() {
    place(0);
    const raf = globalThis.requestAnimationFrame;
    if (typeof raf !== "function") {
      place(1);
      section.classList.add("is-landed");
      return;
    }
    const duration = flightMs(fromSpot, toSpot);
    const started = now();
    const tick = (time) => {
      if (section.dataset.ooClosed === "1") return;
      const t = Math.min(1, (time - started) / duration);
      const ease = t * t * (3 - 2 * t);
      place(ease);
      if (t < 1) frame = raf(tick);
      else section.classList.add("is-landed");
    };
    frame = raf(tick);
  }

  return section;
}

function startNothing() {}

function token(className) {
  const node = el("span", `oo-token ${className}`);
  const bob = el("span", "oo-bob");
  const img = el("img", "oo-sprite");
  img.alt = "";
  img.decoding = "async";
  const draw = el("span", "oo-draw");
  draw.setAttribute("aria-hidden", "true");
  bob.append(img, draw);
  node.append(bob);
  return { node, img };
}

function attachSprite(tokenNode, img, urls) {
  let index = 0;
  const sources = urls.filter(Boolean);
  const step = () => {
    index += 1;
    if (index < sources.length) queueMicrotask(() => { img.src = sources[index]; });
    else tokenNode.classList.add("is-fallback");
  };
  img.addEventListener("error", step);
  if (sources.length) img.src = sources[0];
  else tokenNode.classList.add("is-fallback");
}

function attachLoop(world, cleanups) {
  const video = el("video", "oo-map-video");
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.autoplay = true;
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("aria-hidden", "true");
  const sources = ASSETS.loop.filter(Boolean);
  let index = 0;
  let dead = false;
  const giveUp = () => {
    if (dead) return;
    dead = true;
    video.classList.remove("is-on");
    if (typeof video.remove === "function") video.remove();
  };
  const arm = () => {
    if (dead) return;
    if (index >= sources.length) {
      giveUp();
      return;
    }
    const src = sources[index];
    index += 1;
    queueMicrotask(() => {
      if (!dead) video.src = src;
    });
  };
  video.addEventListener("error", () => queueMicrotask(arm));
  video.addEventListener("loadeddata", () => {
    if (dead) return;
    const pending = typeof video.play === "function" ? video.play() : null;
    if (pending && typeof pending.then === "function") {
      pending.then(() => { if (!dead) video.classList.add("is-on"); }).catch(() => video.classList.remove("is-on"));
    } else {
      video.classList.add("is-on");
    }
  });
  const route = typeof world.querySelector === "function" ? world.querySelector(".oo-route") : null;
  if (route && typeof world.insertBefore === "function") world.insertBefore(video, route);
  else world.append(video);
  if (sources.length) video.src = sources[index++];
  else giveUp();
  cleanups.push(() => {
    dead = true;
    try { if (typeof video.pause === "function") video.pause(); } catch { /* already stopped */ }
  });
}

function droneNudge(world, balloon, from, to) {
  const worldBox = world.getBoundingClientRect();
  const balloonBox = balloon.getBoundingClientRect();
  if (!worldBox || !balloonBox || worldBox.width < 8 || balloonBox.width < 8) return 0;
  if (balloonBox.width / worldBox.width > 0.5) return 0;
  const dir = Math.sign(to[0] - from[0]) || 1;
  return dir * balloonBox.width * 0.95;
}

function flightMs(from, to) {
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return Math.round(Math.min(5200, Math.max(2200, 1600 + dist * 42)));
}

function wantsReduced(options) {
  if (typeof options.reducedMotion === "boolean") return options.reducedMotion;
  try {
    const query = globalThis.matchMedia || globalThis.window?.matchMedia;
    if (typeof query !== "function") return false;
    return Boolean(query.call(globalThis, "(prefers-reduced-motion: reduce)").matches);
  } catch {
    return false;
  }
}

function visitedIds(options) {
  if (Array.isArray(options.visited)) return options.visited.map((id) => normalizeId(id));
  return readStoredVisited();
}

function readStoredVisited() {
  try {
    const store = globalThis.localStorage;
    if (!store || typeof store.getItem !== "function") return [];
    const raw = store.getItem(PROGRESS_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    const list = Array.isArray(data) ? data
      : Array.isArray(data?.doneIds) ? data.doneIds
      : Array.isArray(data?.visited) ? data.visited
      : Array.isArray(data?.stamps) ? data.stamps
      : [];
    return list.map((id) => normalizeId(id));
  } catch {
    return [];
  }
}

function copyFor(options, pin, toKey) {
  const text = options.text || {};
  const place = longName(pin, toKey, options);
  return {
    title: text.title || (pin ? `Off to ${place}` : (text.notFound || COPY.notFound)),
    subtitle: text.subtitle == null ? COPY.subtitle : String(text.subtitle),
    continue: text.continue || COPY.continue,
    leave: text.leave || COPY.leave,
    home: text.home || COPY.home,
  };
}

function shortName(pin, id, options) {
  if (options.names && options.names[id]) return String(options.names[id]);
  return pin.name || pin.place || id;
}

function longName(pin, id, options) {
  if (!pin) return "";
  if (options.names && options.names[id]) return String(options.names[id]);
  if (pin.name && pin.place && pin.name !== pin.place) return `${pin.name}, ${pin.place}`;
  return pin.place || pin.name || id;
}

function documentDir() {
  const root = globalThis.document?.documentElement;
  if (!root) return "ltr";
  return root.dir || root.getAttribute?.("dir") || "ltr";
}

function ensureCss() {
  const doc = globalThis.document;
  if (!doc?.head || typeof doc.createElement !== "function" || typeof doc.querySelector !== "function") return;
  if (doc.querySelector('link[data-oo-map-css="1"]')) return;
  const link = doc.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./map.css", moduleDir).href;
  if (link.dataset) link.dataset.ooMapCss = "1";
  else link.setAttribute("data-oo-map-css", "1");
  doc.head.append(link);
}

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function pct(value) {
  return `${num(value)}%`;
}

function num(value) {
  return Math.round(value * 1000) / 1000;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function now() {
  return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
}
