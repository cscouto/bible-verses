import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { fonts, type Palette } from '../theme';
import { reference, type Verse } from '../verses';
import { Ribbon } from './Ribbon';
import { VerseText, verseFontSize } from './VerseText';

export const RIBBON_WIDTH = 26;
export const RIBBON_LEFT = 16;
const RIBBON_BELOW_INSET = 74;

type Props = {
  /** The place of this leaf in the stack. Leaf 0 is on top. */
  index: number;
  /** The place of the reader in the stack. The leaf turns while it goes from `index` to `index + 1`. */
  position: SharedValue<number>;
  verse: Verse;
  label: string;
  translationName: string;
  folio: number;
  ribbon: boolean;
  intro: boolean;
  textSize: number;
  palette: Palette;
  insets: EdgeInsets;
};

export function Leaf(props: Props) {
  const { index, position, verse, label, translationName, folio, ribbon, intro, textSize, palette, insets } = props;
  const appear = useSharedValue(intro ? 0 : 1);
  const drop = useSharedValue(intro ? 0 : 1);
  const ribbonLength = insets.top + RIBBON_BELOW_INSET;

  useEffect(() => {
    if (!intro) return;
    appear.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    drop.value = withDelay(350, withSpring(1, { damping: 9, stiffness: 90, mass: 0.9 }));
  }, [appear, drop, intro]);

  const leafStyle = useAnimatedStyle(() => {
    const turn = Math.min(Math.max(position.value - index, 0), 1);
    return {
      opacity: turn >= 1 ? 0 : 1,
      transform: [{ perspective: 1600 }, { rotateY: `${-turn * 90}deg` }],
    };
  });

  const shadeStyle = useAnimatedStyle(() => {
    const turn = Math.min(Math.max(position.value - index, 0), 1);
    const above = Math.min(Math.max(position.value - index + 1, 0), 1);
    return { opacity: 0.4 * (1 - above) * (1 - above) + 0.08 * turn };
  });

  const ruleStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: appear.value }] }));
  const fadeStyle = useAnimatedStyle(() => ({ opacity: appear.value }));
  const ribbonStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (drop.value - 1) * ribbonLength }],
  }));

  const fontSize = verseFontSize(verse.text.length, textSize);

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: -index }]} pointerEvents="box-none">
      {/* A flat parent. Without it, iOS sorts the leaves by their depth during a turn. */}
      <Animated.View style={[styles.leaf, { backgroundColor: palette.paper }, leafStyle]} pointerEvents="box-none">
        <Svg style={styles.gutter} width={16} height="100%">
          <Defs>
            <LinearGradient id="gutter" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#000" stopOpacity={palette.dark ? 0.45 : 0.1} />
              <Stop offset="1" stopColor="#000" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#gutter)" />
        </Svg>
        <View style={[styles.gilt, { backgroundColor: palette.gilt }]} />

        <View style={[styles.content, { paddingTop: insets.top + RIBBON_BELOW_INSET + 18 }]}>
          <Animated.Text style={[styles.label, { color: palette.red }, fadeStyle]} numberOfLines={1}>
            {label}
          </Animated.Text>
          <Animated.View style={[styles.rules, ruleStyle]}>
            <View style={[styles.ruleThick, { backgroundColor: palette.rule }]} />
            <View style={[styles.ruleThin, { backgroundColor: palette.rule }]} />
          </Animated.View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            alwaysBounceVertical={false}
          >
            <VerseText
              text={verse.text}
              fontSize={fontSize}
              color={palette.ink}
              capColor={palette.red}
              intro={intro}
              introDelay={500}
            />
            <Animated.View style={[styles.source, fadeStyle]}>
              <Text style={[styles.reference, { color: palette.ink }]}>{reference(verse)}</Text>
              <Text style={[styles.translation, { color: palette.inkSoft }]}>{translationName}</Text>
            </Animated.View>
          </ScrollView>

          <Animated.Text style={[styles.folio, { color: palette.inkSoft }, fadeStyle]}>{folio}</Animated.Text>
        </View>

        {ribbon ? (
          <Animated.View style={[styles.ribbon, ribbonStyle]}>
            <Ribbon width={RIBBON_WIDTH} length={ribbonLength} color={palette.red} shade={palette.redDeep} />
          </Animated.View>
        ) : null}

        <Animated.View style={[styles.shade, shadeStyle]} pointerEvents="none" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  leaf: {
    ...StyleSheet.absoluteFill,
    transformOrigin: 'left center',
    overflow: 'hidden',
  },
  gutter: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  gilt: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 2 },
  content: { flex: 1, paddingHorizontal: 30 },
  label: { fontFamily: fonts.smallCaps, fontSize: 16, letterSpacing: 1.6 },
  rules: { marginTop: 10, transformOrigin: 'left center' },
  ruleThick: { height: 2 },
  ruleThin: { height: StyleSheet.hairlineWidth, marginTop: 3 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingVertical: 24 },
  source: { marginTop: 26, alignItems: 'flex-end' },
  reference: { fontFamily: fonts.italic, fontSize: 21 },
  translation: { fontFamily: fonts.smallCaps, fontSize: 13, letterSpacing: 1.2, marginTop: 4 },
  folio: { fontFamily: fonts.roman, fontSize: 14, textAlign: 'center', paddingBottom: 10 },
  ribbon: { position: 'absolute', top: 0, left: RIBBON_LEFT },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: '#000' },
});
