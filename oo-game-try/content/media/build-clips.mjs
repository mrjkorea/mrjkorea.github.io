#!/usr/bin/env node
/**
 * Build oo-game-try/content/clips.json and stills.json.
 *
 * One command, no dependencies. Re-run it when new films land:
 *   node oo-game-try/content/media/build-clips.mjs
 *
 * Film lookup (HTTP HEAD, redirects followed), first hit wins:
 *   1. game-try/films/<folder>/<kind>.mp4
 *      opening -> game-try/films/opening-film.mp4
 *      ending  -> game-try/ending/ending-film.mp4
 *   2. greeting and friend-loop only: operation-override-media/<folder>/<kind>.mp4
 *      (marked old: true)
 *   3. otherwise the film is null and the shell shows the still
 *
 * Arrival, key-won, and history-film never use the old media-root films.
 * accepted: true only for history-film of the five locked places.
 *
 * source and source_md5 are copied from game-try/manifest.tsv when that file
 * is present and the chosen URL is listed there.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONTENT_DIR = path.resolve(HERE, '..');
const GAME_DIR = path.resolve(HERE, '../..');
const CLIPS_PATH = path.join(CONTENT_DIR, 'clips.json');
const STILLS_PATH = path.join(CONTENT_DIR, 'stills.json');
const README_PATH = path.join(HERE, 'README.md');
const FIXES_PATH = path.join(GAME_DIR, 'art-fixes', 'fixes.json');

const ORIGIN = 'https://mrjkorea.github.io';
const MANIFEST_URL = `${ORIGIN}/operation-override-media/game-try/manifest.tsv`;

export const PLACES = [
  '01-france',
  '02-amsterdam',
  '03-taiwan',
  '04-canada',
  '05-japan',
  '06-haiti',
  '07-india',
  '08-singapore',
  '09-korea',
  '10-athens',
  '11-dubai',
  '12-nigeria',
  '13-rio-de-janeiro',
  '14-denmark',
  '15-freeport',
  '16-lake-titicaca',
  '17-iceland',
  '18-shanghai',
  '19-chile',
  '20-oslo',
  '21-rome',
  '22-lisbon',
  '23-prague',
  '24-hungary',
  '25-ghana',
  '26-cuba',
  '27-mexico',
  '28-berlin',
  '29-wellington',
  '30-whitby',
  '31-vietnam',
  '32-queensland',
  '33-yemen',
  '34-zurich',
  '35-cook-islands',
  '36-waterloo',
  '37-mawlamyine',
  '38-south-africa',
  '39-bangkok',
  '40-phoenix',
];

export const PLACE_KINDS = ['arrival', 'key-won', 'greeting', 'friend-loop', 'history-film'];

export const ACCEPTED_HISTORY = new Set([
  '27-mexico',
  '28-berlin',
  '34-zurich',
  '35-cook-islands',
  '38-south-africa',
]);

const CONCURRENCY = 12;

export function allSlots() {
  const slots = [{ folder: 'opening', kind: 'opening' }];
  for (const folder of PLACES) {
    for (const kind of PLACE_KINDS) slots.push({ folder, kind });
  }
  slots.push({ folder: 'ending', kind: 'ending' });
  return slots;
}

export function slotKey(folder, kind) {
  return `${folder}/${kind}`;
}

function gameTryUrl(rel) {
  return `${ORIGIN}/operation-override-media/game-try/${rel}`;
}

function mediaRootUrl(rel) {
  return `${ORIGIN}/operation-override-media/${rel}`;
}

function assetUrl(rel) {
  return `${ORIGIN}/operation-override/assets/${rel}`;
}

export function toPageRelative(absoluteUrl) {
  const prefix = `${ORIGIN}/`;
  if (absoluteUrl.startsWith(prefix)) return `../${absoluteUrl.slice(prefix.length)}`;
  return absoluteUrl;
}

export function isAccepted(folder, kind) {
  return kind === 'history-film' && ACCEPTED_HISTORY.has(folder);
}

export function filmCandidates(folder, kind) {
  if (folder === 'opening' && kind === 'opening') {
    return [{
      url: gameTryUrl('films/opening-film.mp4'),
      old: false,
      manifestPath: 'films/opening-film.mp4',
    }];
  }
  if (folder === 'ending' && kind === 'ending') {
    return [{
      url: gameTryUrl('ending/ending-film.mp4'),
      old: false,
      manifestPath: 'ending/ending-film.mp4',
    }];
  }
  const list = [{
    url: gameTryUrl(`films/${folder}/${kind}.mp4`),
    old: false,
    manifestPath: `films/${folder}/${kind}.mp4`,
  }];
  if (kind === 'greeting' || kind === 'friend-loop') {
    list.push({
      url: mediaRootUrl(`${folder}/${kind}.mp4`),
      old: true,
      manifestPath: null,
    });
  }
  return list;
}

export function endingStillPaths(manifest) {
  const paths = [];
  for (const [filePath, row] of manifest) {
    if (/^ending\/end-.*\.webp$/.test(filePath) || row.kind === 'ending-still') {
      if (/^ending\/end-.*\.webp$/.test(filePath)) paths.push(filePath);
    }
  }
  return paths;
}

export function stillCandidates(folder, kind, manifest) {
  if (kind === 'ending') {
    return endingStillPaths(manifest).map((filePath) => ({
      url: gameTryUrl(filePath),
      manifestPath: filePath,
      oldRule: false,
      list: true,
    }));
  }
  if (kind === 'history-film') {
    return [1, 2, 3, 4].map((n) => ({
      url: assetUrl(`${folder}/history-${n}.webp`),
      manifestPath: null,
      oldRule: false,
      list: true,
    }));
  }
  if (kind === 'opening') {
    return [{
      url: assetUrl('opening/opening-film.webp'),
      manifestPath: null,
      oldRule: false,
      list: false,
    }];
  }
  if (kind === 'greeting') {
    return [{
      url: assetUrl(`${folder}/greeting.webp`),
      manifestPath: null,
      oldRule: false,
      list: false,
    }];
  }
  if (kind === 'friend-loop') {
    return [{
      url: assetUrl(`${folder}/friend.webp`),
      manifestPath: null,
      oldRule: false,
      list: false,
    }];
  }
  if (kind === 'arrival' || kind === 'key-won') {
    return [
      {
        url: gameTryUrl(`stills/${folder}/${kind}-start.webp`),
        manifestPath: `stills/${folder}/${kind}-start.webp`,
        oldRule: false,
        list: false,
      },
      {
        url: assetUrl(`${folder}/${kind}.webp`),
        manifestPath: null,
        oldRule: true,
        list: false,
      },
    ];
  }
  return [];
}

export function parseManifest(text) {
  const map = new Map();
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (!line.trim()) continue;
    const cols = line.split('\t');
    if (i === 0 && cols[0] === 'path') continue;
    const [filePath, kind, source, sourceMd5, accepted] = cols;
    if (!filePath || filePath === 'path') continue;
    map.set(filePath, {
      kind: kind || '',
      source: source || '',
      source_md5: sourceMd5 || '',
      accepted: (accepted || '').trim(),
    });
  }
  return map;
}

function addFixPair(map, row) {
  if (!row || typeof row !== 'object') return;
  const oldUrl = row.old ?? row.from ?? row.url;
  const newUrl = row.new ?? row.to ?? row.replacement;
  if (typeof oldUrl === 'string' && typeof newUrl === 'string' && oldUrl && newUrl) {
    map.set(oldUrl, newUrl);
  }
}

export function loadFixMap(json) {
  const map = new Map();
  if (!json || typeof json !== 'object') return map;
  if (Array.isArray(json)) {
    for (const row of json) addFixPair(map, row);
    return map;
  }
  if (typeof json.old === 'string' && typeof json.new === 'string') addFixPair(map, json);
  for (const key of ['replacements', 'fixes', 'urls']) {
    if (Array.isArray(json[key])) {
      for (const row of json[key]) addFixPair(map, row);
    }
  }
  if (json.replace && typeof json.replace === 'object' && !Array.isArray(json.replace)) {
    for (const [oldUrl, newUrl] of Object.entries(json.replace)) {
      if (typeof newUrl === 'string') map.set(oldUrl, newUrl);
    }
  }
  const reserved = new Set(['replacements', 'fixes', 'urls', 'replace', 'version', 'notes', 'old', 'new']);
  for (const [oldUrl, newUrl] of Object.entries(json)) {
    if (reserved.has(oldUrl)) continue;
    if (typeof newUrl !== 'string') continue;
    if (oldUrl.startsWith('http') || oldUrl.startsWith('../') || oldUrl.startsWith('/')) {
      map.set(oldUrl, newUrl);
    }
  }
  return map;
}

function equivalents(url) {
  const out = new Set([url]);
  if (url.startsWith('../')) {
    const rest = url.slice(3);
    out.add(`${ORIGIN}/${rest}`);
    out.add(`/${rest}`);
  } else if (url.startsWith(`${ORIGIN}/`)) {
    const rest = url.slice(ORIGIN.length + 1);
    out.add(`../${rest}`);
    out.add(`/${rest}`);
  } else if (url.startsWith('/')) {
    out.add(`..${url}`);
    out.add(`${ORIGIN}${url}`);
  }
  return out;
}

export function normalizeStored(url) {
  if (url.startsWith(`${ORIGIN}/`)) return toPageRelative(url);
  if (url.startsWith('/operation-override')) return `..${url}`;
  return url;
}

export function applyFix(url, fixMap) {
  for (const key of equivalents(url)) {
    if (fixMap.has(key)) return normalizeStored(fixMap.get(key));
  }
  return url;
}

function manifestRow(manifest, manifestPath) {
  if (!manifestPath || !manifest) return null;
  return manifest.get(manifestPath) || null;
}

function rowIsUnchecked(row) {
  if (!row) return false;
  return /unchecked|\bOLD\b/.test(row.kind || '');
}

export function chooseFilm(folder, kind, probes, manifest, fixMap) {
  const missed = [];
  for (const candidate of filmCandidates(folder, kind)) {
    if (candidate.old && kind !== 'greeting' && kind !== 'friend-loop') {
      missed.push({
        role: 'film',
        url: candidate.url,
        status: 0,
        error: 'rejected-old-root',
        old: true,
      });
      continue;
    }
    const probe = probes.get(candidate.url);
    if (!probe?.ok) {
      missed.push({
        role: 'film',
        url: candidate.url,
        status: probe?.status || 0,
        error: probe?.error || '',
        old: candidate.old,
      });
      continue;
    }
    const row = manifestRow(manifest, candidate.manifestPath);
    const stored = toPageRelative(candidate.url);
    const fixed = applyFix(stored, fixMap);
    const film = {
      url: fixed,
      accepted: isAccepted(folder, kind),
      // After an art-fix, "old" describes the URL the shell will load.
      old: isOldMediaRoot(fixed),
    };
    if (rowIsUnchecked(row)) film.unchecked = true;
    if (row?.source) film.source = row.source;
    if (row?.source_md5) film.source_md5 = row.source_md5;
    if (fixed !== stored) film['art-fix'] = true;
    return { film, missed };
  }
  return { film: null, missed };
}

function stillPart(candidate, manifest, fixMap) {
  const row = manifestRow(manifest, candidate.manifestPath);
  const stored = toPageRelative(candidate.url);
  const fixed = applyFix(stored, fixMap);
  const part = { url: fixed, oldRule: candidate.oldRule };
  if (row?.source) part.source = row.source;
  if (row?.source_md5) part.source_md5 = row.source_md5;
  if (fixed !== stored) part.artFix = true;
  return part;
}

export function chooseStills(folder, kind, probes, manifest, fixMap) {
  const candidates = stillCandidates(folder, kind, manifest);
  const missed = [];
  if (candidates.length === 0) {
    return {
      still: { urls: [], oldRule: false, parts: [] },
      missed: [{ role: 'still', url: '', status: 0, error: 'no-candidate', old: false }],
    };
  }
  if (candidates[0].list) {
    const parts = [];
    for (const candidate of candidates) {
      const probe = probes.get(candidate.url);
      if (!probe?.ok) {
        missed.push({
          role: 'still',
          url: candidate.url,
          status: probe?.status || 0,
          error: probe?.error || '',
          old: false,
        });
        continue;
      }
      parts.push(stillPart(candidate, manifest, fixMap));
    }
    return {
      still: packStill(parts, false),
      missed,
    };
  }
  for (const candidate of candidates) {
    const probe = probes.get(candidate.url);
    if (!probe?.ok) {
      missed.push({
        role: 'still',
        url: candidate.url,
        status: probe?.status || 0,
        error: probe?.error || '',
        old: candidate.oldRule,
      });
      continue;
    }
    const part = stillPart(candidate, manifest, fixMap);
    return { still: packStill([part], part.oldRule), missed };
  }
  return { still: { urls: [], oldRule: false, parts: [] }, missed };
}

function packStill(parts, oldRule) {
  const still = {
    urls: parts.map((part) => part.url),
    oldRule: Boolean(oldRule),
    parts,
  };
  if (parts.length === 1 && parts[0].source) still.source = parts[0].source;
  if (parts.length === 1 && parts[0].source_md5) still.source_md5 = parts[0].source_md5;
  if (parts.some((part) => part.artFix)) still.artFix = true;
  return still;
}

export function clipsStillValue(kind, urls) {
  if (!urls || urls.length === 0) return null;
  if (kind === 'history-film' || kind === 'ending') return urls.slice();
  if (urls.length === 1) return urls[0];
  return urls.slice();
}

function isOldMediaRoot(url) {
  return url.includes('/operation-override-media/')
    && !url.includes('/operation-override-media/game-try/');
}

const FORBIDDEN_OLD_FILM = /operation-override-media\/(?!game-try\/)[^/]+\/(arrival|key-won|history-film)\.mp4$/;

export function validateBundle(clips, stills) {
  const errors = [];
  if (!clips || clips.version !== 1) errors.push('clips.json version must be 1');
  if (!stills || stills.version !== 1) errors.push('stills.json version must be 1');
  if (!clips?.films || !clips?.stills) errors.push('clips.json needs films and stills');
  if (!stills?.slots) errors.push('stills.json needs slots');
  if (errors.length) return errors;

  const expected = allSlots().map((slot) => slotKey(slot.folder, slot.kind));
  const filmKeys = Object.keys(clips.films);
  const clipStillKeys = Object.keys(clips.stills);
  const stillKeys = Object.keys(stills.slots);
  if (filmKeys.join('\n') !== expected.join('\n')) {
    errors.push(`clips.films keys are not the ${expected.length} slots in show order`);
  }
  if (clipStillKeys.join('\n') !== expected.join('\n')) {
    errors.push('clips.stills keys do not match clips.films');
  }
  if (stillKeys.join('\n') !== expected.join('\n')) {
    errors.push('stills.slots keys do not match clips.films');
  }

  for (const slot of allSlots()) {
    const key = slotKey(slot.folder, slot.kind);
    const film = clips.films[key];
    const clipStill = clips.stills[key];
    const detail = stills.slots[key];
    if (film !== null && (typeof film !== 'object' || typeof film.url !== 'string')) {
      errors.push(`${key} film must be an object or null`);
      continue;
    }
    if (film) {
      const acceptedOk = isAccepted(slot.folder, slot.kind);
      if (film.accepted !== acceptedOk) {
        errors.push(`${key} accepted must be ${acceptedOk}`);
      }
      if (typeof film.old !== 'boolean') errors.push(`${key} film.old must be boolean`);
      if (film.old !== isOldMediaRoot(film.url)) {
        errors.push(`${key} old flag does not match the stored URL`);
      }
      if (film.old && slot.kind !== 'greeting' && slot.kind !== 'friend-loop') {
        errors.push(`${key} old film is only allowed for greeting and friend-loop`);
      }
      if (FORBIDDEN_OLD_FILM.test(film.url)) {
        errors.push(`${key} uses a forbidden old arrival, key-won, or history film`);
      }
      if (!film['art-fix'] && !film.old && !film.url.includes('/operation-override-media/game-try/')) {
        errors.push(`${key} game-try film URL is outside game-try`);
      }
    }
    const urls = detail?.urls;
    if (!Array.isArray(urls)) {
      errors.push(`${key} still urls must be an array`);
    } else if (JSON.stringify(clipsStillValue(slot.kind, urls)) !== JSON.stringify(clipStill)) {
      errors.push(`${key} clips.stills does not match stills.slots urls`);
    }
    if (detail && typeof detail['old-rule'] !== 'boolean') {
      errors.push(`${key} still old-rule must be boolean`);
    }
    if (detail?.['old-rule'] && slot.kind !== 'arrival' && slot.kind !== 'key-won') {
      errors.push(`${key} old-rule is only for arrival and key-won fallbacks`);
    }
  }
  return errors;
}

function snapshotGaps(clips, stills) {
  const gaps = [];
  for (const slot of allSlots()) {
    const key = slotKey(slot.folder, slot.kind);
    const urls = stills.slots?.[key]?.urls || [];
    if (urls.length === 0) gaps.push(`${key} still NOT FOUND`);
    if (slot.kind === 'history-film' && urls.length !== 4) {
      gaps.push(`${key} history stills are ${urls.length}, want 4`);
    }
  }
  const ending = stills.slots?.['ending/ending']?.urls || [];
  if (ending.length === 0) gaps.push('ending/ending stills NOT FOUND');
  const accepted = Object.entries(clips.films || [])
    .filter(([, film]) => film && film.accepted)
    .map(([key]) => key);
  if (accepted.length !== ACCEPTED_HISTORY.size) {
    gaps.push(`accepted films ${accepted.length}, want ${ACCEPTED_HISTORY.size}`);
  }
  return gaps;
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index], index);
    }
  }
  const workers = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

function headIsFile(status, contentType) {
  if (status < 200 || status >= 300) return false;
  return !String(contentType || '').toLowerCase().startsWith('text/html');
}

async function probeUrl(url) {
  let last = { ok: false, status: 0, contentType: '', error: 'not-run' };
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        headers: {
          Accept: '*/*',
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
          'User-Agent': 'oo-game-try-build-clips',
        },
        signal: AbortSignal.timeout(20000),
      });
      const contentType = response.headers.get('content-type') || '';
      last = {
        ok: headIsFile(response.status, contentType),
        status: response.status,
        contentType,
      };
      if (last.ok) return last;
      if (response.status === 404 || response.status === 410 || response.status === 400) return last;
      if (attempt < 3 && (response.status === 429 || response.status >= 500)) {
        await sleep(400 * attempt);
        continue;
      }
      return last;
    } catch (error) {
      const name = error?.name === 'TimeoutError' ? 'timeout' : (error?.message || 'network');
      last = { ok: false, status: 0, contentType: '', error: name };
      if (attempt < 3) await sleep(400 * attempt);
    }
  }
  return last;
}

