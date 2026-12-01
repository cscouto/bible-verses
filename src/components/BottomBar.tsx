import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { strings } from '../i18n';
import { fonts, type Palette } from '../theme';
import { ArrowIcon, MarkIcon, ShareIcon } from './Icons';
import { Tap } from './Tap';

type Props = {
  palette: Palette;
  marked: boolean;
  onMark: () => void;
  onShare: () => void;
  onNext: () => void;
};

export function BottomBar({ palette, marked, onMark, onShare, onNext }: Props) {
  const stamp = useSharedValue(1);

  useEffect(() => {
    if (!marked) return;
    stamp.value = withSequence(withTiming(1.5, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 260 }));
  }, [marked, stamp]);

  const stampStyle = useAnimatedStyle(() => ({ transform: [{ scale: stamp.value }] }));
  const label = [styles.label, { color: palette.ink }];

  return (
    <View style={[styles.bar, { backgroundColor: palette.paper, borderTopColor: palette.rule }]}>
      <Tap onPress={onMark} label={marked ? strings.removeMark : strings.mark} style={styles.button}>
        <Animated.View style={stampStyle}>
          <MarkIcon color={marked ? palette.red : palette.ink} filled={marked} size={22} />
        </Animated.View>
        <Text style={[label, marked && { color: palette.red }]}>{marked ? strings.marked : strings.mark}</Text>
      </Tap>
      <Tap onPress={onShare} label={strings.share} style={styles.button}>
        <ShareIcon color={palette.ink} size={22} />
        <Text style={label}>{strings.share}</Text>
      </Tap>
      <View style={styles.space} />
      <Tap onPress={onNext} label={strings.next} style={styles.button}>
        <Text style={[styles.label, { color: palette.red }]}>{strings.next}</Text>
        <ArrowIcon color={palette.red} size={22} />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 58,
    paddingHorizontal: 24,
    gap: 22,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  button: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  label: { fontFamily: fonts.smallCaps, fontSize: 16, letterSpacing: 1 },
  space: { flex: 1 },
});
