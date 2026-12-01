import { indexForDate, reference, verseAt, type TranslationId } from './verses';

/** iOS keeps 64 pending notifications at most. */
export const DAYS_AHEAD = 60;

export type PlannedReminder = {
  identifier: string;
  date: Date;
  title: string;
  body: string;
  ref: string;
};

export type ReminderOptions = {
  hour: number;
  minute: number;
  translation: TranslationId;
};

/**
 * Gives one reminder for each of the next days, with the verse of that day.
 * The identifier changes when the time, the time zone or the translation changes.
 */
export function planReminders(now: Date, options: ReminderOptions, days = DAYS_AHEAD): PlannedReminder[] {
  const plan: PlannedReminder[] = [];
  for (let offset = 0; plan.length < days; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, options.hour, options.minute);
    if (date <= now) continue;
    const verse = verseAt(options.translation, indexForDate(date));
    plan.push({
      identifier: `verse-${date.getTime()}-${options.translation}`,
      date,
      title: reference(verse),
      body: verse.text,
      ref: verse.ref,
    });
  }
  return plan;
}
