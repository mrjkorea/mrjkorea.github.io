const KEY = "oo-game-try-story-v1";

export type StoryProgress = {
  version: 1;
  language: string | null;
  doneIds: string[];
  soundOn: boolean;
};

export function emptyProgress(): StoryProgress {
  return { version: 1, language: null, doneIds: [], soundOn: true };
}

export function loadProgress(): StoryProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as StoryProgress;
    if (parsed.version !== 1) return emptyProgress();
    return {
      ...emptyProgress(),
      ...parsed,
      doneIds: Array.isArray(parsed.doneIds) ? parsed.doneIds.filter((id) => typeof id === "string") : [],
    };
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: StoryProgress): void {
  localStorage.setItem(KEY, JSON.stringify(progress));
}

export function markDone(progress: StoryProgress, id: string): void {
  if (!progress.doneIds.includes(id)) progress.doneIds.push(id);
  saveProgress(progress);
}

export function undoDone(progress: StoryProgress, id: string): void {
  progress.doneIds = progress.doneIds.filter((item) => item !== id);
  saveProgress(progress);
}