async function fetchManifest() {
  try {
    const response = await fetch(MANIFEST_URL, {
      redirect: 'follow',
      headers: {
        Accept: 'text/tab-separated-values,text/plain,*/*',
        'Cache-Control': 'no-cache',
        'User-Agent': 'oo-game-try-build-clips',
      },
      signal: AbortSignal.timeout(20000),
    });
    const lastModified = response.headers.get('last-modified') || '';
    if (!response.ok) {
      return { present: false, status: response.status, text: '', lastModified, error: '' };
    }
    const text = await response.text();
    if (text.trimStart().startsWith('<')) {
      return { present: false, status: response.status, text: '', lastModified, error: 'html' };
    }
    return { present: true, status: response.status, text, lastModified, error: '' };
  } catch (error) {
    return {
      present: false,
      status: 0,
      text: '',
      lastModified: '',
      error: error?.message || 'network',
    };
  }
}

function readFixes() {
  if (!fs.existsSync(FIXES_PATH)) {
    return { present: false, map: new Map(), error: '', keys: [] };
  }
  let json;
  try {
    json = JSON.parse(fs.readFileSync(FIXES_PATH, 'utf8'));
  } catch (error) {
    return { present: true, map: new Map(), error: error.message, keys: [] };
  }
  const keys = json && typeof json === 'object' && !Array.isArray(json) ? Object.keys(json) : [];
  return { present: true, map: loadFixMap(json), error: '', keys };
}

