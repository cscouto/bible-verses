import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { type ReactNode, useEffect, useState } from 'react';
import {
  BackHandler,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';

import { formatTime, localeTag, strings } from '../i18n';
import { reminderPermission, requestReminderPermission } from '../reminders';
import { toggleMark, updateSettings, type Settings } from '../settings';
import { fonts, type Palette } from '../theme';
import { indexOfRef, reference, translation, TRANSLATIONS, verseAt } from '../verses';
import { BackIcon, CheckIcon, CloseIcon, MarkIcon } from './Icons';
import { Tap } from './Tap';

const STORE_URL = Platform.select({
  ios: 'https://apps.apple.com/app/id6748262172',
  default: 'https://play.google.com/store/apps/details?id=com.cscouto.mybibleverses',
});
const REVIEW_URL = Platform.select({
  ios: `${STORE_URL}?action=write-review`,
  default: 'market://details?id=com.cscouto.mybibleverses',
});

export type ContentsSection = 'contents' | 'marked' | 'daily' | 'translation';

type Props = {
  palette: Palette;
  insets: EdgeInsets;
  settings: Settings;
  initial?: ContentsSection;
  onClose: () => void;
  onOpenVerse: (ref: string) => void;
};

export function ContentsSheet({ palette, insets, settings, initial = 'contents', onClose, onOpenVerse }: Props) {
  const [section, setSection] = useState<ContentsSection>(initial);
  const [blocked, setBlocked] = useState(false);

  // The Android back button goes one step back in the sheet.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (section === 'contents') onClose();
      else setSection('contents');
      return true;
    });
    return () => subscription.remove();
  }, [onClose, section]);

  const title = {
    contents: strings.contents,
    marked: strings.markedVerses,
    daily: strings.dailyVerse,
    translation: strings.translation,
  }[section];

  async function setReminder(enabled: boolean) {
    if (enabled) {
      const allowed = (await reminderPermission()) === 'allowed' || (await requestReminderPermission());
      setBlocked(!allowed);
      if (!allowed) return;
    }
    updateSettings({ reminder: enabled, reminderAsked: true });
  }

  function setTime(date: Date) {
    updateSettings({ hour: date.getHours(), minute: date.getMinutes() });
  }

  const time = new Date(2000, 0, 1, settings.hour, settings.minute);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(200)} style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={strings.done} />
      </Animated.View>

      <Animated.View
        entering={SlideInDown.springify().damping(22).stiffness(210)}
        exiting={SlideOutDown.duration(240)}
        style={[styles.sheet, { backgroundColor: palette.paper, paddingBottom: insets.bottom + 18 }]}
      >
        <View style={[styles.ruleThick, { backgroundColor: palette.rule }]} />
        <View style={[styles.ruleThin, { backgroundColor: palette.rule }]} />

        <View style={styles.head}>
          {section === 'contents' ? null : (
            <Tap onPress={() => setSection('contents')} label={strings.back} style={styles.headButton}>
              <BackIcon color={palette.ink} size={22} />
            </Tap>
          )}
          <Text style={[styles.title, { color: palette.red }]}>{title}</Text>
          <View style={styles.space} />
          <Tap onPress={onClose} label={strings.done} style={styles.headButton}>
            <CloseIcon color={palette.ink} size={22} />
          </Tap>
        </View>

        <Animated.View key={section} entering={FadeInDown.duration(260)}>
          {section === 'contents' ? (
            <View>
              <Row palette={palette} label={strings.markedVerses} value={`${settings.marked.length}`} onPress={() => setSection('marked')} />
              <Row
                palette={palette}
                label={strings.dailyVerse}
                value={settings.reminder ? formatTime(settings.hour, settings.minute) : strings.off}
                onPress={() => setSection('daily')}
              />
              <Row
                palette={palette}
                label={strings.translation}
                value={translation(settings.translation).short}
                onPress={() => setSection('translation')}
              />
              <Row
                palette={palette}
                label={strings.textSize}
                value={strings.sizes[settings.textSize]}
                onPress={() => updateSettings({ textSize: (settings.textSize + 1) % 3 })}
              />
              <Row palette={palette} label={strings.rate} onPress={() => Linking.openURL(REVIEW_URL).catch(() => Linking.openURL(STORE_URL))} />
              <Row
                palette={palette}
                label={strings.tellFriend}
                onPress={() => Share.share({ message: `${strings.tellFriendMessage} ${STORE_URL}` }).catch(() => {})}
              />
            </View>
          ) : null}

          {section === 'marked' ? (
            <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
              {settings.marked.length === 0 ? (
                <Text style={[styles.note, { color: palette.inkSoft }]}>{strings.noMarkedVerses}</Text>
              ) : null}
              {settings.marked.map((ref) => {
                const verse = verseAt(settings.translation, indexOfRef(ref));
                return (
                  <View key={ref} style={[styles.marked, { borderBottomColor: palette.paperEdge }]}>
                    <Pressable style={styles.space} onPress={() => onOpenVerse(ref)} accessibilityRole="button">
                      <Text style={[styles.markedReference, { color: palette.red }]}>{reference(verse)}</Text>
                      <Text style={[styles.markedText, { color: palette.ink }]} numberOfLines={2}>
                        {verse.text}
                      </Text>
                    </Pressable>
                    <Tap onPress={() => toggleMark(ref)} label={strings.removeMark} style={styles.headButton}>
                      <MarkIcon color={palette.red} filled size={22} />
                    </Tap>
                  </View>
                );
              })}
            </ScrollView>
          ) : null}

          {section === 'daily' ? (
            <View>
              <View style={styles.row}>
                <Text style={[styles.rowLabel, { color: palette.ink }]}>{strings.dailyVerse}</Text>
                <View style={styles.space} />
                <Switch
                  value={settings.reminder}
                  onValueChange={setReminder}
                  trackColor={{ true: palette.red, false: palette.paperEdge }}
                  thumbColor={Platform.OS === 'android' ? palette.onRed : undefined}
                />
              </View>
              <Text style={[styles.note, { color: palette.inkSoft }]}>{strings.dailyVerseNote}</Text>
              {blocked ? (
                <View style={styles.blocked}>
                  <Text style={[styles.note, { color: palette.red }]}>{strings.blocked}</Text>
                  <Tap onPress={() => Linking.openSettings()} label={strings.openSettings} style={styles.textButton}>
                    <Text style={[styles.value, { color: palette.red }]}>{strings.openSettings}</Text>
                  </Tap>
                </View>
              ) : null}
              {settings.reminder && Platform.OS === 'ios' ? (
                <DateTimePicker
                  mode="time"
                  display="spinner"
                  value={time}
                  locale={localeTag}
                  themeVariant={palette.dark ? 'dark' : 'light'}
                  textColor={palette.ink}
                  onValueChange={(_, date) => setTime(date)}
                  style={styles.picker}
                />
              ) : null}
              {settings.reminder && Platform.OS === 'android' ? (
                <Row
                  palette={palette}
                  label={strings.time}
                  value={formatTime(settings.hour, settings.minute)}
                  onPress={() =>
                    DateTimePickerAndroid.open({
                      mode: 'time',
                      value: time,
                      onValueChange: (_, date) => setTime(date),
                    })
                  }
                />
              ) : null}
            </View>
          ) : null}

          {section === 'translation' ? (
            <View>
              {TRANSLATIONS.map((item) => (
                <Pressable
                  key={item.id}
                  style={styles.row}
                  onPress={() => updateSettings({ translation: item.id })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: item.id === settings.translation }}
                >
                  <Text style={[styles.rowLabel, { color: palette.ink }]}>{item.name}</Text>
                  <View style={styles.space} />
                  {item.id === settings.translation ? <CheckIcon color={palette.red} size={22} /> : null}
                </Pressable>
              ))}
            </View>
          ) : null}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

