export interface TTSModelEntry {
  langCode: string; // ISO 639-1, as returned by detectLanguage
  language: string; // e.g. 'English'
  voiceLabel: string; // e.g. 'Ryan (US)'
  voiceDirName: string; // local directory and Hugging Face repo name
  modelOnnxName: string;
  engine: 'piper' | 'melo';
  speakerId: number;
  lexiconName?: string;
  dictDirName?: string;
  extraFiles?: string[]; // text-normalization FSTs
}

/** Unique per voice. Melo accents share one voiceDirName and differ by speaker. */
export function modelKey(entry: TTSModelEntry): string {
  return entry.speakerId === 0
    ? entry.voiceDirName
    : `${entry.voiceDirName}:${entry.speakerId}`;
}

const HUGGING_FACE = 'https://huggingface.co/csukuangfj';
const ASSETS = 'https://cyrusmccollim.github.io/OrganicReaderAssets';

export function modelFileUrl(entry: TTSModelEntry, file: string): string {
  return `${HUGGING_FACE}/${entry.voiceDirName}/resolve/main/${file}`;
}

/** Directory trees can't be fetched from Hugging Face, so they are hosted as zips. */
export function dictZipUrl(entry: TTSModelEntry): string {
  return `${ASSETS}/${entry.voiceDirName}-dict.zip`;
}

/** Shared by all Piper voices. */
export const ESPEAK_ZIP_URL = `${ASSETS}/espeak-ng-data.zip`;

/** `voices` maps each display label to its Piper model name. */
function piper(
  langCode: string,
  language: string,
  voices: Record<string, string>,
): TTSModelEntry[] {
  return Object.entries(voices).map(([voiceLabel, name]) => ({
    langCode,
    language,
    voiceLabel,
    voiceDirName: `vits-piper-${name}`,
    modelOnnxName: `${name}.onnx`,
    engine: 'piper',
    speakerId: 0,
  }));
}

/** `voiceLabels` are the model's speakers, in speaker-id order. */
function melo(
  langCode: string,
  language: string,
  repo: string,
  voiceLabels: string[],
  extras?: Pick<TTSModelEntry, 'dictDirName' | 'extraFiles'>,
): TTSModelEntry[] {
  return voiceLabels.map((voiceLabel, speakerId) => ({
    langCode,
    language,
    voiceLabel,
    voiceDirName: `vits-melo-tts-${repo}`,
    modelOnnxName: 'model.onnx',
    engine: 'melo',
    speakerId,
    lexiconName: 'lexicon.txt',
    ...extras,
  }));
}

const MELO_MODELS: TTSModelEntry[] = [
  ...melo('en', 'English', 'en', [
    'Amanda (US)',
    'Elise (UK)',
    'Priya (IN)',
    'Olivia (AU)',
    'Luna',
  ]),
  ...melo('zh', 'Chinese', 'zh_en', ['Mei Lin'], {
    dictDirName: 'dict',
    extraFiles: ['date.fst', 'number.fst', 'phone.fst', 'new_heteronym.fst'],
  }),
];

