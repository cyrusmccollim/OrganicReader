import RNFS from 'react-native-fs';
import TTSManager from 'react-native-sherpa-onnx-offline-tts';
import { unzip } from 'react-native-zip-archive';
import { ALL_MODELS, findModel, modelKey } from '../src/config/ttsModels';
import {
  cancelActiveDownload,
  ensureModel,
  listDownloadedModels,
} from '../src/services/tts/ModelRegistry';
import { engineCrashed, files, flush } from './helpers/speech';

const english = findModel('en');
const french = findModel('fr');
const mei = ALL_MODELS.find(voice => voice.voiceLabel === 'Mei Lin')!;
const download = RNFS.downloadFile as jest.Mock;
const noProgress = () => {};

const MODELS = '/docs/tts-models';
const downloadedNames = () =>
  download.mock.calls.map(([{ fromUrl }]) =>
    fromUrl.replace('?final', '').split('/').pop(),
  );

/**
 * Completes downloads immediately, except URLs matching `stall`, which hang, and
 * `cutShort`, which end early without an error.
 */
function fakeDownloads({
  stall,
  cutShort,
}: { stall?: RegExp; cutShort?: RegExp } = {}) {
  const rejecters = new Map<number, (e: Error) => void>();
  let nextId = 1;
  download.mockImplementation(({ fromUrl, toFile, begin, progress }) => {
    const jobId = nextId++;
    const promise = new Promise((resolve, reject) => {
      const partial = stall?.test(fromUrl) || cutShort?.test(fromUrl);
      begin?.({ contentLength: partial ? 60_000_000 : 1_000_000 });
      files.set(toFile, (partial ? 'PARTIAL' : '').padEnd(1_000_000, 'x'));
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
  expect(downloadedNames()).toEqual([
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
  expect(downloadedNames()).toEqual(['tokens.txt', 'espeak-ng-data.zip']);
});

describe('damaged files, which would crash the app if loaded', () => {
  afterEach(() => expect(engineCrashed()).toBe(false));

  it('replaces a model that an earlier version left cut short', async () => {
    const model = `${MODELS}/${english.voiceDirName}/${english.modelOnnxName}`;
    files.set(model, 'PARTIAL');
    expect(await listDownloadedModels()).toEqual([]);

    await ensureModel(english, noProgress);
    expect(downloadedNames()).toContain(english.modelOnnxName);
    expect(files.get(model)).not.toContain('PARTIAL');
  });

  it('replaces voice data whose unzipping was interrupted', async () => {
    files.set(`${MODELS}/espeak-ng-data/leftover`, 'PARTIAL');
    await ensureModel(english, noProgress);
    expect(files.has(`${MODELS}/espeak-ng-data/leftover`)).toBe(false);
  });

  it('rejects a download that ends early, and recovers on the next try', async () => {
    fakeDownloads({ cutShort: /onnx/ });
    await expect(ensureModel(french, noProgress)).rejects.toThrow('cut short');
    expect(await listDownloadedModels()).toEqual([]);

    fakeDownloads();
    await ensureModel(french, noProgress);
    expect(await listDownloadedModels()).toEqual([french]);
  });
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
