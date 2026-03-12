import {
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
  Platform,
} from 'react-native';

/** Plays one audio file at a time. Implemented natively on both platforms. */
interface NativeSimpleAudio {
  play(filePath: string): Promise<void>;
  /** Prepares a file so that a following play() starts without a gap. */
  preWarm(filePath: string): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  stop(): Promise<void>;
  seekTo(ms: number): Promise<void>;
  /** Applies to the current file and every later one. */
  setRate(rate: number): Promise<void>;
}

export const SimpleAudio = NativeModules.SimpleAudio as NativeSimpleAudio;

// iOS drops events unless the module itself is told that someone is listening.
const emitter = new NativeEventEmitter(
  Platform.OS === 'ios' ? NativeModules.SimpleAudio : undefined,
);

export function onAudioComplete(callback: () => void): EmitterSubscription {
  return emitter.addListener('AudioPlaybackComplete', callback);
}

/** Reports the position within the current file, in ms, about 10× per second. */
export function onAudioProgress(
  callback: (positionMs: number) => void,
): EmitterSubscription {
  return emitter.addListener(
    'AudioProgress',
    ({ position }: { position: number }) => callback(position),
  );
}

export function onAudioError(
  callback: (error: Error) => void,
): EmitterSubscription {
  return emitter.addListener(
    'AudioPlaybackError',
    ({ error }: { error: string }) => callback(new Error(error)),
  );
}
