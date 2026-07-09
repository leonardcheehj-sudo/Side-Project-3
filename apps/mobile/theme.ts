/**
 * The design tokens from `@homeos/ui/tokens.css`, transcribed for React Native.
 *
 * React Native has no CSS custom properties, so the values are duplicated here.
 * That duplication is a real risk — the two files can drift. The long-term fix
 * is to generate both from one JSON source (Style Dictionary); until the mobile
 * app has enough surface to justify that build step, this file is the seam and
 * this comment is the warning.
 */
export const palette = {
  ink: '#0b0b0c',
  inkMuted: '#74746f',
  inkSubtle: '#a8a8a4',
  inkInverse: '#ffffff',

  surface: '#ffffff',
  surfaceSunken: '#f2f2f1',
  surfaceInverse: '#1a1a1c',

  border: '#e8e8e6',
  accent: '#3fbe62',
  accentForeground: '#ffffff',
  lilac: '#c6a0d8',
} as const;

export const darkPalette = {
  ...palette,
  ink: '#fafafa',
  inkMuted: '#a8a8a4',
  inkSubtle: '#74746f',
  inkInverse: '#0b0b0c',

  surface: '#0b0b0c',
  surfaceSunken: '#08080a',
  surfaceInverse: '#ffffff',

  border: '#232326',
  accent: '#56cf78',
  accentForeground: '#08080a',
} as const;

/** The 8px rhythm, matching the web app's spacing scale. */
export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  card: 24,
  pill: 999,
} as const;
