import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { strings } from './i18n';
import { planReminders } from './plan';
import type { Settings } from './settings';

const CHANNEL = 'daily-verse';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/**
 * Android shows the permission question only when a channel exists.
 * Call this before `requestReminderPermission`.
 */
export async function prepareReminders(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: strings.dailyVerse,
    importance: Notifications.AndroidImportance.DEFAULT,
  });
  // Version 1 used this channel.
  await Notifications.deleteNotificationChannelAsync('default').catch(() => {});
}

function isAllowed(status: Notifications.NotificationPermissionsStatus): boolean {
  return status.granted || status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function reminderPermission(): Promise<'allowed' | 'blocked' | 'notAsked'> {
  const status = await Notifications.getPermissionsAsync();
  if (isAllowed(status)) return 'allowed';
  return status.canAskAgain ? 'notAsked' : 'blocked';
}

export async function requestReminderPermission(): Promise<boolean> {
  await prepareReminders();
  return isAllowed(await Notifications.requestPermissionsAsync());
}

let queue: Promise<void> = Promise.resolve();

/**
 * Makes the pending notifications equal to the plan.
 * It adds only the reminders that are not there and removes the others.
 */
export function syncReminders(settings: Settings): Promise<void> {
  queue = queue.then(() => sync(settings)).catch(() => {});
  return queue;
}

async function sync(settings: Settings): Promise<void> {
  const allowed = isAllowed(await Notifications.getPermissionsAsync());
  const plan = settings.reminder && allowed ? planReminders(new Date(), settings) : [];
  const wanted = new Set(plan.map((item) => item.identifier));
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  const present = new Set(pending.map((item) => item.identifier));

  for (const item of pending) {
    if (!wanted.has(item.identifier)) {
      await Notifications.cancelScheduledNotificationAsync(item.identifier);
    }
  }
  for (const item of plan) {
    if (present.has(item.identifier)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: item.identifier,
      content: { title: item.title, body: item.body, data: { ref: item.ref } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: item.date,
        channelId: CHANNEL,
      },
    });
  }
}

/** The key of the passage in the notification that opened the app, if there is one. */
export function refOfResponse(response: Notifications.NotificationResponse | null): string | undefined {
  const ref = response?.notification.request.content.data?.ref;
  return typeof ref === 'string' ? ref : undefined;
}
