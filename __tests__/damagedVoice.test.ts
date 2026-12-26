import RNFS from 'react-native-fs';
import { unzip } from 'react-native-zip-archive';
import { VOICE_DIR, launch, press, setUpApp } from './helpers/app';
import { fakeEngine, files } from './helpers/speech';

setUpApp();

// In its own file because a voice stays loaded between the tests of one.
it('opens a document whose voice file is damaged, fetching the voice again', async () => {
  files.set(`${VOICE_DIR}/vocoder.int8.onnx`, 'PARTIAL');
  files.delete(`${VOICE_DIR}.complete`);
  (unzip as jest.Mock).mockImplementation(async () => {
    files.set(`${VOICE_DIR}/vocoder.int8.onnx`, '');
  });
  (RNFS.downloadFile as jest.Mock).mockImplementation(({ toFile }) => {
    files.set(toFile, 'x'.repeat(1_000_000));
    return { jobId: 1, promise: Promise.resolve({ statusCode: 200 }) };
  });

  const spoken = fakeEngine();
  await launch();
  await press('My Book');
  await press('Play');
  expect(spoken[0]).toBe('Number zero.');
});
