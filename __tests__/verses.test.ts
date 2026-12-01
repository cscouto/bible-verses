import { planReminders } from '../src/plan';
import { indexForDate, reference, TRANSLATIONS, VERSE_COUNT, verseAt } from '../src/verses';

describe('verse data', () => {
  test.each(TRANSLATIONS.map((item) => [item.id]))('%s has its own text for each passage', (id) => {
    const file = require(`../src/data/${id}.json`);
    expect(file.id).toBe(id);
    expect(file.verses).toHaveLength(VERSE_COUNT);
    for (const verse of file.verses) {
      expect(verse.text.length).toBeGreaterThan(10);
      expect(verse.text).toBe(verse.text.trim());
    }
  });

  test('each translation has the same passages in the same order', () => {
    const [first, ...others] = TRANSLATIONS;
    const refs = first.verses.map((verse) => verse.ref);
    expect(new Set(refs).size).toBe(VERSE_COUNT);
    for (const other of others) {
      expect(other.verses.map((verse) => verse.ref)).toEqual(refs);
    }
  });

  test('translations of one language do not share all text', () => {
    const texts = TRANSLATIONS.map((item) => item.verses.map((verse) => verse.text).join('|'));
    expect(new Set(texts).size).toBe(TRANSLATIONS.length);
  });

  test('a year has no verse two times', () => {
    expect(VERSE_COUNT).toBeGreaterThanOrEqual(366);
    const start = new Date(2027, 0, 1);
    const indexes = Array.from({ length: 366 }, (_, day) =>
      indexForDate(new Date(start.getFullYear(), 0, 1 + day)),
    );
    expect(new Set(indexes).size).toBe(366);
  });

  test('the reference of a psalm is singular', () => {
    const psalm = TRANSLATIONS[0].verses.find((verse) => verse.ref === 'PSA.23.1-3')!;
    expect(reference(psalm)).toBe('Psalm 23:1–3');
  });
});

describe('reminder plan', () => {
  const options = { hour: 9, minute: 0, translation: 'bsb' as const };

  test('starts today when the time is still to come', () => {
    const plan = planReminders(new Date(2026, 11, 1, 8, 59), options);
    expect(plan).toHaveLength(60);
    expect(plan[0].date).toEqual(new Date(2026, 11, 1, 9, 0));
    expect(plan[59].date).toEqual(new Date(2027, 0, 29, 9, 0));
  });

  test('starts tomorrow when the time of today is in the past', () => {
    const plan = planReminders(new Date(2026, 11, 1, 9, 0), options);
    expect(plan[0].date).toEqual(new Date(2026, 11, 2, 9, 0));
  });

  test('each reminder has the verse of its day', () => {
    const plan = planReminders(new Date(2026, 11, 1, 12, 0), options, 5);
    for (const item of plan) {
      const verse = verseAt('bsb', indexForDate(item.date));
      expect(item.title).toBe(reference(verse));
      expect(item.body).toBe(verse.text);
      expect(item.ref).toBe(verse.ref);
    }
  });

  test('keeps the local time across a change of the clock', () => {
    const plan = planReminders(new Date(2027, 2, 20, 12, 0), options, 20);
    for (const item of plan) {
      expect(item.date.getHours()).toBe(9);
      expect(item.date.getMinutes()).toBe(0);
    }
  });

  test('the identifier changes with the time and the translation', () => {
    const now = new Date(2026, 11, 1, 12, 0);
    const base = planReminders(now, options, 1)[0].identifier;
    expect(planReminders(now, { ...options, hour: 7 }, 1)[0].identifier).not.toBe(base);
    expect(planReminders(now, { ...options, translation: 'kjv' }, 1)[0].identifier).not.toBe(base);
    expect(planReminders(now, options, 1)[0].identifier).toBe(base);
  });
});
