export const PROGRESS_KEY = "oo-game-try-progress-v1";
const LEGACY_KEY = "oo-game-try-story-v1";

export type StoryCursor = { id: string; part: string };

export type StoryProgress = {
  version: 1;
  language: string | null;
  doneIds: string[];
  soundOn: boolean;
  finished: Record<string, boolean>;
  checked: Record<string, boolean>;
  partReached: Record<string, number>;
  cursor: StoryCursor | null;
  lock: boolean;
};

export function emptyProgress(): StoryProgress {
  return {
    version: 1,
    language: null,
    doneIds: [],
    soundOn: true,
    finished: {},
    checked: {},
    partReached: {},
    cursor: null,
    lock: false,
  };
}

function flags(value: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!value || typeof value !== "object") return out;
  for (const [key, flag] of Object.entries(value as Record<string, unknown>)) {
    if (flag) out[key] = true;
  }
  return out;
}

function numbers(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!value || typeof value !== "object") return out;
  for (const [key, n] of Object.entries(value as Record<string, unknown>)) {
    if (typeof n === "number" && Number.isFinite(n) && n >= 0) out[key] = Math.floor(n);
  }
  return out;
}

function cursorOf(value: unknown): StoryCursor | null {
  if (!value || typeof value !== "object") return null;
  const row = value as { id?: unknown; part?: unknown };
  if (typeof row.id !== "string" || typeof row.part !== "string") return null;
  return { id: row.id, part: row.part };
}

function parse(raw: string | null): StoryProgress {
  const empty = emptyProgress();
  if (!raw) return empty;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return empty;
    const finished = flags(parsed.finished);
    const doneIds = Array.isArray(parsed.doneIds)
      ? parsed.doneIds.filter((id): id is string => typeof id === "string")
      : [];
    for (const id of Object.keys(finished)) {
      if (!doneIds.includes(id)) doneIds.push(id);
    }
    return {
      version: 1,
      language: typeof parsed.language === "string" ? parsed.language : null,
      soundOn: parsed.soundOn !== false,
      doneIds,
      finished,
      checked: flags(parsed.checked),
      partReached: numbers(parsed.partReached),
      cursor: cursorOf(parsed.cursor),
      lock: parsed.lock === true,
    };
  } catch {
    return empty;
  }
}

function readRaw(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress: StoryProgress, drop: readonly string[] = []): void {
  const prior = readRaw();
  const finished = { ...flags(prior.finished), ...progress.finished };
  const checked = { ...flags(prior.checked), ...progress.checked };
  for (const id of progress.doneIds) finished[id] = true;
  for (const id of drop) {
    delete finished[id];
    delete checked[id];
  }
  const doneIds = progress.doneIds.filter((id) => finished[id] !== false);
  const cursor = progress.cursor ?? cursorOf(prior.cursor);
  const next: Record<string, unknown> = {
    ...prior,
    version: 1,
    language: progress.language,
    soundOn: progress.soundOn,
    doneIds,
    finished,
    checked,
    partReached: { ...numbers(prior.partReached), ...progress.partReached },
    cursor,
    lock: prior.lock === true,
  };
  delete next.teacher;
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  progress.finished = finished;
  progress.checked = checked;
  progress.doneIds = doneIds;
  progress.cursor = cursor;
  progress.lock = prior.lock === true;
}

export function loadProgress(): StoryProgress {
  const current = parse(safeGet(PROGRESS_KEY));
  const legacyRaw = safeGet(LEGACY_KEY);
  if (legacyRaw) {
    const legacy = parse(legacyRaw);
    if (!current.language && legacy.language) current.language = legacy.language;
    if (legacy.soundOn === false) current.soundOn = false;
    for (const id of legacy.doneIds) {
      if (!current.doneIds.includes(id)) current.doneIds.push(id);
      current.finished[id] = true;
    }
    try {
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      /* keep the merged copy even if the old key cannot be removed */
    }
    saveProgress(current);
  }
  return current;
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function markDone(progress: StoryProgress, id: string): void {
  if (!progress.doneIds.includes(id)) progress.doneIds.push(id);
  progress.finished[id] = true;
  saveProgress(progress);
}

export function undoDone(progress: StoryProgress, id: string): void {
  progress.doneIds = progress.doneIds.filter((item) => item !== id);
  delete progress.finished[id];
  delete progress.checked[id];
  saveProgress(progress, [id]);
}
