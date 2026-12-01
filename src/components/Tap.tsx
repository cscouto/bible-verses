import type { ReactNode } from 'react';
import { Pressable, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

type Props = {
  onPress: () => void;
  label: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** A control that gets a little smaller while the finger is on it. */
export function Tap({ onPress, label, style, children }: Props) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    opacity: 1 - pressed.value * 0.35,
    transform: [{ scale: 1 - pressed.value * 0.06 }],
  }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={10}
      onPress={onPress}
      onPressIn={() => (pressed.value = withSpring(1, { damping: 18, stiffness: 420 }))}
      onPressOut={() => (pressed.value = withSpring(0, { damping: 14, stiffness: 260 }))}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}
