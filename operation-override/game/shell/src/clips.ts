export type FilmSlot = { url: string; accepted?: boolean } | null;

export type ClipsFile = {
  version?: number;
  films?: Record<string, FilmSlot>;
  stills?: Record<string, string | string[]>;
};

/** The media repo is not inside this Pages repo. Absolute URLs still work on GitHub Pages. */
export function resolveListedUrl(url: string): string {
  const prefix = "../operation-override-media/";
  if (url.startsWith(prefix)) {
    return `https://mrjkorea.github.io/operation-override-media/${url.slice(prefix.length)}`;
  }
  return url;
}

export const FILM_KINDS = [
  "opening",
  "ending",
  "arrival",
  "key-won",
  "greeting",
  "friend-loop",
  "history-film",
] as const;

export type FilmKind = (typeof FILM_KINDS)[number];

export function clipKey(folder: string, kind: string): string {
  return `${folder}/${kind}`;
}

/** A film plays only when content/clips.json lists a url. null and missing slots use the still. */
export function filmUrl(clips: ClipsFile | null, folder: string, kind: string): string | null {
  const slot = clips?.films?.[clipKey(folder, kind)];
  if (!slot || typeof slot !== "object") return null;
  if (typeof slot.url !== "string" || slot.url.length === 0) return null;
  return resolveListedUrl(slot.url);
}

export function listedStills(clips: ClipsFile | null, folder: string, kind: string): string[] {
  const raw = clips?.stills?.[clipKey(folder, kind)];
  if (typeof raw === "string" && raw.length > 0) return [resolveListedUrl(raw)];
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === "string" && item.length > 0).map(resolveListedUrl);
  }
  return [];
}

export function parseClips(data: unknown): ClipsFile | null {
  if (!data || typeof data !== "object") return null;
  const rec = data as ClipsFile;
  if (!rec.films && !rec.stills) return null;
  return rec;
}
