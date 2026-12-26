import { NativeModules } from 'react-native';
import RNFS from 'react-native-fs';
import { strToU8 } from 'fflate';
import { TTSModelEntry } from '../../config/ttsModels';
import { spellNumbers } from './spellNumbers';

/** Implemented in SpeechEngineModule.kt. */
interface NativeSpeechEngine {
  /** Replaces the loaded model. A damaged file aborts the whole app. */
  load(
    type: TTSModelEntry['engine'],
    directory: string,
    espeakDirectory: string, // only read by Piper
  ): Promise<void>;
  /** Resolves to `path`. Waits for any earlier call to finish. */
  synthesize(
    text: string,
    path: string,
    voice: { speakerId: number; langCode: string },
  ): Promise<string>;
}

export const SpeechEngine = NativeModules.SpeechEngine as NativeSpeechEngine;

/** A voice, and which of its languages to speak. */
export interface Narrator {
  voice: TTSModelEntry;
  langCode: string;
}

export interface SpeechClip {
  path: string;
  durationMs: number;
}

const CLIP_DIR = `${RNFS.CachesDirectoryPath}/tts-tmp`;
const WAV_HEADER_BYTES = 44;

let clipCount = 0;

/** Reads the canonical 44-byte header that the native module writes. */
export function parseWavDurationMs(headerBase64: string): number {
  const { buffer } = strToU8(atob(headerBase64), true);
  const view = new DataView(buffer);
  const bytesPerSecond = view.getUint32(28, true);
  const dataBytes = view.getUint32(40, true);
  if (bytesPerSecond === 0) throw new Error('Invalid WAV header');
  return (dataBytes / bytesPerSecond) * 1000;
}

/**
 * Speaks `text` into a temporary file, which the caller must delete. The
 * narrator's model must be loaded. Always at 1× speed; playback speed is applied
 * by SimpleAudio.
 */
export async function synthesize(
  text: string,
  { voice, langCode }: Narrator,
): Promise<SpeechClip> {
  await RNFS.mkdir(CLIP_DIR); // no-op when it already exists
  const path = await SpeechEngine.synthesize(
    // Supertonic misreads digits; the other engines spell them out themselves.
    voice.engine === 'supertonic' ? spellNumbers(text, langCode) : text,
    `${CLIP_DIR}/seg_${Date.now()}_${clipCount++}.wav`,
    { speakerId: voice.speakerId, langCode },
  );
  const header = await RNFS.read(path, WAV_HEADER_BYTES, 0, 'base64');
  return { path, durationMs: parseWavDurationMs(header) };
}

export function deleteClip({ path }: SpeechClip): void {
  RNFS.unlink(path).catch(() => {}); // lives in the cache; the OS can reclaim it
}
