import { useColorScheme } from 'react-native';

export const fonts = {
  roman: 'IMFellDWPica_400Regular',
  italic: 'IMFellDWPica_400Regular_Italic',
  smallCaps: 'IMFellDWPicaSC_400Regular',
};

const light = {
  dark: false,
  paper: '#F3ECDD',
  paperEdge: '#E4DAC4',
  desk: '#1B1815',
  ink: '#1D1A16',
  inkSoft: '#6E6557',
  rule: '#1D1A16',
  red: '#B2261C',
  redDeep: '#8A1B14',
  gilt: '#B8923A',
  onRed: '#FBF4E6',
};

export type Palette = typeof light;

const dark: Palette = {
  dark: true,
  paper: '#171411',
  paperEdge: '#221E19',
  desk: '#0B0A08',
  ink: '#EBE3D2',
  inkSoft: '#9A9080',
  rule: '#EBE3D2',
  red: '#E0594C',
  redDeep: '#B2382D',
  gilt: '#C9A552',
  onRed: '#171411',
};

export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

export const palettes = { light, dark };
