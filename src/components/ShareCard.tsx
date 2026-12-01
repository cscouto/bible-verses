import type { ComponentRef, Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, palettes } from '../theme';
import { reference, type Verse } from '../verses';
import { Ribbon } from './Ribbon';
import { VerseText } from './VerseText';

export const SHARE_CARD_WIDTH = 360;
export const SHARE_CARD_HEIGHT = 450;

type Props = {
  ref: Ref<ComponentRef<typeof View>>;
  verse: Verse;
  translationName: string;
};

/** The picture that the reader shares. It is always on light paper. */
export function ShareCard({ ref, verse, translationName }: Props) {
  const palette = palettes.light;
  const length = verse.text.length;
  const fontSize = length <= 80 ? 30 : length <= 150 ? 25 : length <= 230 ? 21 : length <= 320 ? 18 : 16;
  return (
    <View ref={ref} collapsable={false} style={[styles.card, { backgroundColor: palette.paper }]}>
      <View style={styles.ribbon}>
        <Ribbon width={22} length={70} color={palette.red} shade={palette.redDeep} />
      </View>
      <View style={styles.body}>
        <VerseText text={verse.text} fontSize={fontSize} color={palette.ink} capColor={palette.red} />
        <Text style={[styles.reference, { color: palette.ink }]}>{reference(verse)}</Text>
        <Text style={[styles.translation, { color: palette.inkSoft }]}>{translationName}</Text>
      </View>
      <View style={[styles.ruleThick, { backgroundColor: palette.rule }]} />
      <View style={[styles.ruleThin, { backgroundColor: palette.rule }]} />
      <Text style={[styles.name, { color: palette.red }]}>My Bible Verses</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT, paddingHorizontal: 30, paddingBottom: 22 },
  ribbon: { position: 'absolute', top: 0, left: 30 },
  body: { flex: 1, justifyContent: 'center', paddingTop: 60 },
  reference: { fontFamily: fonts.italic, fontSize: 18, textAlign: 'right', marginTop: 18 },
  translation: { fontFamily: fonts.smallCaps, fontSize: 11, letterSpacing: 1.1, textAlign: 'right', marginTop: 3 },
  ruleThick: { height: 2 },
  ruleThin: { height: StyleSheet.hairlineWidth, marginTop: 3 },
  name: { fontFamily: fonts.smallCaps, fontSize: 14, letterSpacing: 2, marginTop: 10 },
});