function collectUrls(slots, manifest) {
  const urls = new Set();
  for (const slot of slots) {
    for (const candidate of filmCandidates(slot.folder, slot.kind)) urls.add(candidate.url);
    for (const candidate of stillCandidates(slot.folder, slot.kind, manifest)) urls.add(candidate.url);
  }
  return [...urls];
}

function manifestYesFilms(manifest) {
  const yes = [];
  for (const [filePath, row] of manifest) {
    if (row.accepted === 'yes' && (filePath.startsWith('films/') || filePath.startsWith('ending/'))) {
      if (filePath.endsWith('.mp4')) yes.push(filePath);
    }
  }
  return yes;
}

export function buildModel(probes, manifest, fixMap) {
  const slots = [];
  for (const slot of allSlots()) {
    const filmPick = chooseFilm(slot.folder, slot.kind, probes, manifest, fixMap);
    const stillPick = chooseStills(slot.folder, slot.kind, probes, manifest, fixMap);
    slots.push({
      folder: slot.folder,
      kind: slot.kind,
      key: slotKey(slot.folder, slot.kind),
      film: filmPick.film,
      still: stillPick.still,
      missed: [...filmPick.missed, ...stillPick.missed],
    });
  }
  return slots;
}

function filmToJson(film) {
  if (!film) return null;
  const out = {
    url: film.url,
    accepted: film.accepted,
    old: film.old,
  };
  if (film.unchecked) out.unchecked = true;
  if (film.source) out.source = film.source;
  if (film.source_md5) out.source_md5 = film.source_md5;
  if (film['art-fix']) out['art-fix'] = true;
  return out;
}

