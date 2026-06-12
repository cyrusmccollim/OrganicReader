/**
 * Central registry of AsyncStorage keys.
 * Keys are versioned (v1, v2…) so schema migrations can be introduced without
 * corrupting data from previous app versions.
 */
export const StorageKeys = {
  LIBRARY: '@organicreader/library/v1',
  DELETED_LIBRARY: '@organicreader/deleted/v1',
  READING_DAYS: '@organicreader/reading-days/v1',
  SETTINGS: '@organicreader/settings/v1',
  APPEARANCE: '@organicreader/playback/appearance/v2',
  AUTO_SKIP: '@organicreader/playback/autoskip/v1',
  PLAYER: '@organicreader/playback/player/v3',
  LAST_VOICE: 'tts_last_voice',
} as const;

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys];
