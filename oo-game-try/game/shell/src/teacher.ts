import { canOpenInOrder } from "./flow";
import { storyOrder } from "./places";
import { markDone, undoDone, type StoryProgress } from "./progress";

export const TEACHER_PROGRESS_KEY = "oo-game-try-progress-v1";
const SESSION = "oo-game-try-teacher-session";
const PASSWORD = "MRJ43";

export type TeacherApi = NonNullable<Window["OOTeacher"]>;

type Disk = {
  version: 1;
  finished?: Record<string, boolean>;
  checked?: Record<string, boolean>;
};

function readDisk(): Disk {
  try {
    const raw = localStorage.getItem(TEACHER_PROGRESS_KEY);
    if (!raw) return { version: 1, finished: {}, checked: {} };
    const parsed = JSON.parse(raw) as Disk;
    return { version: 1, finished: { ...parsed.finished }, checked: { ...parsed.checked } };
  } catch {
    return { version: 1, finished: {}, checked: {} };
  }
}

function writeDisk(disk: Disk): void {
  const previous = readDisk();
  localStorage.setItem(
    TEACHER_PROGRESS_KEY,
    JSON.stringify({ ...previous, version: 1, finished: disk.finished ?? {}, checked: disk.checked ?? {} }),
  );
}

/**
 * Used only when teacher/teacher.js has not loaded.
 * Finishing a part opens the next one. There is no extra teacher wait.
 */
export function installTeacherStub(progress: StoryProgress): TeacherApi {
  const api: TeacherApi = {
    source: "shell-stub",
    isOn: () => {
      try {
        return sessionStorage.getItem(SESSION) === "yes";
      } catch {
        return false;
      }
    },
    open: () => undefined,
    off: () => {
      try {
        sessionStorage.removeItem(SESSION);
      } catch {
        /* private mode */
      }
    },
    canOpen: (id: string) => canOpenInOrder(progress.doneIds, id),
    markChecked: (id: string) => {
      const disk = readDisk();
      disk.finished = { ...disk.finished, [id]: true };
      disk.checked = { ...disk.checked, [id]: true };
      writeDisk(disk);
      markDone(progress, id);
    },
    doAgain: (id: string) => {
      const disk = readDisk();
      if (disk.finished) delete disk.finished[id];
      if (disk.checked) delete disk.checked[id];
      writeDisk(disk);
      undoDone(progress, id);
    },
    skip: (id: string) => {
      api.markChecked(id);
    },
  };
  window.OOTeacher = api;
  return api;
}

export function signInStub(password: string): boolean {
  if (!teacherPasswordOk(password)) return false;
  try {
    sessionStorage.setItem(SESSION, "yes");
  } catch {
    return false;
  }
  return true;
}

export function teacherPasswordOk(text: string): boolean {
  return text.trim() === PASSWORD;
}

export function storyIds(): string[] {
  return storyOrder();
}

export async function loadTeacherModule(): Promise<boolean> {
  try {
    await import(/* @vite-ignore */ new URL("teacher/teacher.js", document.baseURI).href);
  } catch {
    return false;
  }
  return typeof window.OOTeacher?.canOpen === "function";
}