function stillToJson(still) {
  const out = {
    urls: still.urls,
    'old-rule': still.oldRule,
  };
  if (still.source) out.source = still.source;
  if (still.source_md5) out.source_md5 = still.source_md5;
  if (still.artFix) out['art-fix'] = true;
  if (still.parts.length > 1 && still.parts.some((part) => part.source || part.source_md5)) {
    out.parts = still.parts.map((part) => {
      const row = { url: part.url };
      if (part.source) row.source = part.source;
      if (part.source_md5) row.source_md5 = part.source_md5;
      return row;
    });
  }
  return out;
}

export function bundleFromSlots(slots, meta) {
  const films = {};
  const clipStills = {};
  const stillSlots = {};
  const missing = [];
  for (const slot of slots) {
    films[slot.key] = filmToJson(slot.film);
    clipStills[slot.key] = clipsStillValue(slot.kind, slot.still.urls);
    stillSlots[slot.key] = stillToJson(slot.still);
    for (const miss of slot.missed) {
      if (!miss.url) continue;
      missing.push({
        slot: slot.key,
        role: miss.role,
        url: miss.url,
        status: miss.status,
        error: miss.error || '',
        old: Boolean(miss.old),
      });
    }
  }
  const clips = { version: 1, films, stills: clipStills };
  const stills = {
    version: 1,
    manifest: {
      url: MANIFEST_URL,
      present: meta.manifestPresent,
      lastModified: meta.manifestLastModified || '',
    },
    summary: summarize(slots, meta),
    missing,
    slots: stillSlots,
  };
  return { clips, stills };
}

