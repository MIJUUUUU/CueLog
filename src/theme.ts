import { Platform } from 'react-native';

/**
 * Colors for light and dark mode.
 * Web: every color is a CSS variable (`var(--c-text)`), so switching the theme only changes the variables and no
 * component re-renders. Native: light colors for now.
 */
export const palettes = {
  light: {
    colors: {
      primary: '#2563EB',
      primaryHover: '#1D4ED8',
      primaryPressed: '#1E40AF',
      soft: '#EFF6FF',
      softBorder: '#BFD3F6',
      bg: '#F7F8FA',
      surface: '#FFFFFF',
      subtle: '#F6F8FB',
      secondary: '#F2F4F6',
      text: '#191F28',
      muted: '#596579',
      placeholder: '#7B8799',
      border: '#E5E8EB',
      inputBorder: '#8491A3',
      onPrimary: '#FFFFFF',
      success: '#15803D',
      warning: '#92400E',
      danger: '#B91C1C',
      notice: '#FFF4E5',
      toast: '#1C2430',
      toastText: '#F5F7FA',
      note: '#FFF3B8',
      noteText: '#5C4A00',
    },
    glass: {
      scrim: 'rgba(30, 42, 62, 0.42)',
      panel: 'rgba(245, 249, 255, 0.76)',
      rim: 'rgba(255, 255, 255, 0.88)',
      primary: 'rgba(55, 76, 105, 0.90)',
      primaryText: '#FFFFFF',
      primaryHover: 'rgba(47, 68, 98, 0.93)',
      primaryPressed: 'rgba(43, 61, 87, 0.95)',
      secondary: 'rgba(234, 241, 250, 0.70)',
      secondaryHover: 'rgba(231, 239, 250, 0.83)',
      secondaryPressed: 'rgba(219, 230, 244, 0.86)',
      ghost: 'rgba(248, 250, 255, 0.48)',
      danger: 'rgba(255, 239, 239, 0.65)',
      dangerPressed: 'rgba(253, 226, 226, 0.86)',
      line: 'rgba(115, 136, 163, 0.32)',
      inputLine: 'rgba(115, 136, 163, 0.46)',
      input: 'rgba(255, 255, 255, 0.67)',
      hover: 'rgba(230, 238, 248, 0.58)',
      drawer: 'rgba(255, 255, 255, 0.75)',
      dialog: 'linear-gradient(140deg, rgba(255,255,255,.78), rgba(226,237,255,.67) 65%, rgba(241,229,250,.64))',
    },
    marks: { yellow: '#FFF0A6', blue: '#D8E9FF', pink: '#FCE0ED' },
    ink: { red: '#E5484D', blue: '#2563EB', green: '#16A34A' },
  },
  dark: {
    colors: {
      primary: '#7AA7FF',
      primaryHover: '#94B8FF',
      primaryPressed: '#A9C6FF',
      soft: '#1B2B47',
      softBorder: '#30507F',
      bg: '#0E1116',
      surface: '#161A21',
      subtle: '#1B2029',
      secondary: '#232A35',
      text: '#E9EDF3',
      muted: '#9AA4B4',
      placeholder: '#6E7888',
      border: '#2A313D',
      inputBorder: '#4A5466',
      onPrimary: '#FFFFFF',
      success: '#4ADE80',
      warning: '#FBBF24',
      danger: '#F87171',
      notice: '#3A2B14',
      toast: '#EEF2F7',
      toastText: '#131820',
      note: 'rgba(250, 204, 21, 0.2)',
      noteText: '#F7D774',
    },
    glass: {
      scrim: 'rgba(0, 0, 0, 0.55)',
      panel: 'rgba(30, 36, 46, 0.80)',
      rim: 'rgba(255, 255, 255, 0.08)',
      primary: 'rgba(84, 116, 168, 0.92)',
      primaryText: '#FFFFFF',
      primaryHover: 'rgba(98, 131, 186, 0.95)',
      primaryPressed: 'rgba(74, 104, 152, 0.95)',
      secondary: 'rgba(255, 255, 255, 0.06)',
      secondaryHover: 'rgba(255, 255, 255, 0.10)',
      secondaryPressed: 'rgba(255, 255, 255, 0.14)',
      ghost: 'rgba(255, 255, 255, 0.03)',
      danger: 'rgba(248, 113, 113, 0.12)',
      dangerPressed: 'rgba(248, 113, 113, 0.2)',
      line: 'rgba(255, 255, 255, 0.12)',
      inputLine: 'rgba(255, 255, 255, 0.18)',
      input: 'rgba(255, 255, 255, 0.04)',
      hover: 'rgba(255, 255, 255, 0.08)',
      drawer: 'rgba(22, 26, 33, 0.82)',
      dialog: 'linear-gradient(140deg, rgba(36,42,54,.86), rgba(28,36,52,.82) 65%, rgba(38,32,52,.8))',
    },
    marks: { yellow: 'rgba(250, 204, 21, 0.34)', blue: 'rgba(96, 165, 250, 0.34)', pink: 'rgba(244, 114, 182, 0.32)' },
    ink: { red: '#FF7A7D', blue: '#7AA7FF', green: '#4ADE80' },
  },
};

type Palette = typeof palettes.light;

