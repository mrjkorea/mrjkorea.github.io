import { resolveListedUrl } from "./clips";
import { endingVoiceUrl, isEndingLine } from "./ending";
import { asset } from "./media";
import type { ScriptLine } from "./script";

export type VoiceEntry = {
  url?: string;
  voice?: string;
  source?: string;
};

export type VoiceMap = Record<string, VoiceEntry>;

export function parseVoiceMap(data: unknown): VoiceMap {
  if (!data || typeof data !== "object") return {};
  const out: VoiceMap = {};
  for (const [id, value] of Object.entries(data as Record<string, unknown>)) {
    if (!value || typeof value !== "object") continue;
    const row = value as VoiceEntry;
    out[id] = row;
  }
  return out;
}

/**
 * voice-map.json first. Otherwise the live recording
 * ../operation-override/assets/audio/<folder>/<line_id>.mp3
 */
export function voiceUrls(map: VoiceMap, line: ScriptLine): string[] {
  if (isEndingLine(line.lineId)) return [endingVoiceUrl(line.lineId)];
  const listed = map[line.lineId]?.url;
  const fallback = line.audioFile ? asset(line.audioFile) : "";
  const urls = [listed, fallback].filter((url): url is string => typeof url === "string" && url.length > 0).map(resolveListedUrl);
  return [...new Set(urls)];
}
