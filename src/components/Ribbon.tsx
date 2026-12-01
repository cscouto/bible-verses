import Svg, { Path } from 'react-native-svg';

type Props = {
  width: number;
  length: number;
  color: string;
  shade: string;
};

/** The ribbon marker of the book. It hangs from the top and ends in a notch. */
export function Ribbon({ width, length, color, shade }: Props) {
  const notch = width * 0.5;
  const fold = width * 0.72;
  return (
    <Svg width={width} height={length}>
      <Path d={`M0 0H${width}V${length}L${width / 2} ${length - notch}L0 ${length}Z`} fill={color} />
      <Path d={`M${fold} 0H${width}V${length}L${fold} ${length - notch * 0.56}Z`} fill={shade} />
    </Svg>
  );
}
