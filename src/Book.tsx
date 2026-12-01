import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import * as Sharing from 'expo-sharing';
import { StatusBar } from 'expo-status-bar';
import * as StoreReview from 'expo-store-review';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { AdBanner } from './components/AdBanner';
import { BottomBar } from './components/BottomBar';
import { ContentsSheet, type ContentsSection } from './components/ContentsSheet';
import { ContentsIcon } from './components/Icons';
import { Pages, type Entry, type PagesHandle } from './components/Pages';
import { ReminderSlip } from './components/ReminderSlip';
import { ShareCard } from './components/ShareCard';
import { Tap } from './components/Tap';
import { strings } from './i18n';
import {
  prepareReminders,
  refOfResponse,
  reminderPermission,
  requestReminderPermission,
  syncReminders,
} from './reminders';
import { checkReminders, useScene } from './scene';
import { getSettings, toggleMark, updateSettings, useSettings } from './settings';
import { usePalette } from './theme';
import { dayNumber, indexOfRef, translation, verseAt, type TranslationId } from './verses';

/** One opening of the book. A new opening makes new leaves. */
type Opening = {
  id: number;
  day: number;
  firstIndex?: number;
};

function opening(id: number, ref?: string): Opening {
  const index = ref === undefined ? -1 : indexOfRef(ref);
  return { id, day: dayNumber(new Date()), firstIndex: index < 0 ? undefined : index };
}

export function Book() {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const pages = useRef<PagesHandle>(null);
  const card = useRef<ComponentRef<typeof View>>(null);

  const launch = useRef(Notifications.getLastNotificationResponse()).current;
  const handled = useRef(launch?.notification.request.identifier);
  const [open, setOpen] = useState(() => opening(0, refOfResponse(launch)));
  const [shown, setShown] = useState<Entry>();
  const [sheet, setSheet] = useState(false);
  const [slip, setSlip] = useState(false);
  const [sharing, setSharing] = useState(false);
  const scene = useScene();

  useEffect(() => {
    if (!scene) return;
    if (scene.tr) updateSettings({ translation: scene.tr as TranslationId });
    if (scene.size) updateSettings({ textSize: Number(scene.size) });
    if (scene.marked) updateSettings({ marked: scene.marked.split(',') });
    if (scene.ref || scene.turn || scene.date) setOpen((value) => opening(value.id + 1, scene.ref));
    if (scene.next) setTimeout(() => pages.current?.next(), 2500);
    if (scene.home) setTimeout(() => pages.current?.today(), 5500);
    if (scene.share) setSharing(true);
    setSlip(scene.slip === '1');
    setSheet(scene.sheet !== undefined);
    if (scene.reminder) checkReminders(scene.reminder);
  }, [scene]);

  const openAt = useCallback((ref?: string) => {
    setSheet(false);
    setOpen((value) => opening(value.id + 1, ref));
  }, []);

  // A tap on a notification opens the verse of that notification. The tap that started the app is already open.
  useEffect(() => {
    Notifications.clearLastNotificationResponse();
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const identifier = response.notification.request.identifier;
      if (identifier === handled.current) return;
      handled.current = identifier;
      openAt(refOfResponse(response));
    });
    return () => subscription.remove();
  }, [openAt]);

  // On a new day, the book opens at the verse of that day.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      syncReminders(getSettings());
      setOpen((value) => (value.day === dayNumber(new Date()) ? value : opening(value.id + 1)));
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      await prepareReminders();
      if (getSettings().reminderAsked) return;
      const permission = await reminderPermission();
      // A reader of version 1 gave the permission before. The daily verse stays on.
      if (permission === 'allowed') updateSettings({ reminder: true, reminderAsked: true });
      if (permission === 'notAsked') timer = setTimeout(() => setSlip(true), 3600);
    })();
    return () => clearTimeout(timer);
  }, []);

  // The wheel of the time picker gives many values. The app waits for the last one.
  useEffect(() => {
    const timer = setTimeout(() => syncReminders(getSettings()), 600);
    return () => clearTimeout(timer);
  }, [settings.reminder, settings.hour, settings.minute, settings.translation]);

  async function acceptReminder() {
    setSlip(false);
    const allowed = await requestReminderPermission();
    updateSettings({ reminder: allowed, reminderAsked: true });
  }

  function declineReminder() {
    setSlip(false);
    updateSettings({ reminderAsked: true });
  }

  const verse = shown ? verseAt(settings.translation, shown.index) : undefined;
  const marked = verse ? settings.marked.includes(verse.ref) : false;

  function mark() {
    if (!verse) return;
    const isMarked = toggleMark(verse.ref);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (isMarked && settings.launches >= 3 && !settings.reviewAsked) {
      updateSettings({ reviewAsked: true });
      StoreReview.requestReview().catch(() => {});
    }
  }

  // The card is on the screen for one moment. Then the app makes a picture of it.
  useEffect(() => {
    if (!sharing) return;
    const timer = setTimeout(async () => {
      try {
        const uri = await captureRef(card, { format: 'png', quality: 1, fileName: 'My Bible Verses' });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png' });
      } catch {
        // The reader closed the share sheet.
      }
      setSharing(false);
    }, 80);
    return () => clearTimeout(timer);
  }, [sharing]);

  return (
    <View style={[styles.root, { backgroundColor: palette.desk }]}>
      <StatusBar style={palette.dark ? 'light' : 'dark'} />
      <View style={styles.book}>
        <Pages
          key={open.id}
          ref={pages}
          firstIndex={open.firstIndex}
          frozenTurn={scene?.turn ? Number(scene.turn) : undefined}
          date={scene?.date ? new Date(`${scene.date}T12:00:00`) : undefined}
          translationId={settings.translation}
          textSize={settings.textSize}
          palette={palette}
          insets={insets}
          onChange={setShown}
          onOpenToday={openAt}
        />
        <View style={[styles.contents, { top: insets.top + 8 }]}>
          <Tap onPress={() => setSheet(true)} label={strings.contents} style={styles.contentsButton}>
            <ContentsIcon color={palette.ink} size={26} />
          </Tap>
        </View>
        {slip ? (
          <ReminderSlip
            palette={palette}
            hour={settings.hour}
            minute={settings.minute}
            onAccept={acceptReminder}
            onDecline={declineReminder}
          />
        ) : null}
      </View>

      <BottomBar
        palette={palette}
        marked={marked}
        onMark={mark}
        onShare={() => setSharing(true)}
        onNext={() => pages.current?.next()}
      />
      <View style={{ paddingBottom: insets.bottom }}>
        {scene?.ads === '0' ? null : <AdBanner />}
      </View>

      {sharing && verse ? (
        <View style={styles.offscreen} pointerEvents="none">
          <ShareCard ref={card} verse={verse} translationName={translation(settings.translation).name} />
        </View>
      ) : null}

      {sheet ? (
        <ContentsSheet
          palette={palette}
          insets={insets}
          settings={settings}
          initial={scene?.sheet as ContentsSection | undefined}
          onClose={() => setSheet(false)}
          onOpenVerse={openAt}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  book: { flex: 1, overflow: 'hidden' },
  contents: { position: 'absolute', right: 20 },
  contentsButton: { padding: 6 },
  offscreen: { position: 'absolute', left: -2000, top: 0 },
});
