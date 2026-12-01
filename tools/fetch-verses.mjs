// Builds src/data/<translation>.json from tools/references.txt.
// Source: bible-api.com (public domain translations).
// Usage: node tools/fetch-verses.mjs [translation ...]
// The API allows 15 requests in 30 seconds. Chapters are cached in tools/.cache.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = join(root, 'tools', '.cache');
const outDir = join(root, 'src', 'data');

const TRANSLATIONS = ['bsb', 'kjv', 'web', 'arc1911', 'bpm', 'rv1909'];
const REQUEST_GAP_MS = 2200;
const ORDER_SEED = 20261201;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const QUOTES = [
  ['“', '”'],
  ['«', '»'],
];

// Makes one passage read well when it stands alone.
function tidy(text) {
  let result = text
    .replace(/\s+/g, ' ')
    .replace(/ ([,;:.!?])/g, '$1')
    // An opening mark after punctuation and before a space is a closing mark in the source.
    .replace(/([,.!?])“ /g, '$1” ')
    .trim();

  // A passage can start or end in the middle of a quotation. Then one mark has no partner.
  for (const [open, close] of QUOTES) {
    const opens = result.split(open).length - 1;
    const closes = result.split(close).length - 1;
    if (opens > closes) result = result.replace(open, '');
    if (closes > opens) {
      const last = result.lastIndexOf(close);
      result = result.slice(0, last) + result.slice(last + 1);
    }
  }
  if (!result.includes('‘')) result = result.replace(/’$/, '');

  // A passage can be a part of a sentence. It gets a capital letter and a full stop.
  return result
    .trim()
    .replace(/[\s,;:—–-]+$/, '')
    .replace(/([\p{L}\p{N}])$/u, '$1.')
    .replace(/\p{L}/u, (letter) => letter.toUpperCase());
}

function parseReference(line) {
  const match = /^(\w+) (\d+):(\d+)(?:-(\d+))?$/.exec(line);
  if (!match) throw new Error(`Bad reference: ${line}`);
  const [, book, chapter, first, last] = match;
  return {
    book,
    chapter: Number(chapter),
    first: Number(first),
    last: Number(last ?? first),
  };
}

// A fixed shuffle. The order is the same for each translation and each build.
function shuffled(items, seed) {
  let state = seed;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

let lastRequest = 0;

async function fetchChapter(translation, book, chapter) {
  const file = join(cacheDir, translation, `${book}.${chapter}.json`);
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    // Not in the cache.
  }
  for (;;) {
    const wait = lastRequest + REQUEST_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    const response = await fetch(`https://bible-api.com/data/${translation}/${book}/${chapter}`);
    if (response.status === 429) {
      await sleep(30000);
      continue;
    }
    if (!response.ok) throw new Error(`${translation} ${book} ${chapter}: HTTP ${response.status}`);
    const json = await response.json();
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(json));
    return json;
  }
}

const lines = (await readFile(join(root, 'tools', 'references.txt'), 'utf8'))
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'));
if (new Set(lines).size !== lines.length) throw new Error('references.txt has a duplicate line');

const references = shuffled(lines.map(parseReference), ORDER_SEED);
const wanted = process.argv.slice(2);
const translations = wanted.length ? wanted : TRANSLATIONS;
let failed = false;

for (const translation of translations) {
  const verses = [];
  let name = '';
  let language = '';
  for (const reference of references) {
    const chapter = await fetchChapter(translation, reference.book, reference.chapter);
    name = chapter.translation.name;
    language = chapter.translation.language;
    const parts = chapter.verses.filter(
      (verse) => verse.verse >= reference.first && verse.verse <= reference.last,
    );
    const range =
      reference.first === reference.last ? `${reference.first}` : `${reference.first}-${reference.last}`;
    if (parts.length !== reference.last - reference.first + 1) {
      console.error(`${translation}: ${reference.book} ${reference.chapter}:${range} is not complete`);
      failed = true;
      continue;
    }
    verses.push({
      ref: `${reference.book}.${reference.chapter}.${range}`,
      book: parts[0].book,
      chapter: reference.chapter,
      verses: range,
      text: tidy(parts.map((verse) => verse.text).join(' ')),
    });
  }
  await mkdir(outDir, { recursive: true });
  await writeFile(
    join(outDir, `${translation}.json`),
    `${JSON.stringify({ id: translation, name, language, verses }, null, 1)}\n`,
  );
  console.log(`${translation}: ${verses.length} passages`);
}

process.exit(failed ? 1 : 0);
