import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { shareTranslation } from '../modules/verse-widget';
import { language } from './i18n';
import { defaultTranslation, type TranslationId } from './verses';

export type Settings = {
  translation: TranslationId;
  reminder: boolean;
  /** True after the app showed its own question about the daily verse. */
  reminderAsked: boolean;
  hour: number;
  minute: number;
  /** 0 is small, 1 is medium, 2 is large. */
  textSize: number;
  /** The keys of the marked passages. The newest is first. */
  marked: string[];
  launches: number;
  reviewAsked: boolean;
};

const KEY = '@bible:settings';

const defaults: Settings = {
  translation: defaultTranslation(language),
  reminder: false,
  reminderAsked: false,
  hour: 9,
  minute: 0,
  textSize: 1,
  marked: [],
  launches: 0,
  reviewAsked: false,
};

let current: Settings = defaults;
const listeners = new Set<() => void>();

export async function loadSettings(): Promise<Settings> {
  try {
    const stored = await AsyncStorage.getItem(KEY);
    if (stored) current = { ...defaults, ...JSON.parse(stored) };
  } catch {
    current = defaults;
  }
  // The widget gets the translation at each start, also the first one after an update of the app.
  shareTranslation(current.translation);
  return current;
}

export function getSettings(): Settings {
  return current;
}

export function updateSettings(change: Partial<Settings>): Settings {
  const translationChanged = change.translation !== undefined && change.translation !== current.translation;
  current = { ...current, ...change };
  if (translationChanged) shareTranslation(current.translation);
  listeners.forEach((listener) => listener());
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
  return current;
}

export function toggleMark(ref: string): boolean {
  const isMarked = current.marked.includes(ref);
  updateSettings({
    marked: isMarked ? current.marked.filter((item) => item !== ref) : [ref, ...current.marked],
  });
  return !isMarked;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSettings(): Settings {
  return useSyncExternalStore(subscribe, getSettings);
}