type RowProps = {
  palette: Palette;
  label: string;
  value?: string;
  onPress: () => void;
};

function Row({ palette, label, value, onPress }: RowProps): ReactNode {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.rowLabel, { color: palette.ink }]}>{label}</Text>
      <Text style={[styles.leaders, { color: palette.inkSoft }]} numberOfLines={1} ellipsizeMode="clip">
        {value === undefined ? '' : ' . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .'}
      </Text>
      {value === undefined ? null : <Text style={[styles.value, { color: palette.red }]}>{value}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '88%', paddingHorizontal: 28 },
  ruleThick: { height: 3, marginHorizontal: -28 },
  ruleThin: { height: StyleSheet.hairlineWidth, marginTop: 3, marginHorizontal: -28 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 22, paddingBottom: 14 },
  headButton: { padding: 4 },
  title: { fontFamily: fonts.smallCaps, fontSize: 19, letterSpacing: 1.8 },
  space: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'baseline', minHeight: 50, paddingVertical: 11 },
  rowLabel: { fontFamily: fonts.roman, fontSize: 21 },
  leaders: { flex: 1, fontFamily: fonts.roman, fontSize: 15, marginHorizontal: 6 },
  value: { fontFamily: fonts.smallCaps, fontSize: 18, letterSpacing: 0.8 },
  note: { fontFamily: fonts.italic, fontSize: 17, lineHeight: 23, paddingVertical: 6 },
  blocked: { alignItems: 'flex-start' },
  textButton: { paddingVertical: 8 },
  picker: { height: 170 },
  list: { maxHeight: 420 },
  marked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  markedReference: { fontFamily: fonts.smallCaps, fontSize: 16, letterSpacing: 1 },
  markedText: { fontFamily: fonts.roman, fontSize: 18, lineHeight: 24, marginTop: 3 },
});
