import { TextStyle } from 'react-native';

/**
 * Fikar Not — Warm Family Care Design System
 * Light-mode-only design tokens matching DESIGN.md & tailwind.config.js.
 */

export const Palette = {
  primary: '#1F6F6B',
  onPrimary: '#FFFFFF',
  primaryContainer: '#E2F1EF',
  onPrimaryContainer: '#003735',

  sage: '#7FB89A',
  onSage: '#103826',
  sageContainer: '#E5F3EB',
  onSageContainer: '#165039',

  amber: '#F2B04A',
  onAmber: '#291800',
  amberContainer: '#FFF0D6',
  onAmberContainer: '#452B00',

  coral: '#E5484D',
  onCoral: '#2B0608',
  coralDeep: '#C62E34',
  onCoralDeep: '#FFFFFF',
  coralContainer: '#FFECEC',
  onCoralContainer: '#690005',

  surface: '#FFF8F0',
  onSurface: '#2B2B2B',
  onSurfaceVariant: '#5E5A54',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FDF3E7',
  surfaceContainer: '#F7ECE0',
  surfaceContainerHigh: '#EFE3D5',

  outline: '#CFC6BC',
  outlineVariant: '#E6DDD3',
  androidScrim: '#1E1B17',
} as const;

export const Space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const FontFamilies = {
  regular: 'Nunito_500Medium',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;

export const Typography: Record<
  | 'displayLg'
  | 'displayLgMobile'
  | 'headlineLg'
  | 'headlineMd'
  | 'titleLg'
  | 'titleMd'
  | 'bodyLg'
  | 'bodyMd'
  | 'labelLg'
  | 'labelMd',
  TextStyle
> = {
  displayLg: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: 1.6,
  },
  displayLgMobile: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: 0.64,
  },
  headlineLg: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.28,
  },
  headlineMd: {
    fontFamily: FontFamilies.bold,
    fontSize: 24,
    lineHeight: 32,
  },
  titleLg: {
    fontFamily: FontFamilies.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  titleMd: {
    fontFamily: FontFamilies.bold,
    fontSize: 18,
    lineHeight: 26,
  },
  bodyLg: {
    fontFamily: FontFamilies.semibold,
    fontSize: 18,
    lineHeight: 28,
  },
  bodyMd: {
    fontFamily: FontFamilies.semibold,
    fontSize: 16,
    lineHeight: 24,
  },
  labelLg: {
    fontFamily: FontFamilies.bold,
    fontSize: 16,
    lineHeight: 22,
  },
  labelMd: {
    fontFamily: FontFamilies.bold,
    fontSize: 14,
    lineHeight: 20,
  },
};

export const Motion = {
  stateChangeDurationMs: 150,
  surfaceEnterDurationMs: 280,
} as const;
