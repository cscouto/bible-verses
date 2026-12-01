import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Linking, Platform, Settings } from 'react-native';

import { syncReminders } from './reminders';
import { getSettings, updateSettings } from './settings';

/**
 * A state of the app that the launch sets. Only development builds read it.
 * The store pictures and the manual checks use it.
 * iOS: `xcrun simctl launch <device> com.cscouto.mybibleverses -scene 'sheet=marked&ads=0'`
 * Android: `adb shell am start -d 'com.cscouto.mybibleverses://scene?sheet=marked&ads=0'`
 */
export type Scene = Record<string, string>;

function parse(query: string): Scene {
  const scene: Scene = {};
  for (const pair of query.split('&')) {
    const [key, value = ''] = pair.split('=');
    if (key) scene[key] = decodeURIComponent(value);
  }
  return scene;
}

function fromUrl(url?: string | null): Scene | undefined {
  return url?.includes('://scene') ? parse(url.split('?')[1] ?? '') : undefined;
}

export function useScene(): Scene | undefined {
  const [scene, setScene] = useState<Scene | undefined>(() => {
    const launch = __DEV__ && Platform.OS === 'ios' ? Settings.get('scene') : undefined;
    return typeof launch === 'string' ? parse(launch) : undefined;
  });
  useEffect(() => {
    if (!__DEV__) return;
    Linking.getInitialURL().then((url) => setScene((value) => value ?? fromUrl(url)));
    const subscription = Linking.addEventListener('url', (event) => setScene(fromUrl(event.url)));
    return () => subscription.remove();
  }, []);
  return scene;
}

/**
 * Sets the daily verse to a time and prints the pending notifications and the ones that came.
 * `HH:MM` uses the permission that the app has. `HH:MM,quiet` gets the quiet permission of iOS, which has no question.
 */
export async function checkReminders(value: string) {
  const [time, mode] = value.split(',');
  const [hour, minute] = time.split(':').map(Number);
  if (mode === 'quiet') await Notifications.requestPermissionsAsync({ ios: { allowProvisional: true, allowAlert: true } });
  updateSettings({ reminder: true, reminderAsked: true, hour, minute });
  await syncReminders(getSettings());

  const pending = await Notifications.getAllScheduledNotificationsAsync();
  const lines = pending.map((item) => `${item.identifier} ${item.content.title}`).sort();
  console.log(`REMINDERS pending=${pending.length}`, lines[0], '...', lines[lines.length - 1]);
  setInterval(async () => {
    const shown = await Notifications.getPresentedNotificationsAsync();
    console.log(`REMINDERS shown=${shown.length}`, shown.map((item) => item.request.content.title).join(', '));
  }, 20000);
}