// The first voice of each language is its default.
const PIPER_MODELS: TTSModelEntry[] = [
  ...piper('en', 'English', {
    'Ryan (US)': 'en_US-ryan-medium',
    'Lessac (US)': 'en_US-lessac-medium',
    'Joe (US)': 'en_US-joe-medium',
    'Clara (US)': 'en_US-hfc_female-medium',
    'James (US)': 'en_US-arctic-medium',
    'Alan (UK)': 'en_GB-alan-medium',
    'Alba (UK)': 'en_GB-alba-medium',
    'Jenny Dioco (UK)': 'en_GB-jenny_dioco-medium',
    'Owen (UK)': 'en_GB-northern_english_male-medium',
    'Cori (UK)': 'en_GB-cori-medium',
  }),
  ...piper('fr', 'French', {
    Sophie: 'fr_FR-siwis-medium',
    Laurent: 'fr_FR-upmc-medium',
    Tom: 'fr_FR-tom-medium',
    Miro: 'fr_FR-miro-high',
    'Gilles (FR)': 'fr_FR-gilles-low',
  }),
  ...piper('de', 'German', {
    Thorsten: 'de_DE-thorsten-medium',
    Miro: 'de_DE-miro-high',
    'Eva (DE)': 'de_DE-eva_k-x_low',
    'Karlsson (DE)': 'de_DE-karlsson-low',
    'Kerstin (DE)': 'de_DE-kerstin-low',
  }),
  ...piper('es', 'Spanish', {
    'Dave (ES)': 'es_ES-davefx-medium',
    'Sharvard (ES)': 'es_ES-sharvard-medium',
    'Alejandro (MX)': 'es_MX-ald-medium',
    'Carlos (ES)': 'es_ES-carlfm-x_low',
  }),
  ...piper('it', 'Italian', {
    Paola: 'it_IT-paola-medium',
    Miro: 'it_IT-miro-high',
    'Riccardo (IT)': 'it_IT-riccardo-x_low',
  }),
  ...piper('pt', 'Portuguese', {
    'Faber (BR)': 'pt_BR-faber-medium',
    'Cadu (BR)': 'pt_BR-cadu-medium',
    'Tugao (PT)': 'pt_PT-tugao-medium',
    'Edresson (BR)': 'pt_BR-edresson-low',
  }),
  ...piper('ru', 'Russian', {
    Irina: 'ru_RU-irina-medium',
    Denis: 'ru_RU-denis-medium',
    Dmitri: 'ru_RU-dmitri-medium',
  }),
  ...piper('zh', 'Chinese', {
    Huayan: 'zh_CN-huayan-medium',
  }),
  ...piper('ar', 'Arabic', {
    Kareem: 'ar_JO-kareem-medium',
  }),
  ...piper('hi', 'Hindi', {
    Pratham: 'hi_IN-pratham-medium',
    Rohan: 'hi_IN-rohan-medium',
  }),
  ...piper('nl', 'Dutch', {
    'Femke (NL)': 'nl_NL-mls-medium',
    'Lotte (BE)': 'nl_BE-rdh-medium',
  }),
  ...piper('pl', 'Polish', {
    'Marek (PL)': 'pl_PL-darkman-medium',
    'Gosia (PL)': 'pl_PL-gosia-medium',
  }),
  ...piper('uk', 'Ukrainian', {
    'Lada (UA)': 'uk_UA-lada-x_low',
    'Olena (UA)': 'uk_UA-ukrainian_tts-medium',
  }),
  ...piper('cs', 'Czech', {
    'Jirka (CZ)': 'cs_CZ-jirka-medium',
    'Mirka (CZ)': 'cs_CZ-mirka-low',
  }),
  ...piper('sk', 'Slovak', {
    'Lili (SK)': 'sk_SK-lili-medium',
  }),
  ...piper('ro', 'Romanian', {
    'Mihai (RO)': 'ro_RO-mihai-medium',
  }),
  ...piper('hu', 'Hungarian', {
    'Anna (HU)': 'hu_HU-anna-medium',
    'Berta (HU)': 'hu_HU-berta-medium',
  }),
  ...piper('fi', 'Finnish', {
    'Harri (FI)': 'fi_FI-harri-medium',
  }),
  ...piper('sv', 'Swedish', {
    'Lars (SE)': 'sv_SE-nst-medium',
  }),
  ...piper('no', 'Norwegian', {
    'Erik (NO)': 'no_NO-talesyntese-medium',
  }),
  ...piper('tr', 'Turkish', {
    'Emre (TR)': 'tr_TR-dfki-medium',
  }),
  ...piper('ca', 'Catalan', {
    'Pau (ES)': 'ca_ES-upc_pau-x_low',
    'Ona (ES)': 'ca_ES-upc_ona-x_low',
  }),
  ...piper('ka', 'Georgian', {
    'Natia (GE)': 'ka_GE-natia-medium',
  }),
  ...piper('vi', 'Vietnamese', {
    'Linh (VN)': 'vi_VN-vivos-x_low',
  }),
  ...piper('ne', 'Nepali', {
    'Sita (NP)': 'ne_NP-google-medium',
  }),
];

/** Every voice, alphabetical by language and then by label. */
export const ALL_MODELS: TTSModelEntry[] = [
  ...MELO_MODELS,
  ...PIPER_MODELS,
].sort(
  (a, b) =>
    a.language.localeCompare(b.language) ||
    a.voiceLabel.localeCompare(b.voiceLabel),
);

export const LANGUAGES: string[] = [
  ...new Set(ALL_MODELS.map(model => model.language)),
];

/**
 * Default voice for a detected language, falling back to English. Always Piper:
 * the much larger Melo models are only downloaded when chosen explicitly.
 */
export function findModel(langCode: string): TTSModelEntry {
  return (
    PIPER_MODELS.find(model => model.langCode === langCode) ?? PIPER_MODELS[0]
  );
}
