import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import { act } from 'react-test-renderer';
import { ALL_MODELS, findModel, modelKey } from '../src/config/ttsModels';
import { SimpleAudio } from '../src/services/tts/SimpleAudio';
import { StorageKeys } from '../src/services/StorageKeys';
import { SpeechEngine } from '../src/services/tts/TTSEngine';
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
const CATALAN =
  'El llibre és a la taula, però ningú no el llegeix. Són persones que conec amb els seus amics del poble.';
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
  expect(spoken).toContain('Number zero.'); // started over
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
  await AsyncStorage.setItem(StorageKeys.LAST_VOICE, modelKey(findModel('ca')));
  let report: (p: object) => void = () => {};
  (RNFS.downloadFile as jest.Mock).mockImplementation(({ progress }) => {
    report = progress;
    const promise = new Promise((_, reject) => {
      (RNFS.stopDownload as jest.Mock).mockImplementation(() =>
        reject(new Error('Download has been aborted')),
      );
    });
    return { jobId: 1, promise };
  });

  await launch({ text: CATALAN });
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

describe('choosing who reads', () => {
  const narrators = () =>
    (SpeechEngine.synthesize as jest.Mock).mock.calls.map(
      ([, , narrator]) => narrator,
    );
  const FRENCH =
    'Le chat est dans la maison et les enfants jouent sur la terrasse. Il ne sait pas où elle va.';

  it('keeps the chosen voice, in the language of the document', async () => {
    const alex = ALL_MODELS.find(voice => voice.voiceLabel === 'Alex')!;
    await AsyncStorage.setItem(StorageKeys.LAST_VOICE, modelKey(alex));
    await launch({ text: FRENCH });
    await press('My Book');
    await press('Play');
    expect(narrators()[0]).toEqual({ speakerId: 5, langCode: 'fr' });
  });

  it('forgets a voice that an earlier version offered', async () => {
    await AsyncStorage.setItem(
      StorageKeys.LAST_VOICE,
      'vits-piper-en_US-ryan-medium',
    );
    await launch();
    await press('My Book');
    await press('Play');
    expect(narrators()[0]).toEqual({ speakerId: 0, langCode: 'en' });
  });

  it('spells out numbers', async () => {
    await launch({ text: 'They counted 1,250 birds.' });
    await press('My Book');
    await press('Play');
    expect(spoken[0]).toBe(
      'They counted one thousand two hundred fifty birds.',
    );
  });
});
