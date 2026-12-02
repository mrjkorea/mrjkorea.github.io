import uiEn from "../content/locale/en.ui.json";
import type { ScriptLine } from "./script";

export type LocaleInfo = { id: string; label: string; dir: "ltr" | "rtl" };

export const LOCALES: LocaleInfo[] = [
  { id: "en", label: "English", dir: "ltr" },
  { id: "ko", label: "한국어", dir: "ltr" },
  { id: "zh-Hans", label: "简体中文", dir: "ltr" },
  { id: "ja", label: "日本語", dir: "ltr" },
  { id: "es", label: "Español", dir: "ltr" },
  { id: "hi", label: "हिन्दी", dir: "ltr" },
  { id: "de", label: "Deutsch", dir: "ltr" },
  { id: "vi", label: "Tiếng Việt", dir: "ltr" },
  { id: "pt-BR", label: "Português (Brasil)", dir: "ltr" },
  { id: "id", label: "Bahasa Indonesia", dir: "ltr" },
  { id: "fr", label: "Français", dir: "ltr" },
  { id: "ar", label: "العربية", dir: "rtl" },
  { id: "tr", label: "Türkçe", dir: "ltr" },
  { id: "it", label: "Italiano", dir: "ltr" },
  { id: "pl", label: "Polski", dir: "ltr" },
];

const TITLE = "Operation Override";

const EXTRA: Record<string, string> = {
  "ui.test.banner":
    "TEST — not the finished game. Films and voices are not final. Phonetic sounds are CC BY-NC, for this test only.",
  "ui.skip": "Skip",
  "ui.sound.on": "Sound on",
  "ui.sound.off": "Sound off",
  "ui.wait.teacher": "Your teacher will open the next part.",
  "ui.wait.check": "Check again",
  "ui.final.continue": "Continue",
  "ui.final.shown": "The last line. There is no clock.",
  "ui.lesson.loading": "The lesson is opening.",
  "ui.back": "Back",
  "ui.fly.caption": "Dad's balloon",
  "ui.ending.type": "Type the last line. A wrong letter waits. There is no clock.",
};

const englishUi = uiEn as Record<string, string>;

export function localeInfo(id: string | null): LocaleInfo {
  return LOCALES.find((item) => item.id === id) ?? LOCALES[0];
}

export function buildMessages(
  lang: string,
  script: ScriptLine[],
  lineOverrides: Record<string, string>,
  uiOverrides: Record<string, string>,
): Record<string, string> {
  const messages: Record<string, string> = {};
  for (const line of script) {
    const translated = lang === "en" ? "" : lineOverrides[line.lineId];
    messages[line.lineId] = translated || line.text;
  }
  for (const [id, value] of Object.entries(englishUi)) messages[id] = value;
  for (const [id, value] of Object.entries(EXTRA)) messages[id] = value;
  if (lang !== "en") {
    for (const [id, value] of Object.entries(uiOverrides)) {
      if (value) messages[id] = value;
    }
  }
  messages["ui.title.game"] = TITLE;
  messages["ui.test.banner"] = EXTRA["ui.test.banner"];
  if (messages["ui.action.skip"]) messages["ui.skip"] = messages["ui.action.skip"];
  return messages;
}

export function t(messages: Record<string, string>, key: string, vars?: Record<string, string | number>): string {
  let text = messages[key] ?? EXTRA[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
