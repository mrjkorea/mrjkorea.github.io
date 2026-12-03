import { canOpenInOrder } from "./flow";
import { storyOrder } from "./places";
import { markDone, undoDone, type StoryProgress } from "./progress";

export const TEACHER_PROGRESS_KEY = "oo-game-try-progress-v1";
const SESSION = "oo-game-try-teacher-session";
const PASSWORD = "MRJ43";

export type TeacherApi = NonNullable<Window["OOTeacher"]>;

function readRaw(): Record<string, unknown> {
  try {
    const raw = localStorage.getItem(TEACHER_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function flags(value: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!value || typeof value !== "object") return out;
  for (const [key, flag] of Object.entries(value as Record<string, unknown>)) {
    if (flag) out[key] = true;
  }
  return out;
}

function writeFinished(id: string, checked: boolean): void {
  const previous = readRaw();
  const finished = { ...flags(previous.finished), [id]: true };
  const nextChecked = { ...flags(previous.checked) };
  if (checked) nextChecked[id] = true;
  const doneIds = Array.isArray(previous.doneIds)
    ? previous.doneIds.filter((item): item is string => typeof item === "string")
    : [];
  if (!doneIds.includes(id)) doneIds.push(id);
  localStorage.setItem(
    TEACHER_PROGRESS_KEY,
    JSON.stringify({ ...previous, version: 1, finished, checked: nextChecked, doneIds }),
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
    markFinished: (id: string) => {
      writeFinished(id, false);
      markDone(progress, id);
      return true;
    },
    markChecked: (id: string) => {
      writeFinished(id, true);
      markDone(progress, id);
    },
    doAgain: (id: string) => {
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

/** True when a teacher is signed in: OO teacher tools, the teacher session, or the shared sign-in teacher role. */
export function teacherSignedIn(): boolean {
  try {
    if (typeof window !== "undefined" && window.OOTeacher?.isOn?.()) return true;
  } catch {
    /* ignore */
  }
  try {
    const auth = (window as Window & { MRJ_AUTH?: { isTeacher?: () => boolean } }).MRJ_AUTH;
    if (auth && typeof auth.isTeacher === "function" && auth.isTeacher()) return true;
  } catch {
    /* ignore */
  }
  try {
    if (sessionStorage.getItem("oo-game-try-teacher-v1") === "yes") return true;
    if (sessionStorage.getItem(SESSION) === "yes") return true;
  } catch {
    /* ignore */
  }
  return false;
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
