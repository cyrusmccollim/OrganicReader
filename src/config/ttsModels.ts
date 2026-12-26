export interface TTSModelEntry {
  /** ISO 639-1 codes of the languages it speaks, as returned by detectLanguage. */
  langCodes: string[];
  voiceLabel: string; // e.g. 'Pau (ES)'
  /** The model, which its speakers share: its zip in the release, and local directory. */
  voiceDirName: string;
  /** Decides which files the model consists of. See SpeechEngineModule.kt. */
  engine: 'supertonic' | 'piper' | 'melo';
  speakerId: number;
}

/** Unique per voice, and stored as the user's choice. */
export function modelKey(entry: TTSModelEntry): string {
  return entry.speakerId === 0
    ? entry.voiceDirName
    : `${entry.voiceDirName}:${entry.speakerId}`;
}

/** Never replace a published file: put new ones in a new release instead. */
export const VOICE_RELEASE =
  'https://github.com/cyrusmccollim/OrganicReaderAssets/releases/download/voices-v1';

const SUPERTONIC_LANGUAGES = {
  ar: 'Arabic',
  cs: 'Czech',
  nl: 'Dutch',
  en: 'English',
  fi: 'Finnish',
  fr: 'French',
  de: 'German',
  hi: 'Hindi',
  hu: 'Hungarian',
  it: 'Italian',
  pl: 'Polish',
  pt: 'Portuguese',
  ro: 'Romanian',
  ru: 'Russian',
  sk: 'Slovak',
  es: 'Spanish',
  sv: 'Swedish',
  tr: 'Turkish',
  uk: 'Ukrainian',
  vi: 'Vietnamese',
};

/** Every language the app can speak: names by ISO 639-1 code. */
export const LANGUAGES: Record<string, string> = {
  ...SUPERTONIC_LANGUAGES,
  ca: 'Catalan',
  zh: 'Chinese',
  ne: 'Nepali',
  no: 'Norwegian',
};

// In speaker-id order. The first is the default voice.
const SUPERTONIC_VOICES: TTSModelEntry[] = [
  'Sarah',
  'Lily',
  'Jessica',
  'Olivia',
  'Emily',
  'Alex',
  'James',
  'Robert',
  'Sam',
  'Daniel',
].map((voiceLabel, speakerId) => ({
  langCodes: Object.keys(SUPERTONIC_LANGUAGES),
  voiceLabel,
  voiceDirName: 'supertonic-3-int8',
  engine: 'supertonic',
  speakerId,
}));

function piper(
  langCode: string,
  voiceLabel: string,
  name: string,
): TTSModelEntry {
  return {
    langCodes: [langCode],
    voiceLabel,
    voiceDirName: `vits-piper-${name}`,
    engine: 'piper',
    speakerId: 0,
  };
}

/** For the languages that Supertonic lacks. The first of each is its default. */
const OTHER_VOICES: TTSModelEntry[] = [
  piper('ca', 'Pau (ES)', 'ca_ES-upc_pau-x_low'),
  piper('ca', 'Ona (ES)', 'ca_ES-upc_ona-x_low'),
  {
    langCodes: ['zh'],
    voiceLabel: 'Mei Lin',
    voiceDirName: 'vits-melo-tts-zh_en',
    engine: 'melo',
    speakerId: 0,
  },
  piper('ne', 'Sita (NP)', 'ne_NP-google-medium'),
  piper('no', 'Erik (NO)', 'no_NO-talesyntese-medium'),
];

export const ALL_MODELS: TTSModelEntry[] = [
  ...SUPERTONIC_VOICES,
  ...OTHER_VOICES,
];

export function speaks(entry: TTSModelEntry, langCode: string): boolean {
  return entry.langCodes.includes(langCode);
}

/** Default voice for a language, falling back to an English one. */
export function findModel(langCode: string): TTSModelEntry {
  return ALL_MODELS.find(entry => speaks(entry, langCode)) ?? ALL_MODELS[0];
}
