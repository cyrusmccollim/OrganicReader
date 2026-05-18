import { DeviceEventEmitter, NativeModules } from 'react-native';
import { DEFAULT_AUTO_SKIP } from '../src/config/readerSettings';
import { SimpleAudio } from '../src/services/tts/SimpleAudio';
import { SpeechQueue } from '../src/services/tts/SpeechQueue';
import { segmentText } from '../src/services/tts/TextSegmenter';
import {
  clipsOnDisk,
  fakeEngine,
  files,
  finishClip,
  flush,
} from './helpers/speech';

const sentences = segmentText(
  'Number zero. Number one. Number two. Number three. Number four. Number five.',
  DEFAULT_AUTO_SKIP,
);

let spoken: string[];
let queue: SpeechQueue;
const listener = {
  onSentenceStart: jest.fn(),
  onFinished: jest.fn(),
  onError: jest.fn(),
};
const started = () => listener.onSentenceStart.mock.calls.map(([i]) => i);

async function startAt(index: number) {
  queue = new SpeechQueue(sentences, index, listener);
  await flush();
}

beforeEach(() => {
  jest.clearAllMocks();
  files.clear();
  spoken = fakeEngine();
});
afterEach(() => queue.dispose());

it('plays one sentence and synthesizes three ahead', async () => {
  await startAt(1);
  expect(listener.onSentenceStart.mock.calls).toEqual([[1, 1000, 0]]);
  expect(spoken).toHaveLength(4);
});

it('speaks to the end, deleting clips as it goes, then reports finishing', async () => {
  await startAt(0);
  for (let i = 0; i < 5; i++) await finishClip();
  expect(started()).toEqual([0, 1, 2, 3, 4, 5]);
  expect(clipsOnDisk()).toHaveLength(1);
  expect(listener.onFinished).not.toHaveBeenCalled();

  await finishClip();
  expect(listener.onFinished).toHaveBeenCalledTimes(1);
  expect(clipsOnDisk()).toHaveLength(0);
});

it('seeks to synthesized sentences only', async () => {
  await startAt(0);
  expect(queue.seekTo(5)).toBe(false);
  expect(queue.seekTo(2)).toBe(true);
  await flush();
  expect(started()).toEqual([0, 2]);
  expect(clipsOnDisk()).toHaveLength(4); // 2 playing; 3, 4 and 5 ready
});

it('moves within the current sentence', async () => {
  await startAt(0);
  expect(queue.seekTo(0, 400)).toBe(true);
  expect(SimpleAudio.seekTo).toHaveBeenCalledWith(400);
  expect(listener.onSentenceStart).toHaveBeenLastCalledWith(0, 1000, 400);
});

it('does not start the next sentence while paused', async () => {
  await startAt(0);
  queue.pause();
  await finishClip();
  expect(started()).toEqual([0]);
  queue.resume();
  expect(started()).toEqual([0, 1]);
});

// Otherwise RCTEventEmitter drops every event, and speech stops after a sentence.
it('registers its listeners with the native module on iOS', async () => {
  await startAt(0);
  expect(NativeModules.SimpleAudio.addListener.mock.calls).toEqual([
    ['AudioPlaybackComplete'],
    ['AudioPlaybackError'],
  ]);
});

it('reports audio errors, and nothing at all once disposed', async () => {
  await startAt(0);
  DeviceEventEmitter.emit('AudioPlaybackError', { error: 'boom' });
  expect(listener.onError).toHaveBeenCalledWith(new Error('boom'));

  jest.clearAllMocks();
  queue.dispose();
  await finishClip();
  DeviceEventEmitter.emit('AudioPlaybackError', { error: 'late' });
  expect(listener.onSentenceStart).not.toHaveBeenCalled();
  expect(listener.onError).not.toHaveBeenCalled();
  expect(clipsOnDisk()).toHaveLength(0);
});
