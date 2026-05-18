import RNFS from 'react-native-fs';
import TTSManager from 'react-native-sherpa-onnx-offline-tts';
import { unzip } from 'react-native-zip-archive';
import { ALL_MODELS, findModel, modelKey } from '../src/config/ttsModels';
import {
  cancelActiveDownload,
  ensureModel,
  listDownloadedModels,
} from '../src/services/tts/ModelRegistry';
import { files, flush } from './helpers/speech';

const english = findModel('en');
const french = findModel('fr');
const mei = ALL_MODELS.find(voice => voice.voiceLabel === 'Mei Lin')!;
const download = RNFS.downloadFile as jest.Mock;
const noProgress = () => {};

/** Completes downloads immediately, except URLs matching `stall`. */
function fakeDownloads({ stall }: { stall?: RegExp } = {}) {
  const rejecters = new Map<number, (e: Error) => void>();
  let nextId = 1;
  download.mockImplementation(({ fromUrl, toFile, progress }) => {
    const jobId = nextId++;
    const promise = new Promise((resolve, reject) => {
      files.set(toFile, 'x'.repeat(1_000_000));
      if (stall?.test(fromUrl)) {
        rejecters.set(jobId, reject);
      } else {
        progress({ bytesWritten: 1, contentLength: 2 });
        resolve({ statusCode: 200 });
      }
    });
    return { jobId, promise };
  });
  (RNFS.stopDownload as jest.Mock).mockImplementation(id =>
    rejecters.get(id)?.(new Error('Download has been aborted')),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  files.clear();
  fakeDownloads();
  (unzip as jest.Mock).mockImplementation(async (zip: string) => {
    files.set(`${zip.replace('.part', '')}/data`, '');
  });
  globalThis.fetch = jest.fn(async (url: string) => ({
    ok: true,
    url: `${url}?final`,
  })) as unknown as typeof fetch;
});

it('has unique voice keys', () => {
  expect(new Set(ALL_MODELS.map(modelKey)).size).toBe(ALL_MODELS.length);
});

it('installs a voice, reporting progress that only goes up', async () => {
  const progress: number[] = [];
  await ensureModel(english, fraction => progress.push(fraction));

  expect(progress).toEqual([...progress].sort((a, b) => a - b));
  expect(progress[0]).toBe(0);
  expect(progress[progress.length - 1]).toBeLessThanOrEqual(1);
  expect(TTSManager.initialize).toHaveBeenCalledTimes(1);
  expect([...files.keys()].filter(f => f.endsWith('.part'))).toEqual([]);
  expect(await listDownloadedModels()).toEqual([english]);
});

// react-native-fs can't follow Hugging Face's relative redirects on Android.
it('downloads from the URL that redirects lead to', async () => {
  await ensureModel(french, noProgress);
  expect(download).toHaveBeenCalled();
  for (const [{ fromUrl }] of download.mock.calls) {
    expect(fromUrl).toMatch(/\?final$/);
  }
});

it('falls back to the original URL when redirects cannot be resolved', async () => {
  (globalThis.fetch as jest.Mock).mockRejectedValue(new Error('offline'));
  await ensureModel(english, noProgress);
  expect(download.mock.calls[0][0].fromUrl).toMatch(/medium\.onnx$/);
});

it('installs every file a Melo voice needs', async () => {
  await ensureModel(mei, noProgress);
  const names = download.mock.calls.map(([{ fromUrl }]) =>
    fromUrl.replace('?final', '').split('/').pop(),
  );
  expect(names).toEqual([
    'model.onnx',
    'tokens.txt',
    'lexicon.txt',
    'date.fst',
    'number.fst',
    'phone.fst',
    'new_heteronym.fst',
    'vits-melo-tts-zh_en-dict.zip',
  ]);
});

it('resumes an interrupted install with only the missing files', async () => {
  fakeDownloads({ stall: /tokens/ });
  const interrupted = ensureModel(english, noProgress);
  interrupted.catch(() => {});
  await flush();
  cancelActiveDownload();
  await expect(interrupted).rejects.toThrow();

  download.mockClear();
  fakeDownloads();
  await ensureModel(english, noProgress);
  expect(
    download.mock.calls.map(([{ fromUrl }]) => fromUrl),
  ).not.toContainEqual(expect.stringContaining('.onnx'));
});

it('joins an install of the same voice and replaces one of another', async () => {
  fakeDownloads({ stall: /en_US.*onnx/ });
  const first = ensureModel(english, noProgress);
  const second = ensureModel(english, noProgress);
  const outcomes = Promise.allSettled([first, second]);
  await flush();
  expect(download).toHaveBeenCalledTimes(1);

  await ensureModel(french, noProgress);
  expect((await outcomes).map(({ status }) => status)).toEqual([
    'rejected',
    'rejected',
  ]);
  expect(await listDownloadedModels()).toEqual([french]);
});