function countKind(slots, kind) {
  const rows = slots.filter((slot) => slot.kind === kind);
  return {
    slots: rows.length,
    gameTry: rows.filter((slot) => slot.film && !slot.film.old).length,
    old: rows.filter((slot) => slot.film && slot.film.old).length,
    none: rows.filter((slot) => !slot.film).length,
    accepted: rows.filter((slot) => slot.film && slot.film.accepted).length,
  };
}

function summarize(slots, meta) {
  const kinds = ['opening', ...PLACE_KINDS, 'ending'];
  const byKind = {};
  for (const kind of kinds) byKind[kind] = countKind(slots, kind);
  return {
    filmSlots: slots.length,
    filmsFound: slots.filter((slot) => slot.film).length,
    oldFilms: slots.filter((slot) => slot.film && slot.film.old).length,
    stillOnly: slots.filter((slot) => !slot.film).length,
    oldRuleStills: slots.filter((slot) => slot.still.oldRule).length,
    accepted: slots.filter((slot) => slot.film && slot.film.accepted).map((slot) => slot.key),
    byKind,
    artFixes: meta.artFixes,
    fixesPresent: meta.fixesPresent,
  };
}

function kindCounts(slots) {
  const kinds = ['opening', ...PLACE_KINDS, 'ending'];
  return kinds.map((kind) => ({ kind, ...countKind(slots, kind) }));
}

function groupByFolder(slots, pred) {
  const lines = [];
  let current = '';
  let kinds = [];
  function flush() {
    if (current) lines.push(`- ${current}: ${kinds.join(', ')}`);
  }
  for (const slot of slots) {
    if (!pred(slot)) continue;
    if (slot.folder !== current) {
      flush();
      current = slot.folder;
      kinds = [];
    }
    kinds.push(slot.kind);
  }
  flush();
  return lines;
}

function statusWord(miss) {
  if (miss.status === 404 || miss.status === 410) return 'NOT FOUND';
  if (miss.error) return `PROBE FAILED (${miss.error})`;
  if (miss.status) return `HTTP ${miss.status}`;
  return 'NOT FOUND';
}

