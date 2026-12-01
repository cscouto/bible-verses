import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { fonts } from '../theme';

type Props = {
  text: string;
  fontSize: number;
  color: string;
  capColor: string;
  /** Lets the words come in one after the other. */
  intro?: boolean;
  introDelay?: number;
};

export const WORD_STAGGER_MS = 26;

const OPENING = /^[“"‘'«¿¡(\[]+/;

/** The verse as words in a row that wraps, with a large first letter. */
export function VerseText({ text, fontSize, color, capColor, intro = false, introDelay = 0 }: Props) {
  const words = useMemo(() => text.split(' '), [text]);
  const lineHeight = Math.round(fontSize * 1.34);
  const space = fontSize * 0.27;
  const word = { fontFamily: fonts.roman, fontSize, lineHeight, color };

  const first = words[0];
  const lead = OPENING.exec(first)?.[0] ?? '';
  const initial = first.charAt(lead.length);
  const rest = first.slice(lead.length + 1);
  const capSize = Math.round(fontSize * 2.05);

  return (
    <View style={styles.row} accessible accessibilityLabel={text}>
      {words.map((item, index) => (
        <Animated.View
          key={index}
          entering={intro ? FadeInDown.delay(introDelay + index * WORD_STAGGER_MS).duration(480) : undefined}
          style={[styles.word, { marginRight: space }]}
        >
          {index === 0 ? (
            <>
              {lead ? <Text style={word}>{lead}</Text> : null}
              <Text
                style={{
                  fontFamily: fonts.roman,
                  fontSize: capSize,
                  lineHeight: Math.round(capSize * 1.04),
                  color: capColor,
                }}
              >
                {initial}
              </Text>
              <Text style={word}>{rest}</Text>
            </>
          ) : (
            <Text style={word}>{item}</Text>
          )}
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  word: { flexDirection: 'row', alignItems: 'baseline' },
});

export function verseFontSize(length: number, textSize: number): number {
  const base = length <= 80 ? 34 : length <= 150 ? 30 : length <= 230 ? 26 : length <= 320 ? 23 : 20;
  return Math.round(base * [0.88, 1, 1.15][textSize]);
}
