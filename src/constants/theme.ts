import { Platform } from 'react-native';
const Poppins = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
  extraBold: 'Poppins_800ExtraBold',
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
    regular: 'system-ui',
    medium: 'system-ui',
    semibold: 'system-ui',
    bold: 'system-ui',
    extraBold: 'system-ui',
  },
  android: {
    sans: Poppins.regular,
    serif: Poppins.regular,
    rounded: Poppins.regular,
    mono: 'monospace',
    ...Poppins,
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
    regular: 'normal',
    medium: 'normal',
    semibold: 'normal',
    bold: 'normal',
    extraBold: 'normal',
  },
  web: {
    sans: Poppins.regular,
    serif: 'var(--font-serif)',
    rounded: Poppins.regular,
    mono: 'var(--font-mono)',
    ...Poppins,
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  seven: 32,
  eight: 48,
} as const;

export const Radii = {
  sm: 14,
  md: 18,
  lg: 22,
  xl: 28,
  pill: 999,
} as const;

export const Metrics = {
  iconButton: 44,

  dockButton: 48,
  control: 48,
  dock: 56,
  rowMinHeight: 56,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 105, web: 105 }) ?? 105;
export const MaxContentWidth = 800;

export const light = {
  dark: false,
  overlay: 'rgba(18,15,42,.3)',
  background: '#F6F6FB',
  surface: '#ffffff',
  soft: '#EBEBF4',
  text: '#151424',
  textSecondary: '#676879',
  border: '#dedee9',
  accent: '#6B3DE8',
  tint: '#EEE8FF',
  danger: '#C52E58',
  pink: '#DA216C',
  good: '#08765B',
  glass: 'rgba(255,255,255,.77)',
  sheet: 'rgba(249,249,253,.965)',
};
export const dark = {
  dark: true,
  overlay: 'rgba(4,6,16,.54)',
  background: '#111421',
  surface: '#1E2334',
  soft: '#2F354B',
  text: '#FAFBFF',
  textSecondary: '#B1B8CA',
  border: '#353A50',
  accent: '#B8A2FF',
  tint: '#382E56',
  danger: '#ff8498',
  pink: '#FF80AF',
  good: '#67E7B8',
  glass: 'rgba(23,28,47,.75)',
  sheet: 'rgba(17,20,33,.97)',
};
