import React, { createContext, useContext, useMemo } from 'react';
import {
  AppearanceSettings,
  AutoSkipSettings,
  DEFAULT_APPEARANCE,
  DEFAULT_AUTO_SKIP,
  DEFAULT_PLAYER,
  PlayerSettings,
} from '../config/readerSettings';
import { usePersistedState } from '../hooks/usePersistedState';
import { StorageKeys } from '../services/StorageKeys';

interface ReaderSettingsContextType {
  appearance: AppearanceSettings;
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  autoSkip: AutoSkipSettings;
  updateAutoSkip: (patch: Partial<AutoSkipSettings>) => void;
  player: PlayerSettings;
  updatePlayer: (patch: Partial<PlayerSettings>) => void;
}

const ReaderSettingsContext = createContext<ReaderSettingsContextType>(null!);

export function ReaderSettingsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [appearance, updateAppearance] = usePersistedState(
    StorageKeys.APPEARANCE,
    DEFAULT_APPEARANCE,
  );
  const [autoSkip, updateAutoSkip] = usePersistedState(
    StorageKeys.AUTO_SKIP,
    DEFAULT_AUTO_SKIP,
  );
  const [player, updatePlayer] = usePersistedState(
    StorageKeys.PLAYER,
    DEFAULT_PLAYER,
  );

  const value = useMemo(
    () => ({
      appearance,
      updateAppearance,
      autoSkip,
      updateAutoSkip,
      player,
      updatePlayer,
    }),
    [
      appearance,
      updateAppearance,
      autoSkip,
      updateAutoSkip,
      player,
      updatePlayer,
    ],
  );

  return (
    <ReaderSettingsContext.Provider value={value}>
      {children}
    </ReaderSettingsContext.Provider>
  );
}

export function useReaderSettings() {
  return useContext(ReaderSettingsContext);
}
