import Svg, { Circle, Path } from 'react-native-svg';

type IconProps = { color: string; size?: number };

const stroke = { strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

export function MarkIcon({ color, size = 24, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M7 3.5h10v17l-5-4.2-5 4.2z" stroke={color} {...stroke} fill={filled ? color : 'none'} />
    </Svg>
  );
}

export function ShareIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3.5v11M8 7l4-3.8L16 7M6.5 11.5v8h11v-8" stroke={color} {...stroke} />
    </Svg>
  );
}

export function ContentsIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11" stroke={color} {...stroke} />
      <Circle cx="4.6" cy="6.5" r="1.1" fill={color} />
      <Circle cx="4.6" cy="12" r="1.1" fill={color} />
      <Circle cx="4.6" cy="17.5" r="1.1" fill={color} />
    </Svg>
  );
}

export function ArrowIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.5 12h17M14.5 6l6 6-6 6" stroke={color} {...stroke} />
    </Svg>
  );
}

export function BackIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M20.5 12h-17M9.5 6l-6 6 6 6" stroke={color} {...stroke} />
    </Svg>
  );
}

export function CloseIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M6 6l12 12M18 6L6 18" stroke={color} {...stroke} />
    </Svg>
  );
}

export function CheckIcon({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4.5 12.5l5 5 10-11" stroke={color} {...stroke} />
    </Svg>
  );
}
