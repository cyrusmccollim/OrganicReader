import { DeviceEventEmitter } from 'react-native';
import RNFS from 'react-native-fs';
import { act } from 'react-test-renderer';
import { SpeechEngine } from '../../src/services/tts/TTSEngine';

/** The in-memory filesystem's contents. See jest.setup.js. */
export const files = (RNFS as unknown as { files: Map<string, string> }).files;

/** Whether the voice engine was given a damaged file, which kills the real app. */
export const engineCrashed = () =>
  (SpeechEngine as unknown as { crashed: boolean }).crashed;

/** A 44-byte WAV header, in base64, describing `durationMs` of audio. */
export function wavHeader(durationMs: number): string {
  const view = new DataView(new ArrayBuffer(44));
  view.setUint32(28, 1000, true); // bytes per second, so 1 byte = 1 ms
  view.setUint32(40, durationMs, true);
  return btoa(String.fromCharCode(...new Uint8Array(view.buffer)));
}

/** Makes the engine produce clips of `durationMs`, and records what it spoke. */
export function fakeEngine(durationMs = 1000): string[] {
  const spoken: string[] = [];
  (SpeechEngine.synthesize as jest.Mock).mockImplementation(
    async (text: string, path: string) => {
      spoken.push(text);
      files.set(path, wavHeader(durationMs));
      return path;
    },
  );
  return spoken;
}

/** Lets every pending promise settle. */
export async function flush(): Promise<void> {
  await act(async () => {
    for (let i = 0; i < 500; i++) await Promise.resolve();
  });
}

export async function finishClip(): Promise<void> {
  await act(async () => {
    DeviceEventEmitter.emit('AudioPlaybackComplete');
  });
  await flush();
}

export const clipsOnDisk = () =>
  [...files.keys()].filter(path => path.startsWith('/cache/tts-tmp/'));
