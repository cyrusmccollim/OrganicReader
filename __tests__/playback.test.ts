import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import { act } from 'react-test-renderer';
import { findModel } from '../src/config/ttsModels';
import { SimpleAudio } from '../src/services/tts/SimpleAudio';
import { StorageKeys } from '../src/services/StorageKeys';
import {
  TEXT,
  isShown,
  launch,
  press,
  savedBook,
  setUpApp,
} from './helpers/app';
import { fakeEngine, finishClip, flush } from './helpers/speech';

setUpApp();
let spoken: string[];
beforeEach(() => {
  spoken = fakeEngine();
});

it('reads a document aloud, saves progress, and starts over when finished', async () => {
  await launch();
  await press('My Book');
  await press('Play');
  expect(spoken[0]).toBe('Number zero.');

  await finishClip();
  expect((await savedBook()).progress).toBeCloseTo(13 / TEXT.length);

  for (let i = 0; i < 3; i++) await finishClip();
  expect((await savedBook()).progress).toBe(1);

  spoken.length = 0;
  await press('Play');
  expect(spoken[0]).toBe('Number zero.');
});

it('finishes when resumed after the last clip has ended', async () => {
  await launch({ progress: 40 / TEXT.length });
  await press('My Book');
  await press('Play');
  await press('Pause');
  await finishClip();
  await press('Play');
  expect((await savedBook()).progress).toBe(1);
  await press('Play');
  expect(spoken[spoken.length - 1]).toBe('Number three.');
});

it('resumes from the saved position', async () => {
  await launch({ progress: 25 / TEXT.length });
  await press('My Book');
  await press('Play');
  expect(spoken[0]).toBe('Number two.');
});

it('applies the saved playback speed at launch', async () => {
  await AsyncStorage.setItem(
    StorageKeys.PLAYER,
    JSON.stringify({ playbackSpeed: 1.5 }),
  );
  await launch();
  expect(SimpleAudio.setRate).toHaveBeenLastCalledWith(1.5);
});

it('downloads a missing voice once, however often progress is reported', async () => {
  await AsyncStorage.setItem(
    StorageKeys.LAST_VOICE,
    findModel('fr').voiceDirName,
  );
  globalThis.fetch = jest.fn(async (url: string) => ({
    ok: true,
    url,
  })) as unknown as typeof fetch;
  let report: (p: object) => void = () => {};
  (RNFS.downloadFile as jest.Mock).mockImplementation(({ progress }) => {
    report = progress;
    return { jobId: 1, promise: new Promise(() => {}) };
  });

  await launch();
  await press('My Book');
  for (const bytesWritten of [10, 20, 50]) {
    await act(async () => report({ bytesWritten, contentLength: 100 }));
    await flush();
  }
  expect(isShown('Cancel')).toBe(true);
  expect(RNFS.downloadFile).toHaveBeenCalledTimes(1);

  await press('Cancel');
  expect(isShown('Cancel')).toBe(false);
});
