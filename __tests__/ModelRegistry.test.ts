import RNFS from 'react-native-fs';
import { unzip } from 'react-native-zip-archive';
import {
  ALL_MODELS,
  VOICE_RELEASE,
  findModel,
  modelKey,
} from '../src/config/ttsModels';
import {
  cancelActiveDownload,
  ensureModel,
  listDownloadedModels,
  removeUnusedFiles,
} from '../src/services/tts/ModelRegistry';
import { SpeechEngine } from '../src/services/tts/TTSEngine';
import { engineCrashed, files, flush } from './helpers/speech';

const sarah = findModel('en');
const supertonic = ALL_MODELS.filter(voice => voice.engine === 'supertonic');
const catalan = findModel('ca');
const norwegian = findModel('no');
const download = RNFS.downloadFile as jest.Mock;
const noProgress = () => {};

const MODELS = '/docs/tts-models';
const downloadedNames = () =>
  download.mock.calls.map(([{ fromUrl }]) => fromUrl.split('/').pop());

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
});

it('has unique voice keys', () => {
  expect(new Set(ALL_MODELS.map(modelKey)).size).toBe(ALL_MODELS.length);
});

it('installs a voice, reporting progress that only goes up', async () => {
  const progress: number[] = [];
  await ensureModel(catalan, fraction => progress.push(fraction));

  expect(progress).toEqual([...progress].sort((a, b) => a - b));
  expect(progress[0]).toBe(0);
  expect(progress[progress.length - 1]).toBeLessThanOrEqual(1);
  expect(SpeechEngine.load).toHaveBeenCalledTimes(1);
  expect([...files.keys()].filter(f => f.endsWith('.part'))).toEqual([]);
  expect(await listDownloadedModels()).toEqual([catalan]);
});

it('downloads every voice from the release alone', async () => {
  for (const voice of ALL_MODELS) await ensureModel(voice, noProgress);
  for (const [{ fromUrl }] of download.mock.calls) {
    expect(fromUrl.startsWith(`${VOICE_RELEASE}/`)).toBe(true);
  }
  expect(await listDownloadedModels()).toEqual(ALL_MODELS);
});

it('resumes an interrupted install with only what is missing', async () => {
  fakeDownloads({ stall: /espeak/ });
  const interrupted = ensureModel(catalan, noProgress);
  interrupted.catch(() => {});
  await flush();
  cancelActiveDownload();
  await expect(interrupted).rejects.toThrow();

  download.mockClear();
  fakeDownloads();
  await ensureModel(catalan, noProgress);
  expect(downloadedNames()).toEqual(['espeak-ng-data.zip']);
});

describe('damaged files, which would crash the app if loaded', () => {
  afterEach(() => expect(engineCrashed()).toBe(false));

  it('replaces a model that an earlier version left cut short', async () => {
    const model = `${MODELS}/${catalan.voiceDirName}/data`;
    files.set(model, 'PARTIAL');
    expect(await listDownloadedModels()).toEqual([]);

    await ensureModel(catalan, noProgress);
    expect(downloadedNames()).toContain(`${catalan.voiceDirName}.zip`);
    expect(files.get(model)).not.toContain('PARTIAL');
  });

  it('replaces voice data whose unzipping was interrupted', async () => {
    files.set(`${MODELS}/espeak-ng-data/leftover`, 'PARTIAL');
    await ensureModel(catalan, noProgress);
    expect(files.has(`${MODELS}/espeak-ng-data/leftover`)).toBe(false);
  });

  it('rejects a download that ends early, and recovers on the next try', async () => {
    fakeDownloads({ cutShort: /no_NO/ });
    await expect(ensureModel(norwegian, noProgress)).rejects.toThrow(
      'cut short',
    );
    expect(await listDownloadedModels()).toEqual([]);

    fakeDownloads();
    await ensureModel(norwegian, noProgress);
    expect(await listDownloadedModels()).toEqual([norwegian]);
  });
});

describe('removing unused files', () => {
  it('keeps installed voices and deletes everything else', async () => {
    await ensureModel(catalan, noProgress);
    const installed = [...files.keys()];
    const old = `${MODELS}/vits-piper-en_US-ryan-medium`;
    files.set(`${old}/en_US-ryan-medium.onnx`, '');
    files.set(`${old}/en_US-ryan-medium.onnx.complete`, '');
    files.set(`${MODELS}/${norwegian.voiceDirName}/unfinished`, 'PARTIAL');
    files.set(`${MODELS}/${sarah.voiceDirName}.part`, 'PARTIAL');
    files.set('/docs/OrganicReader/documents/1.txt', 'A document');

    await removeUnusedFiles();
    expect([...files.keys()]).toEqual([
      ...installed,
      '/docs/OrganicReader/documents/1.txt',
    ]);
  });

  it('never deletes a voice that is being installed', async () => {
    files.set(`${MODELS}/old/data`, '');
    const removing = removeUnusedFiles();
    const installing = ensureModel(catalan, noProgress);
    await removeUnusedFiles();
    await Promise.all([removing, installing]);
    expect(await listDownloadedModels()).toEqual([catalan]);
    expect(files.has(`${MODELS}/old/data`)).toBe(false);
  });
});

it('joins an install of the same voice and replaces one of another', async () => {
  fakeDownloads({ stall: /ca_ES/ });
  const first = ensureModel(catalan, noProgress);
  const second = ensureModel(catalan, noProgress);
  const outcomes = Promise.allSettled([first, second]);
  await flush();
  expect(download).toHaveBeenCalledTimes(1);

  await ensureModel(norwegian, noProgress);
  expect((await outcomes).map(({ status }) => status)).toEqual([
    'rejected',
    'rejected',
  ]);
  expect(await listDownloadedModels()).toEqual([norwegian]);
});

describe('the voices that share the Supertonic model', () => {
  it('install together, from one download', async () => {
    await ensureModel(sarah, noProgress);
    expect(downloadedNames()).toEqual(['supertonic-3-int8.zip']);
    expect(await listDownloadedModels()).toEqual(supertonic);
  });

  it('switch without downloading or loading anything again', async () => {
    await ensureModel(sarah, noProgress);
    download.mockClear();
    (SpeechEngine.load as jest.Mock).mockClear();
    await ensureModel(supertonic[5], noProgress);
    expect(download).not.toHaveBeenCalled();
    expect(SpeechEngine.load).not.toHaveBeenCalled();
  });

  it('join an install that another of them started', async () => {
    fakeDownloads({ stall: /supertonic/ });
    const installs = [sarah, supertonic[5]].map(voice =>
      ensureModel(voice, noProgress),
    );
    const outcomes = Promise.allSettled(installs);
    await flush();
    expect(download).toHaveBeenCalledTimes(1);
    cancelActiveDownload();
    await outcomes;
  });
});
