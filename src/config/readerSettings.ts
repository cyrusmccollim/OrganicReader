import { Platform } from 'react-native';
import type { Palette } from '../theme';

export type ReaderTheme = 'light' | 'dark' | 'sepia' | 'organic';
export type ReaderFont =
  | 'System'
  | 'Serif'
  | 'Sans'
  | 'Mono'
  | 'Modern'
  | 'Classic';

export interface AppearanceSettings {
  fontSize: number;
  fontStyle: ReaderFont;
  theme: ReaderTheme;
}

export interface AutoSkipSettings {
  headers: boolean;
  footers: boolean;
  citations: boolean;
  parentheses: boolean;
  brackets: boolean;
  braces: boolean;
  urls: boolean;
}

export interface PlayerSettings {
  autoHidePlayer: boolean;
  autoScroll: boolean;
  playbackSpeed: number;
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  fontSize: 17,
  fontStyle: 'System',
  theme: 'organic',
};

export const DEFAULT_AUTO_SKIP: AutoSkipSettings = {
  headers: true,
  footers: true,
  citations: true,
  parentheses: false,
  brackets: false,
  braces: true,
  urls: true,
};

export const DEFAULT_PLAYER: PlayerSettings = {
  autoHidePlayer: false,
  autoScroll: true,
  playbackSpeed: 1.0,
};

export const FONT_SIZE = { min: 12, max: 36, step: 2 };
export const PLAYBACK_SPEED = { min: 0.5, max: 2.0 };

export const FONT_FAMILIES: Record<ReaderFont, string | undefined> =
  Platform.OS === 'ios'
    ? {
        System: undefined,
        Serif: 'Georgia',
        Sans: 'AvenirNext-Regular',
        Mono: 'Menlo',
        Modern: 'Futura-Medium',
        Classic: 'Palatino-Roman',
      }
    : {
        System: undefined,
        Serif: 'serif',
        Sans: 'sans-serif',
        Mono: 'monospace',
        Modern: 'sans-serif-condensed',
        Classic: 'serif-monospace',
      };

interface ReaderPalette {
  label: string;
  isDark: boolean;
  /** The page, and the controls around it. Anything omitted is the app's own colour. */
  colors: Pick<Palette, 'background' | 'textPrimary'> & Partial<Palette>;
  /** Spoken-sentence highlight. Null means a tint of the app's accent colour. */
  highlight: string | null;
}

export const READER_PALETTES: Record<ReaderTheme, ReaderPalette> = {
  light: {
    label: 'Light',
    isDark: false,
    colors: { background: '#ffffff', textPrimary: '#1a1a1a' },
    highlight: null,
  },
  dark: {
    label: 'Dark',
    isDark: true,
    colors: { background: '#121212', textPrimary: '#e0e0e0' },
    highlight: null,
  },
  sepia: {
    label: 'Sepia',
    isDark: false,
    colors: {
      background: '#f4ecd8',
      textPrimary: '#5b4636',
      textSecondary: '#7a644e',
      surface: '#fbf6ea',
      recessed: '#f0e6cf',
      border: '#ddcfb3',
      danger: '#b53434',
    },
    highlight: 'rgba(139, 90, 43, 0.28)',
  },
  organic: {
    label: 'Organic',
    isDark: true,
    colors: {
      background: '#0d1a0e',
      textPrimary: '#c4d8b4',
      textSecondary: '#8fa585',
      surface: '#162617',
      recessed: '#0a150b',
      border: '#294029',
    },
    highlight: 'rgba(100, 200, 100, 0.40)',
  },
};
