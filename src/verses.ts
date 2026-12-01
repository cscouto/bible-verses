import arc1911 from './data/arc1911.json';
import bpm from './data/bpm.json';
import bsb from './data/bsb.json';
import kjv from './data/kjv.json';
import rv1909 from './data/rv1909.json';
import web from './data/web.json';

export type Language = 'en' | 'pt' | 'es';

export type TranslationId = 'bsb' | 'kjv' | 'web' | 'bpm' | 'arc1911' | 'rv1909';

export type Verse = {
  /** Stable key, for example `JHN.3.16`. It is the same in each translation. */
  ref: string;
  book: string;
  chapter: number;
  verses: string;
  text: string;
};

type Translation = {
  id: TranslationId;
  name: string;
  short: string;
  language: Language;
  verses: Verse[];
};

export const TRANSLATIONS: Translation[] = [
  { id: 'bsb', name: 'Berean Standard Bible', short: 'BSB', language: 'en', verses: bsb.verses },
  { id: 'kjv', name: 'King James Version', short: 'KJV', language: 'en', verses: kjv.verses },
  { id: 'web', name: 'World English Bible', short: 'WEB', language: 'en', verses: web.verses },
  { id: 'bpm', name: 'Bíblia Portuguesa Mundial', short: 'BPM', language: 'pt', verses: bpm.verses },
  { id: 'arc1911', name: 'Almeida 1911 (grafia original)', short: 'ARC 1911', language: 'pt', verses: arc1911.verses },
  { id: 'rv1909', name: 'Reina-Valera 1909', short: 'RV1909', language: 'es', verses: rv1909.verses },
];

/** The number of passages. Each translation has the same passages in the same order. */
export const VERSE_COUNT = bsb.verses.length;

export function translation(id: TranslationId): Translation {
  return TRANSLATIONS.find((item) => item.id === id) ?? TRANSLATIONS[0];
}

export function defaultTranslation(language: Language): TranslationId {
  return TRANSLATIONS.find((item) => item.language === language)!.id;
}

export function verseAt(id: TranslationId, index: number): Verse {
  return translation(id).verses[index % VERSE_COUNT];
}

export function indexOfRef(ref: string): number {
  return bsb.verses.findIndex((verse) => verse.ref === ref);
}

/** The count of local calendar days since 1 January 1970. */
export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

/** The passage of a calendar day. The notification and the app use the same rule. */
export function indexForDate(date: Date): number {
  return dayNumber(date) % VERSE_COUNT;
}

export function randomIndex(not: number[]): number {
  for (;;) {
    const index = Math.floor(Math.random() * VERSE_COUNT);
    if (!not.includes(index)) return index;
  }
}

export function reference(verse: Verse): string {
  const book = verse.book === 'Psalms' ? 'Psalm' : verse.book;
  return `${book} ${verse.chapter}:${verse.verses.replace('-', '–')}`;
}
