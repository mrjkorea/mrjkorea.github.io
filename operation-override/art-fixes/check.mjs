#!/usr/bin/env node
/**
 * Checks art-fixes/fixes.json against the media-map loader and the webp sizes.
 * Run: node oo-game-try/art-fixes/check.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyFix, loadFixMap } from '../content/media/build-clips.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXES = path.join(HERE, 'fixes.json');

const EXPECTED = {
  '../operation-override/assets/26-cuba/history-3.webp': 'art-fixes/26-cuba-history-3.webp',
  '../operation-override/assets/15-freeport/history-3.webp': 'art-fixes/15-freeport-history-3.webp',
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

const json = JSON.parse(fs.readFileSync(FIXES, 'utf8'));
const keys = Object.keys(json);
if (keys.length !== 2) fail(`expected 2 keys, got ${keys.length}`);

for (const [oldUrl, file] of Object.entries(EXPECTED)) {
  if (json[oldUrl] !== file) fail(`fixes.json value for ${oldUrl} is ${json[oldUrl]}`);
  if (!file.startsWith('art-fixes/') || file.includes('..')) fail(`replacement left the folder: ${file}`);
  const full = path.join(HERE, path.basename(file));
  if (!fs.existsSync(full)) fail(`missing ${file}`);
  const buf = fs.readFileSync(full);
  const size = webpSize(buf, file);
  if (size.width !== 1280 || size.height !== 720) {
    fail(`${file} is ${size.width}x${size.height}, expected 1280x720`);
  }
}

function webpSize(buf, file) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
    fail(`${file} is not a webp`);
  }
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') {
    return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  }
  if (chunk === 'VP8 ') {
    const frame = 20;
    if (buf[frame + 3] !== 0x9d || buf[frame + 4] !== 0x01 || buf[frame + 5] !== 0x2a) {
      fail(`${file} has no VP8 start code`);
    }
    return {
      width: buf.readUInt16LE(frame + 6) & 0x3fff,
      height: buf.readUInt16LE(frame + 8) & 0x3fff,
    };
  }
  fail(`${file} uses an unread webp chunk ${chunk}`);
}

const map = loadFixMap(json);
if (map.size !== 2) fail(`media loader kept ${map.size} pairs`);
for (const [oldUrl, file] of Object.entries(EXPECTED)) {
  const rewritten = applyFix(oldUrl, map);
  if (rewritten !== file) fail(`applyFix(${oldUrl}) -> ${rewritten}`);
  const absolute = `https://mrjkorea.github.io/${oldUrl.slice(3)}`;
  if (applyFix(absolute, map) !== file) fail(`absolute form of ${oldUrl} did not match`);
}

const stray = fs.readdirSync(HERE).filter((name) => !['fixes.json', 'README.md', 'check.mjs', '26-cuba-history-3.webp', '15-freeport-history-3.webp'].includes(name));
if (stray.length) fail(`unexpected files: ${stray.join(', ')}`);

console.log('art-fixes check ok');
