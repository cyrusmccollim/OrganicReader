import RNFS from 'react-native-fs';
import TTSManager from 'react-native-sherpa-onnx-offline-tts';
import { strToU8 } from 'fflate';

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
 * Speaks `text` with the loaded voice into a temporary file, which the caller
 * must delete. Always at 1× speed; playback speed is applied by SimpleAudio.
 */
export async function synthesize(text: string): Promise<SpeechClip> {
  await RNFS.mkdir(CLIP_DIR); // no-op when it already exists
  const path: string = await TTSManager.generateAndSave(
    text,
    `${CLIP_DIR}/seg_${Date.now()}_${clipCount++}.wav`,
    'wav',
  );
  const header = await RNFS.read(path, WAV_HEADER_BYTES, 0, 'base64');
  return { path, durationMs: parseWavDurationMs(header) };
}

export function deleteClip({ path }: SpeechClip): void {
  RNFS.unlink(path).catch(() => {}); // lives in the cache; the OS can reclaim it
}