/** Black-and-white theme: plain surfaces, black lines and text, outlined buttons. */
const monoLight: Palette = {
  colors: {
    primary: '#000000',
    primaryHover: '#222222',
    primaryPressed: '#333333',
    soft: '#F0F0F0',
    softBorder: '#000000',
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    subtle: '#FFFFFF',
    secondary: '#F0F0F0',
    text: '#000000',
    muted: '#1F1F1F',
    placeholder: '#8C8C8C',
    border: '#000000',
    inputBorder: '#000000',
    onPrimary: '#FFFFFF',
    success: '#000000',
    warning: '#000000',
    danger: '#C00000',
    notice: '#F0F0F0',
    toast: '#000000',
    toastText: '#FFFFFF',
    note: '#FFF3B8',
    noteText: '#000000',
  },
  glass: {
    scrim: 'rgba(0, 0, 0, 0.35)',
    panel: '#FFFFFF',
    rim: '#000000',
    primary: '#FFFFFF',
    primaryText: '#000000',
    primaryHover: '#F0F0F0',
    primaryPressed: '#E0E0E0',
    secondary: '#FFFFFF',
    secondaryHover: '#F0F0F0',
    secondaryPressed: '#E0E0E0',
    ghost: '#FFFFFF',
    danger: '#FFFFFF',
    dangerPressed: '#F5E0E0',
    line: '#000000',
    inputLine: '#000000',
    input: '#FFFFFF',
    hover: '#F0F0F0',
    drawer: 'rgba(255, 255, 255, 0.94)',
    dialog: 'linear-gradient(#FFFFFF, #FFFFFF)',
  },
  marks: palettes.light.marks,
  ink: palettes.light.ink,
};
const monoDark: Palette = {
  colors: {
    ...monoLight.colors,
    primary: '#FFFFFF',
    primaryHover: '#E0E0E0',
    primaryPressed: '#CCCCCC',
    soft: '#1A1A1A',
    softBorder: '#FFFFFF',
    bg: '#000000',
    surface: '#000000',
    subtle: '#000000',
    secondary: '#1A1A1A',
    text: '#FFFFFF',
    muted: '#E6E6E6',
    placeholder: '#808080',
    border: '#FFFFFF',
    inputBorder: '#FFFFFF',
    onPrimary: '#000000',
    success: '#FFFFFF',
    warning: '#FFFFFF',
    danger: '#FF6B6B',
    notice: '#1A1A1A',
    toast: '#FFFFFF',
    toastText: '#000000',
    note: 'rgba(250, 204, 21, 0.24)',
    noteText: '#FFFFFF',
  },
  glass: {
    ...monoLight.glass,
    scrim: 'rgba(0, 0, 0, 0.6)',
    panel: '#000000',
    rim: '#FFFFFF',
    primary: '#000000',
    primaryText: '#FFFFFF',
    primaryHover: '#1A1A1A',
    primaryPressed: '#262626',
    secondary: '#000000',
    secondaryHover: '#1A1A1A',
    secondaryPressed: '#262626',
    ghost: '#000000',
    danger: '#000000',
    dangerPressed: '#2A1010',
    line: '#FFFFFF',
    inputLine: '#FFFFFF',
    input: '#000000',
    hover: '#1A1A1A',
    drawer: 'rgba(0, 0, 0, 0.94)',
    dialog: 'linear-gradient(#000000, #000000)',
  },
  marks: palettes.dark.marks,
  ink: palettes.dark.ink,
};
/** Theme families. Each has a light and a dark version. */
export const families = {
  default: { light: palettes.light, dark: palettes.dark },
  mono: { light: monoLight, dark: monoDark },
};
export type ThemeFamily = keyof typeof families;
type Group = 'colors' | 'glass' | 'marks' | 'ink';
const groups: Group[] = ['colors', 'glass', 'marks', 'ink'];
const prefix: Record<Group, string> = { colors: 'c', glass: 'g', marks: 'm', ink: 'i' };

/** `--c-text: #191F28; …` for one palette. */
export function cssVariables(p: Palette) {
  return groups.flatMap((g) => Object.entries(p[g]).map(([k, v]) => `--${prefix[g]}-${k}:${v};`)).join('');
}
function asVariables<T extends Record<string, string>>(group: Group, values: T): { [K in keyof T]: string } {
  return Object.fromEntries(Object.keys(values).map((k) => [k, `var(--${prefix[group]}-${k})`])) as any;
}
const web = Platform.OS === 'web';
const pick = <G extends Group>(g: G) => (web ? asVariables(g, palettes.light[g]) : palettes.light[g]) as Palette[G];

export const theme = {
  colors: pick('colors'),
  glass: pick('glass'),
  /** Highlighter backgrounds. */
  marks: pick('marks'),
  /** Text colors for marked words. */
  ink: pick('ink'),
  buttonHeight: 44,
  radius: 12,
  cardRadius: 20,
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 },
};

/** Highlighter background: named colors follow the theme; custom colors are softened so text stays readable. */
export function markBackground(color: string) {
  const named = (theme.marks as Record<string, string>)[color];
  if (named) return named;
  return web ? `color-mix(in srgb, ${color} 85%, transparent)` : color;
}
/** Text color for marked words: named colors follow the theme; custom colors are used as they are. */
export function inkColor(color: string) {
  return (theme.ink as Record<string, string>)[color] ?? color;
}
