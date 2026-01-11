import React, { createContext, useContext, useMemo } from 'react';
import { usePersistedState } from './hooks/usePersistedState';
import { StorageKeys } from './services/StorageKeys';
import { ACCENT_COLORS, AccentColor, Theme, buildTheme } from './theme';

interface ThemeSettings {
  isDark: boolean;
  accent: AccentColor;
}

interface ThemeContextType extends ThemeSettings {
  theme: Theme;
  updateTheme: (patch: Partial<ThemeSettings>) => void;
}

const DEFAULTS: ThemeSettings = { isDark: true, accent: ACCENT_COLORS[0] };

const ThemeContext = createContext<ThemeContextType>(null!);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, updateTheme] = usePersistedState(
    StorageKeys.SETTINGS,
    DEFAULTS,
  );

  const value = useMemo(
    () => ({
      ...settings,
      theme: buildTheme(settings.isDark, settings.accent),
      updateTheme,
    }),
    [settings, updateTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

/** The current theme plus a stylesheet built from it. Pass a module-level function. */
export function useThemedStyles<T>(makeStyles: (theme: Theme) => T) {
  const { theme } = useTheme();
  const styles = useMemo(() => makeStyles(theme), [makeStyles, theme]);
  return { theme, styles };
}