export function renderReadme(slots, meta) {
  const counts = kindCounts(slots);
  const countRows = counts.map((row) => (
    `| ${row.kind} | ${row.slots} | ${row.gameTry} | ${row.old} | ${row.none} | ${row.accepted} |`
  ));
  const oldLines = groupByFolder(slots, (slot) => slot.film && slot.film.old);
  const stillOnly = groupByFolder(slots, (slot) => !slot.film);
  const oldRule = groupByFolder(slots, (slot) => slot.still.oldRule);
  const accepted = slots.filter((slot) => slot.film && slot.film.accepted).map((slot) => `- ${slot.key} \`${slot.film.url}\``);
  const endingParts = slots.find((slot) => slot.key === 'ending/ending')?.still.parts || [];
  const endingLines = endingParts.map((part) => `- \`${part.url}\``);

  const missed = [];
  for (const slot of slots) {
    for (const miss of slot.missed) {
      if (!miss.url) {
        missed.push(`- ${slot.key} ${miss.role}: NOT FOUND (no candidate)`);
        continue;
      }
      missed.push(`- ${slot.key} ${miss.role}: ${statusWord(miss)} \`${miss.url}\``);
    }
  }

  const manifestLine = meta.manifestPresent
    ? `Present (\`${meta.manifestLastModified || 'no Last-Modified'}\`).`
    : `NOT FOUND${meta.manifestError ? ` (${meta.manifestError})` : ''}. Film entries have no source or source_md5.`;

  let fixesLine = 'NOT FOUND. No URL was rewritten.';
  if (meta.fixesError) fixesLine = `Present, but the JSON could not be read (${meta.fixesError}). No URL was rewritten.`;
  else if (meta.fixesPresent && meta.artFixes === 0) {
    fixesLine = `Present, and no URL pairs were found. Top-level keys: ${meta.fixKeys.join(', ') || '(none)'}.`;
  } else if (meta.fixesPresent) fixesLine = `Applied ${meta.artFixes} replacement${meta.artFixes === 1 ? '' : 's'}.`;

  const manifestYes = meta.manifestYes || [];
  const locked = [...ACCEPTED_HISTORY].map((folder) => `films/${folder}/history-film.mp4`);
  const sameYes = manifestYes.length === locked.length && locked.every((item) => manifestYes.includes(item));
  const yesLine = meta.manifestPresent
    ? (sameYes
      ? 'The manifest `accepted` column lists the same five history films.'
      : `The manifest \`accepted=yes\` film list differs from the locked list: ${manifestYes.join(', ') || '(none)'}. This file keeps the locked list.`)
    : 'Manifest accepted column: NOT FOUND.';

  return `# oo-game-try clip map

Clip list for the test game. The shell plays a film when \`clips.json\` has one, and otherwise shows that slot's still for as long as the voice lines last.

Re-running this script is the only step when new films land:

\`\`\`bash
node oo-game-try/content/media/build-clips.mjs
\`\`\`

Run it from the repository root. The script uses paths next to itself, so the working directory can be anywhere. It rewrites:

- \`oo-game-try/content/clips.json\`
- \`oo-game-try/content/stills.json\`
- \`oo-game-try/content/media/README.md\` (this file)

Offline checks, with no network:

\`\`\`bash
node oo-game-try/content/media/build-clips.mjs --self-test
node oo-game-try/content/media/build-clips.mjs --check
\`\`\`

Last probe: ${meta.probedAt}

## How a film is chosen

Each slot is checked with HTTP HEAD. Redirects are followed. The first URL that returns a file wins.

1. \`https://mrjkorea.github.io/operation-override-media/game-try/films/<folder>/<kind>.mp4\`
   Opening is \`game-try/films/opening-film.mp4\`. Ending is \`game-try/ending/ending-film.mp4\`.
2. Greeting and friend-loop only, when step 1 has no file: \`https://mrjkorea.github.io/operation-override-media/<folder>/<kind>.mp4\`. The entry is marked \`"old": true\`.
3. When neither URL is a file, \`films[slot]\` is \`null\`. The shell shows the still.

Arrival, key-won, and history-film resolve only to a game-try film. A missing game-try file stays \`null\`.

\`accepted\` is \`true\` only for \`history-film\` of 27-mexico, 28-berlin, 34-zurich, 35-cook-islands, and 38-south-africa, and only when that film file was found. ${yesLine}

When \`game-try/manifest.tsv\` lists the chosen game-try file, \`source\` and \`source_md5\` are copied onto the entry. The ending film is marked \`"unchecked": true\` while its manifest kind still says it is the old unchecked ending.

Stored URLs are page-relative from \`oo-game-try/index.html\` (\`../operation-override-media/...\`, \`../operation-override/assets/...\`).

## How a still is chosen

Every film slot has a still key.

| Slot | Still |
| --- | --- |
| arrival, key-won | \`game-try/stills/<folder>/<kind>-start.webp\`. When that file is missing, \`../operation-override/assets/<folder>/<kind>.webp\` with \`"old-rule": true\`. |
| greeting | \`../operation-override/assets/<folder>/greeting.webp\` |
| friend-loop | \`../operation-override/assets/<folder>/friend.webp\` |
| history-film | \`../operation-override/assets/<folder>/history-1.webp\` through \`history-4.webp\`, in that order |
| opening | \`../operation-override/assets/opening/opening-film.webp\` |
| ending | \`game-try/ending/end-*.webp\`, names taken from \`manifest.tsv\`, in manifest order |

## art-fixes/fixes.json

When \`oo-game-try/art-fixes/fixes.json\` exists, every chosen film and still URL is rewritten before the files are saved. This run: ${fixesLine}

Shapes the script reads:

- \`{ "replacements": [ { "old": "<url>", "new": "<url>" } ] }\` (\`from\` / \`url\` and \`to\` / \`replacement\` work too; a \`fixes\` or \`urls\` array is read the same way)
- \`{ "replace": { "<old url>": "<new url>" } }\`
- A flat object whose keys are URLs

A match counts whether the old URL is absolute (\`https://mrjkorea.github.io/...\`), root-relative (\`/operation-override/...\`), or page-relative (\`../operation-override/...\`).

## JSON shape

\`clips.json\` is \`{ "version": 1, "films": {...}, "stills": {...} }\`.

- Key \`<folder>/<kind>\`. Opening is \`opening/opening\`. Ending is \`ending/ending\`. Place keys are \`01-france/arrival\` and the same for \`key-won\`, \`greeting\`, \`friend-loop\`, \`history-film\`.
- \`films[key]\` is \`{ "url", "accepted", "old" }\` plus \`source\`, \`source_md5\`, and \`unchecked\` when they apply, or \`null\`.
- \`stills[key]\` is one URL string. \`history-film\` and \`ending\` are arrays of URLs in show order.
- \`stills.json\` \`slots[key]\` is \`{ "urls": [...], "old-rule": false }\` plus \`source\` / \`source_md5\` when the manifest has them. Ending parts that carry their own source are listed under \`parts\`.

There are ${PLACES.length} places and ${allSlots().length} film slots (opening, 40 places × 5 kinds, ending).

## This probe

Manifest: ${manifestLine}

| Kind | Slots | game-try film | old film | no film | accepted |
| --- | ---: | ---: | ---: | ---: | ---: |
${countRows.join('\n')}

### Accepted films

${accepted.length ? accepted.join('\n') : '- none'}

### Old films

These greeting and friend-loop slots use the old media-root film. A new game-try file replaces them on the next run.

${oldLines.length ? oldLines.join('\n') : '- none'}

### Slots with no film

The shell shows the still.

${stillOnly.length ? stillOnly.join('\n') : '- none'}

### Old-rule stills

Arrival or key-won stills that fell back to \`operation-override/assets/<folder>/<kind>.webp\`.

${oldRule.length ? oldRule.join('\n') : '- none'}

### Ending stills

${endingLines.length ? endingLines.join('\n') : '- NOT FOUND'}

### Missing URLs

A game-try greeting or friend-loop miss is expected while those films are being remade. Any other miss is a hole in this probe.

${missed.length ? missed.join('\n') : '- none'}
`;
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

async function build() {
  const fixes = readFixes();
  if (fixes.error) {
    console.error(`art-fixes/fixes.json is not valid JSON: ${fixes.error}`);
    process.exit(1);
  }
  const manifestFetch = await fetchManifest();
  const manifest = manifestFetch.present ? parseManifest(manifestFetch.text) : new Map();
  const slots = allSlots();
  const urls = collectUrls(slots, manifest);
  process.stderr.write(`Probing ${urls.length} URLs...\n`);
  let done = 0;
  const probed = await mapPool(urls, CONCURRENCY, async (url) => {
    const result = await probeUrl(url);
    done += 1;
    if (done % 40 === 0 || done === urls.length) process.stderr.write(`  ${done}/${urls.length}\n`);
    return [url, result];
  });
  const probes = new Map(probed);
  const model = buildModel(probes, manifest, fixes.map);
  const artFixes = model.reduce((sum, slot) => {
    const filmFix = slot.film && slot.film['art-fix'] ? 1 : 0;
    const stillFix = slot.still.artFix ? 1 : 0;
    return sum + filmFix + stillFix;
  }, 0);
  const meta = {
    probedAt: new Date().toISOString(),
    manifestPresent: manifestFetch.present,
    manifestLastModified: manifestFetch.lastModified,
    manifestError: manifestFetch.error || (manifestFetch.present ? '' : `HTTP ${manifestFetch.status}`),
    fixesPresent: fixes.present,
    fixesError: fixes.error,
    fixKeys: fixes.keys,
    artFixes,
    manifestYes: manifestYesFilms(manifest),
  };
  const { clips, stills } = bundleFromSlots(model, meta);
  const errors = validateBundle(clips, stills);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  writeJson(CLIPS_PATH, clips);
  writeJson(STILLS_PATH, stills);
  fs.writeFileSync(README_PATH, renderReadme(model, meta));
  const summary = stills.summary;
  console.log(JSON.stringify({
    slots: summary.filmSlots,
    filmsFound: summary.filmsFound,
    oldFilms: summary.oldFilms,
    stillOnly: summary.stillOnly,
    oldRuleStills: summary.oldRuleStills,
    accepted: summary.accepted,
    missing: stills.missing.length,
    byKind: summary.byKind,
  }, null, 2));
}

function check() {
  if (!fs.existsSync(CLIPS_PATH) || !fs.existsSync(STILLS_PATH)) {
    console.error('clips.json or stills.json: NOT FOUND. Run the script with no arguments first.');
    process.exit(1);
  }
  const clips = JSON.parse(fs.readFileSync(CLIPS_PATH, 'utf8'));
  const stills = JSON.parse(fs.readFileSync(STILLS_PATH, 'utf8'));
  const errors = validateBundle(clips, stills);
  const gaps = snapshotGaps(clips, stills);
  if (errors.length || gaps.length) {
    console.error([...errors, ...gaps].join('\n'));
    process.exit(1);
  }
  console.log(`check ok: ${Object.keys(clips.films).length} slots, ${stills.summary?.filmsFound ?? '?'} films`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function selfTest() {
  assert(PLACES.length === 40, '40 places');
  assert(allSlots().length === 202, '202 slots');
  assert(new Set(allSlots().map((slot) => slotKey(slot.folder, slot.kind))).size === 202, 'unique keys');

  const arrival = filmCandidates('01-france', 'arrival');
  assert(arrival.length === 1, 'arrival has one candidate');
  assert(arrival[0].url.endsWith('/game-try/films/01-france/arrival.mp4'), 'arrival game-try url');
  assert(arrival[0].old === false, 'arrival is not old');

  const greeting = filmCandidates('13-rio-de-janeiro', 'greeting');
  assert(greeting.length === 2, 'greeting has a fallback');
  assert(greeting[1].old === true, 'greeting fallback is old');
  assert(greeting[1].url === `${ORIGIN}/operation-override-media/13-rio-de-janeiro/greeting.mp4`, 'old greeting url');
  assert(!greeting[1].url.includes('/game-try/'), 'old greeting is outside game-try');

  const history = filmCandidates('27-mexico', 'history-film');
  assert(history.length === 1 && history[0].url.includes('/game-try/films/27-mexico/history-film.mp4'), 'history stays on game-try');

  const opening = filmCandidates('opening', 'opening');
  assert(opening[0].url.endsWith('/game-try/films/opening-film.mp4'), 'opening film name');
  const ending = filmCandidates('ending', 'ending');
  assert(ending[0].url.endsWith('/game-try/ending/ending-film.mp4'), 'ending film name');

  assert(isAccepted('27-mexico', 'history-film') === true, 'mexico history accepted');
  assert(isAccepted('27-mexico', 'arrival') === false, 'mexico arrival not accepted');
  assert(isAccepted('01-france', 'history-film') === false, 'france history not accepted');
  for (const folder of ACCEPTED_HISTORY) assert(isAccepted(folder, 'history-film'), folder);

  const friendStill = stillCandidates('01-france', 'friend-loop', new Map());
  assert(friendStill.length === 1 && friendStill[0].url.endsWith('/01-france/friend.webp'), 'friend still name');
  const greetStill = stillCandidates('02-amsterdam', 'greeting', new Map());
  assert(greetStill[0].url.endsWith('/02-amsterdam/greeting.webp'), 'greeting still name');
  const histStill = stillCandidates('04-canada', 'history-film', new Map());
  assert(histStill.map((item) => item.url.match(/history-\d\.webp$/)[0]).join(',') === 'history-1.webp,history-2.webp,history-3.webp,history-4.webp', 'history order');
  const arrivalStill = stillCandidates('05-japan', 'arrival', new Map());
  assert(arrivalStill[0].url.endsWith('/stills/05-japan/arrival-start.webp') && arrivalStill[0].oldRule === false, 'new arrival still');
  assert(arrivalStill[1].oldRule === true && arrivalStill[1].url.endsWith('/05-japan/arrival.webp'), 'old-rule arrival still');

  const manifest = parseManifest([
    'path\tkind\tsource\tsource_md5\taccepted',
    'films/27-mexico/history-film.mp4\tfilm-history-film\tplaces-from-drive/27-mexico/history-film.mp4\tabc123\tyes',
    'films/16-lake-titicaca/arrival.mp4\tfilm-arrival\toperation-override PR10 oo-film-stills/16-lake-titicaca/arrival.mp4\tfff\tno',
    'ending/ending-film.mp4\tfilm-ending-OLD-27Nov-unchecked\too-art/shared/ending/ending-film.mp4\tdead\tno',
    'ending/end-station.webp\tending-still\too-art/shared/ending/end-station.png\t111\tunknown',
    'ending/end-boom.webp\tending-still\too-art/shared/ending/end-boom.png\t222\tunknown',
  ].join('\n'));
  assert(manifest.get('films/27-mexico/history-film.mp4').source_md5 === 'abc123', 'manifest md5');
  assert(manifest.get('films/16-lake-titicaca/arrival.mp4').source.includes('PR10'), 'manifest source keeps spaces');
  assert(endingStillPaths(manifest).join(',') === 'ending/end-station.webp,ending/end-boom.webp', 'ending still order follows the manifest');

  const oldArrival = `${ORIGIN}/operation-override-media/01-france/arrival.mp4`;
  const probes = new Map([
    [oldArrival, { ok: true, status: 200 }],
    [`${ORIGIN}/operation-override-media/game-try/films/01-france/arrival.mp4`, { ok: false, status: 404 }],
  ]);
  const missedArrival = chooseFilm('01-france', 'arrival', probes, new Map(), new Map());
  assert(missedArrival.film === null, 'missing game-try arrival stays null even if the old film exists');

  const oldGreet = `${ORIGIN}/operation-override-media/01-france/greeting.mp4`;
  const newGreet = `${ORIGIN}/operation-override-media/game-try/films/01-france/greeting.mp4`;
  const greetProbes = new Map([
    [newGreet, { ok: false, status: 404 }],
    [oldGreet, { ok: true, status: 200 }],
  ]);
  const greetPick = chooseFilm('01-france', 'greeting', greetProbes, new Map(), new Map());
  assert(greetPick.film.old === true && greetPick.film.accepted === false, 'old greeting flags');
  assert(greetPick.film.url === '../operation-override-media/01-france/greeting.mp4', 'old greeting relative url');

  const mexicoUrl = `${ORIGIN}/operation-override-media/game-try/films/27-mexico/history-film.mp4`;
  const mexicoProbes = new Map([[mexicoUrl, { ok: true, status: 200 }]]);
  const mexicoPick = chooseFilm('27-mexico', 'history-film', mexicoProbes, manifest, new Map());
  assert(mexicoPick.film.accepted === true, 'found mexico history is accepted');
  assert(mexicoPick.film.source_md5 === 'abc123', 'source_md5 copied');
  assert(mexicoPick.film.old === false && !mexicoPick.film.unchecked, 'mexico history is a current film');

  const endProbes = new Map([[`${ORIGIN}/operation-override-media/game-try/ending/ending-film.mp4`, { ok: true, status: 200 }]]);
  const endPick = chooseFilm('ending', 'ending', endProbes, manifest, new Map());
  assert(endPick.film.unchecked === true && endPick.film.accepted === false, 'ending stays unchecked');
  assert(endPick.film.source === 'oo-art/shared/ending/ending-film.mp4', 'ending source copied');

  const fixMap = loadFixMap({
    replacements: [{ old: '../operation-override/assets/01-france/greeting.webp', new: '../oo-game-try/art-fixes/france-greeting.webp' }],
    replace: { [`${ORIGIN}/operation-override-media/01-france/greeting.mp4`]: `${ORIGIN}/operation-override-media/game-try/films/01-france/greeting.mp4` },
  });
  assert(fixMap.size === 2, 'two fix pairs');
  const fixedGreet = chooseFilm('01-france', 'greeting', greetProbes, new Map(), fixMap);
  assert(fixedGreet.film.url === '../operation-override-media/game-try/films/01-france/greeting.mp4', 'absolute fix stored page-relative');
  assert(fixedGreet.film['art-fix'] === true, 'art-fix flag');
  assert(fixedGreet.film.old === false, 'rewritten greeting is not marked old');

  const flat = loadFixMap({ '../operation-override/assets/01-france/friend.webp': '/operation-override/assets/01-france/friend.webp' });
  assert(applyFix('../operation-override/assets/01-france/friend.webp', flat) === '../operation-override/assets/01-france/friend.webp', 'root-relative fix normalizes');

  const stillProbes = new Map([
    [`${ORIGIN}/operation-override-media/game-try/stills/01-france/arrival-start.webp`, { ok: false, status: 404 }],
    [`${ORIGIN}/operation-override/assets/01-france/arrival.webp`, { ok: true, status: 200 }],
    [`${ORIGIN}/operation-override/assets/01-france/history-1.webp`, { ok: true, status: 200 }],
    [`${ORIGIN}/operation-override/assets/01-france/history-2.webp`, { ok: true, status: 200 }],
    [`${ORIGIN}/operation-override/assets/01-france/history-3.webp`, { ok: false, status: 404 }],
    [`${ORIGIN}/operation-override/assets/01-france/history-4.webp`, { ok: true, status: 200 }],
  ]);
  const arrivalFallback = chooseStills('01-france', 'arrival', stillProbes, new Map(), new Map());
  assert(arrivalFallback.still.oldRule === true, 'old-rule flag');
  assert(arrivalFallback.still.urls[0] === '../operation-override/assets/01-france/arrival.webp', 'fallback still url');
  const historyPick = chooseStills('01-france', 'history-film', stillProbes, new Map(), new Map());
  assert(historyPick.still.urls.length === 3 && historyPick.missed.length === 1, 'history list skips a missing frame');

  const newStill = `${ORIGIN}/operation-override-media/game-try/stills/08-singapore/key-won-start.webp`;
  const manifest2 = parseManifest('stills/08-singapore/key-won-start.webp\tstart-still\taction-films/08-singapore/key-won-start.png\tabc\tno\n');
  const keyProbes = new Map([[newStill, { ok: true, status: 200 }]]);
  const keyPick = chooseStills('08-singapore', 'key-won', keyProbes, manifest2, new Map());
  assert(keyPick.still.oldRule === false && keyPick.still.source_md5 === 'abc', 'start still copies manifest');

  const emptyFixes = loadFixMap({ version: 1, notes: 'hi' });
  assert(emptyFixes.size === 0, 'notes are not URLs');
}

function main() {
  const args = process.argv.slice(2);
  const flags = new Set(args);
  for (const flag of flags) {
    if (flag !== '--self-test' && flag !== '--check') {
      console.error(`Unknown argument: ${flag}`);
      console.error('Usage: node build-clips.mjs [--self-test] [--check]');
      process.exit(1);
    }
  }
  selfTest();
  if (flags.has('--self-test')) {
    console.log('self-test ok');
    return;
  }
  if (flags.has('--check')) {
    check();
    return;
  }
  return build();
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  Promise.resolve()
    .then(() => main())
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
