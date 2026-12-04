import { lessonUrls } from "./flow";
import { t } from "./i18n";

export type LessonEnd = "done" | "leave";

async function playerExists(): Promise<boolean> {
  try {
    const response = await fetch(new URL("lessons/play.html", document.baseURI).href, { method: "GET" });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Prefer the embedded player. Until that file exists, use the published
 * oo-lessons-try player. Navigating to its Index is leave. A stage whose
 * data-phase is all-clear counts as done, because that page does not post a message.
 */
export async function playLesson(host: HTMLElement, id: string, lang: string, messages: Record<string, string>): Promise<LessonEnd> {
  host.replaceChildren();
  const stage = document.createElement("div");
  stage.className = "stage lesson";
  stage.dataset.moment = "lesson";
  stage.dataset.lesson = id;
  const bar = document.createElement("div");
  bar.className = "bar";
  const back = document.createElement("button");
  back.type = "button";
  back.dataset.back = "1";
  back.textContent = t(messages, "ui.back");
  const note = document.createElement("p");
  note.textContent = t(messages, "ui.lesson.loading");
  bar.append(back);
  const frame = document.createElement("iframe");
  frame.className = "lesson-frame";
  frame.title = id;
  const urls = lessonUrls(id, lang);
  const useEmbedded = await playerExists();
  frame.src = new URL(useEmbedded ? urls.preferred : urls.fallback, document.baseURI).href;
  frame.addEventListener("load", () => note.remove());
  stage.append(bar, note, frame);
  host.append(stage);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (reason: LessonEnd) => {
      if (settled) return;
      settled = true;
      window.clearInterval(watch);
      window.removeEventListener("message", onMessage);
      resolve(reason);
    };
    back.addEventListener("click", () => finish("leave"));
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; id?: string } | null;
      if (!data || typeof data !== "object") return;
      if (data.type === "oo-lesson-done" && (!data.id || data.id === id)) finish("done");
      if (data.type === "oo-lesson-leave" && (!data.id || data.id === id)) finish("leave");
    };
    window.addEventListener("message", onMessage);
    const watch = window.setInterval(() => {
      let doc: Document | null = null;
      try {
        doc = frame.contentDocument;
      } catch {
        doc = null;
      }
      if (!doc) return;
      const href = doc.location?.href ?? "";
      if (href && !href.includes("play.html") && doc.readyState === "complete") {
        finish("leave");
        return;
      }
      const phase = doc.querySelector<HTMLElement>("#stage")?.dataset.phase;
      if (phase === "all-clear") finish("done");
    }, 400);
  });
}
