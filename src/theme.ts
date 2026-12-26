/** `value` is for dark surfaces; `onLight` is a shade readable as text on light ones. */
export const ACCENT_COLORS = [
  { id: 'forest', name: 'Forest', value: '#6bb584', onLight: '#3a734d' },
  { id: 'ocean', name: 'Ocean', value: '#5599bb', onLight: '#376e8a' },
  { id: 'dusk', name: 'Dusk', value: '#c4845a', onLight: '#955b35' },
  { id: 'lavender', name: 'Lavender', value: '#9185cc', onLight: '#6b5ab9' },
  { id: 'rose', name: 'Rose', value: '#c87e8a', onLight: '#ab4959' },
  { id: 'amber', name: 'Amber', value: '#c4a052', onLight: '#7f652b' },
] as const;

export type AccentColor = (typeof ACCENT_COLORS)[number];

const DARK = {
  background: '#0d0d0d',
  /** Wells inside a surface: inputs, tracks. */
  recessed: '#131313',
  surface: '#1c1c1c',
  textPrimary: '#f0f0f0',
  textSecondary: '#969696',
  border: '#383838',
  danger: '#e86a6a',
  onPrimary: '#0d0d0d',
};

export type Palette = typeof DARK;

const LIGHT: Palette = {
  background: '#f5f5f5',
  recessed: '#f5f5f5',
  surface: '#ffffff',
  textPrimary: '#1a1a1a',
  textSecondary: '#606060',
  border: '#d4d4d4',
  danger: '#b53434',
  onPrimary: '#ffffff',
};

export function accentShade(accent: AccentColor, isDark: boolean): string {
  return isDark ? accent.value : accent.onLight;
}

/** The colour of growing things, whatever the accent. */
export const leafGreen = (isDark: boolean) =>
  accentShade(ACCENT_COLORS[0], isDark);

/** The accent marks what can be pressed or is selected. Titles and text stay neutral. */
export function buildTheme(
  isDark: boolean,
  accent: AccentColor,
  overrides?: Partial<Palette>,
) {
  return {
    colors: {
      ...(isDark ? DARK : LIGHT),
      ...overrides,
      primary: accentShade(accent, isDark),
    },
    isDark,
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 },
    borderRadius: { sm: 8, md: 12, lg: 16 },
  };
}

export type Theme = ReturnType<typeof buildTheme>;
