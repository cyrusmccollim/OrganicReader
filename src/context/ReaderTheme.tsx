import React, { useMemo } from 'react';
import { READER_PALETTES } from '../config/readerSettings';
import { ThemeContext, useTheme } from '../ThemeContext';
import { buildTheme } from '../theme';
import { useReaderSettings } from './ReaderSettingsContext';

/** While active, everything inside takes on the colours of the reader's page. */
export function ReaderTheme({
  active,
  children,
}: {
  active: boolean;
  children: React.ReactNode;
}) {
  const app = useTheme();
  const { appearance } = useReaderSettings();
  const reader = useMemo(() => {
    const { isDark, colors } = READER_PALETTES[appearance.theme];
    return { ...app, theme: buildTheme(isDark, app.accent, colors) };
  }, [app, appearance.theme]);

  return (
    <ThemeContext.Provider value={active ? reader : app}>
      {children}
    </ThemeContext.Provider>
  );
}
