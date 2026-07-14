import RNFS from 'react-native-fs';
import { findModel } from '../src/config/ttsModels';
import { VOICE_DIR, launch, press, setUpApp } from './helpers/app';
import { fakeEngine, files } from './helpers/speech';

setUpApp();

// In its own file because a voice stays loaded between the tests of one.
it('opens a document whose voice file is damaged, fetching the voice again', async () => {
  const model = `${VOICE_DIR}/${findModel('en').modelOnnxName}`;
  files.set(model, 'PARTIAL');
  files.delete(`${model}.complete`);
  globalThis.fetch = jest.fn(async url => ({ ok: true, url })) as jest.Mock;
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
