import { StyleSheet, Text, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { formatTime, strings } from '../i18n';
import { fonts, type Palette } from '../theme';
import { Tap } from './Tap';

type Props = {
  palette: Palette;
  hour: number;
  minute: number;
  onAccept: () => void;
  onDecline: () => void;
};

/** The question of the app about the daily verse. The system question comes after "Turn on". */
export function ReminderSlip({ palette, hour, minute, onAccept, onDecline }: Props) {
  return (
    <Animated.View
      entering={SlideInDown.springify().damping(18).stiffness(160)}
      exiting={SlideOutDown.duration(260)}
      style={[styles.slip, { backgroundColor: palette.red }]}
    >
      <Text style={[styles.title, { color: palette.onRed }]}>{strings.slipTitle}</Text>
      <Text style={[styles.body, { color: palette.onRed }]}>
        {strings.slipBody.replace('%s', formatTime(hour, minute))}
      </Text>
      <View style={styles.buttons}>
        <Tap onPress={onDecline} label={strings.notNow} style={styles.button}>
          <Text style={[styles.buttonLabel, { color: palette.onRed }]}>{strings.notNow}</Text>
        </Tap>
        <Tap
          onPress={onAccept}
          label={strings.turnOn}
          style={[styles.button, styles.primary, { backgroundColor: palette.onRed }]}
        >
          <Text style={[styles.buttonLabel, { color: palette.red }]}>{strings.turnOn}</Text>
        </Tap>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slip: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 28, paddingTop: 20, paddingBottom: 16 },
  title: { fontFamily: fonts.roman, fontSize: 26 },
  body: { fontFamily: fonts.italic, fontSize: 18, lineHeight: 24, marginTop: 4 },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 20, marginTop: 14 },
  button: { paddingVertical: 9, paddingHorizontal: 4 },
  primary: { paddingHorizontal: 20 },
  buttonLabel: { fontFamily: fonts.smallCaps, fontSize: 17, letterSpacing: 1.2 },
});
