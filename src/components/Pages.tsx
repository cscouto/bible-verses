import * as Haptics from 'expo-haptics';
import { type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  SlideOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { formatDay, strings } from '../i18n';
import type { Palette } from '../theme';
import { indexForDate, randomIndex, translation, verseAt, type TranslationId } from '../verses';
import { Leaf, RIBBON_LEFT, RIBBON_WIDTH } from './Leaf';
import { Ribbon } from './Ribbon';
import { Tap } from './Tap';

export type Entry = {
  id: number;
  /** The place of the passage in the list of passages. */
  index: number;
  kind: 'today' | 'daily' | 'another';
};

export type PagesHandle = {
  next: () => void;
  today: () => void;
};

type Props = {
  ref: Ref<PagesHandle>;
  /** The passage on the first leaf. Without it, the first leaf has the verse of today. */
  firstIndex?: number;
  translationId: TranslationId;
  textSize: number;
  palette: Palette;
  insets: EdgeInsets;
  /** Holds a leaf in the middle of a turn. Only the store pictures use it. */
  frozenTurn?: number;
  /** The day that the first leaf shows. Only the store pictures use it. */
  date?: Date;
  onChange: (entry: Entry) => void;
  onOpenToday: () => void;
};

const TURN = { duration: 640, easing: Easing.inOut(Easing.cubic) };

let lastId = 0;

function entry(index: number, kind: Entry['kind']): Entry {
  lastId += 1;
  return { id: lastId, index, kind };
}

function another(stack: Entry[]): Entry {
  return entry(randomIndex(stack.map((item) => item.index)), 'another');
}

export function Pages(props: Props) {
  const { ref, firstIndex, translationId, textSize, palette, insets, frozenTurn, date, onChange, onOpenToday } = props;
  const { width } = useWindowDimensions();
  const today = useRef(date ?? new Date()).current;

  const [stack, setStack] = useState<Entry[]>(() => {
    const todayIndex = indexForDate(today);
    const first =
      firstIndex === undefined || firstIndex === todayIndex ? entry(todayIndex, 'today') : entry(firstIndex, 'daily');
    return [first, another([first])];
  });
  const [current, setCurrent] = useState(0);
  const [returning, setReturning] = useState(false);

  /** The place of the reader. A whole number is a flat leaf. */
  const position = useSharedValue(frozenTurn ?? 0);
  /** The leaf on which the last turn stopped. */
  const base = useSharedValue(0);

  useEffect(() => {
    onChange(stack[current]);
  }, [current, onChange, stack]);

  const settle = useCallback((target: number) => {
    setCurrent(target);
    setStack((items) => (items.length > target + 1 ? items : [...items, another(items)]));
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const turnTo = useCallback(
    (target: number) => {
      position.value = withTiming(target, TURN, (finished) => {
        if (!finished) return;
        base.value = target;
        scheduleOnRN(settle, target);
      });
    },
    [base, position, settle],
  );


  // The leaf of today comes back from the left. The stack becomes [today, current] first.
  const shorten = useCallback(() => {
    setStack((items) => [items[0], items[current]]);
    setCurrent(1);
    setReturning(true);
  }, [current]);

  function backToToday() {
    if (stack[0].kind !== 'today') {
      onOpenToday();
      return;
    }
    scheduleOnUI(() => {
      'worklet';
      cancelAnimation(position);
      position.value = 1;
      base.value = 1;
      scheduleOnRN(shorten);
    });
  }

  useImperativeHandle(ref, () => ({ next: () => turnTo(base.value + 1), today: backToToday }));

  useEffect(() => {
    if (!returning) return;
    setReturning(false);
    turnTo(0);
  }, [returning, turnTo]);

  const pan = Gesture.Pan()
    .enabled(frozenTurn === undefined)
    .activeOffsetX([-14, 14])
    .failOffsetY([-18, 18])
    .onStart(() => {
      cancelAnimation(position);
    })
    .onUpdate((event) => {
      const next = base.value - event.translationX / (width * 0.8);
      position.value = Math.min(Math.max(next, Math.max(base.value - 1, 0)), base.value + 1);
    })
    .onEnd((event) => {
      const from = base.value;
      const moved = position.value - from;
      let target = from;
      if (moved > 0 && (moved > 0.3 || event.velocityX < -500)) target = from + 1;
      if (moved < 0 && (moved < -0.3 || event.velocityX > 500)) target = from - 1;
      position.value = withSpring(target, { damping: 26, stiffness: 190, overshootClamping: true }, (finished) => {
        if (!finished) return;
        base.value = target;
        if (target !== from) scheduleOnRN(settle, target);
      });
    });

  const shown = stack[current];
  const name = translation(translationId).name;

  return (
    <GestureDetector gesture={pan}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.desk }]}>
        {stack.map((item, index) =>
          index < current - 1 || index > current + 2 ? null : (
            <Leaf
              key={item.id}
              index={index}
              position={position}
              verse={verseAt(translationId, item.index)}
              label={
                item.kind === 'today' ? formatDay(today) : item.kind === 'daily' ? strings.dailyVerse : strings.anotherVerse
              }
              translationName={name}
              folio={item.index + 1}
              ribbon={item.kind === 'today'}
              intro={index === 0 && current === 0 && frozenTurn === undefined}
              textSize={textSize}
              palette={palette}
              insets={insets}
            />
          ),
        )}

        {shown.kind === 'today' ? null : (
          <Tail length={insets.top + 26} palette={palette} onPress={backToToday} />
        )}
      </View>
    </GestureDetector>
  );
}

type TailProps = {
  length: number;
  palette: Palette;
  onPress: () => void;
};

/** The end of the ribbon. It shows that the leaf of today is under the other leaves. */
function Tail({ length, palette, onPress }: TailProps) {
  const drop = useSharedValue(0);

  useEffect(() => {
    drop.value = withSpring(1, { damping: 9, stiffness: 110, mass: 0.8 });
  }, [drop]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (drop.value - 1) * length }] }));

  return (
    <Animated.View exiting={SlideOutUp.duration(200)} style={[styles.tail, style]}>
      <Tap onPress={onPress} label={strings.backToToday}>
        <Ribbon width={RIBBON_WIDTH} length={length} color={palette.red} shade={palette.redDeep} />
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tail: { position: 'absolute', top: 0, left: RIBBON_LEFT, zIndex: 10 },
});
