/** Downloads voice models and loads them into the native TTS engine. */
import RNFS from 'react-native-fs';
import { unzip } from 'react-native-zip-archive';
import TTSManager from 'react-native-sherpa-onnx-offline-tts';
import {
  ALL_MODELS,
  ESPEAK_ZIP_URL,
  TTSModelEntry,
  dictZipUrl,
  modelFileUrl,
  modelKey,
} from '../../config/ttsModels';

const MODELS_DIR = `${RNFS.DocumentDirectoryPath}/tts-models`;
const ESPEAK_DIR = `${MODELS_DIR}/espeak-ng-data`;

/** Something a voice needs on disk: a file, or a directory shipped as a zip. */
interface Asset {
  kind: 'file' | 'zippedDirectory';
  url: string;
  path: string;
  /** Anything smaller is an error page, not the asset. */
  minBytes: number;
  /** Approximate share of the voice's total download size. */
  weight: number;
}

type ProgressListener = (fraction: number) => void;

function assetPath(entry: TTSModelEntry, name: string): string {
  return `${MODELS_DIR}/${entry.voiceDirName}/${name}`;
}

function assetsFor(entry: TTSModelEntry): Asset[] {
  const file = (name: string, minBytes: number, weight: number): Asset => ({
    kind: 'file',
    url: modelFileUrl(entry, name),
    path: assetPath(entry, name),
    minBytes,
    weight,
  });

  const assets = [
    file(entry.modelOnnxName, 1_000_000, 85),
    file('tokens.txt', 100, 3),
  ];
  if (entry.engine === 'piper') {
    assets.push({
      kind: 'zippedDirectory',
      url: ESPEAK_ZIP_URL,
      path: ESPEAK_DIR,
      minBytes: 500_000,
      weight: 12,
    });
  }
  if (entry.lexiconName) assets.push(file(entry.lexiconName, 1_000, 2));
  for (const name of entry.extraFiles ?? []) assets.push(file(name, 100, 1));
  if (entry.dictDirName) {
    assets.push({
      kind: 'zippedDirectory',
      url: dictZipUrl(entry),
      path: assetPath(entry, entry.dictDirName),
      minBytes: 1_000,
      weight: 2,
    });
  }
  return assets;
}

/**
 * Written once an asset is completely installed. Finding the asset itself is not
 * enough: it may have been cut short, and the native engine aborts the whole app
 * when it loads a damaged file.
 */
function completionMarker({ path }: Asset): string {
  return `${path}.complete`;
}

async function isInstalled(asset: Asset): Promise<boolean> {
  const found = await Promise.all([
    RNFS.exists(asset.path),
    RNFS.exists(completionMarker(asset)),
  ]);
  return found.every(Boolean);
}

async function missingAssets(entry: TTSModelEntry): Promise<Asset[]> {
  const assets = assetsFor(entry);
  const installed = await Promise.all(assets.map(isInstalled));
  return assets.filter((_, i) => !installed[i]);
}

/** Removes a file, or a directory with its contents. */
function remove(path: string): Promise<void> {
  return RNFS.unlink(path).catch(() => {}); // usually just absent
}

/**
 * Hugging Face answers small files with a relative redirect, which
 * react-native-fs can't follow on Android. fetch can, so it finds the final URL.
 */
async function resolveRedirects(url: string): Promise<string> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok && response.url ? response.url : url;
  } catch {
    return url;
  }
}

/** One ensureModel call. At most one runs at a time; a newer one replaces it. */
class InstallJob {
  readonly key: string;
  readonly done: Promise<void>;
  private cancelled = false;
  private downloadId: number | null = null;

  constructor(
    entry: TTSModelEntry,
    public onProgress: ProgressListener,
    previous: InstallJob | null,
  ) {
    this.key = modelKey(entry);
    this.done = this.run(entry, previous);
  }

  cancel() {
    this.cancelled = true;
    if (this.downloadId !== null) RNFS.stopDownload(this.downloadId);
  }

  private async run(entry: TTSModelEntry, previous: InstallJob | null) {
    previous?.cancel();
    await previous?.done.catch(() => {}); // reported to its own caller

    const missing = await missingAssets(entry);
    const totalWeight = missing.reduce((sum, { weight }) => sum + weight, 0);
    let doneWeight = 0;
    for (const asset of missing) {
      await this.install(asset, fraction =>
        this.onProgress((doneWeight + asset.weight * fraction) / totalWeight),
      );
      doneWeight += asset.weight;
    }

    this.throwIfCancelled();
    await loadIntoEngine(entry);
  }

  private async install(asset: Asset, onProgress: ProgressListener) {
    const directory = asset.path.slice(0, asset.path.lastIndexOf('/'));
    const download = `${asset.path}.part`;
    await RNFS.mkdir(directory);

    try {
      await this.download(asset, download, onProgress);
      await remove(asset.path); // incomplete, or it wouldn't be installed again
      if (asset.kind === 'zippedDirectory') {
        await unzip(download, directory);
        if (!(await RNFS.exists(asset.path))) {
          throw new Error(`${asset.url} did not contain ${asset.path}`);
        }
      } else {
        await RNFS.moveFile(download, asset.path);
      }
      await RNFS.writeFile(completionMarker(asset), '', 'utf8');
    } finally {
      await remove(download);
    }
  }

  private async download(
    { url, minBytes }: Asset,
    toFile: string,
    onProgress: ProgressListener,
  ) {
    this.throwIfCancelled();
    onProgress(0);
    const fromUrl = await resolveRedirects(url);
    this.throwIfCancelled();

    let expectedSize = 0; // unknown for some servers
    const { jobId, promise } = RNFS.downloadFile({
      fromUrl,
      toFile,
      progressInterval: 500,
      connectionTimeout: 30_000,
      readTimeout: 120_000,
      begin: ({ contentLength }) => {
        expectedSize = contentLength;
      },
      progress: ({ bytesWritten, contentLength }) => {
        if (contentLength > 0) onProgress(bytesWritten / contentLength);
      },
    });
    this.downloadId = jobId;
    const { statusCode } = await promise.finally(() => {
      this.downloadId = null;
    });
    this.throwIfCancelled();

    if (statusCode < 200 || statusCode >= 300) {
      throw new Error(`HTTP ${statusCode} fetching ${url}`);
    }
    const { size } = await RNFS.stat(toFile);
    if (size < minBytes) {
      throw new Error(`Download too small (${size} bytes) for ${url}`);
    }
    if (size < expectedSize) {
      throw new Error(
        `Download cut short (${size}/${expectedSize}) for ${url}`,
      );
    }
  }

  private throwIfCancelled() {
    if (this.cancelled) throw new Error('Download cancelled');
  }
}

let activeJob: InstallJob | null = null;
let loadedKey: string | null = null;

async function loadIntoEngine(entry: TTSModelEntry): Promise<void> {
  const key = modelKey(entry);
  if (loadedKey === key) return;

  const optionalPath = (name?: string) => (name ? assetPath(entry, name) : '');
  loadedKey = null;
  await TTSManager.initialize(
    JSON.stringify({
      modelPath: assetPath(entry, entry.modelOnnxName),
      tokensPath: assetPath(entry, 'tokens.txt'),
      dataDirPath: entry.engine === 'piper' ? ESPEAK_DIR : '',
      lexiconPath: optionalPath(entry.lexiconName),
      dictDirPath: optionalPath(entry.dictDirName),
      speakerId: entry.speakerId,
    }),
  );
  loadedKey = key;
}

/**
 * Makes `entry` the engine's voice, downloading whatever is missing first.
 * `onProgress` is only called when there is something to download. Asking for
 * the voice that is already being installed joins that install; asking for a
 * different one cancels it.
 */
export async function ensureModel(
  entry: TTSModelEntry,
  onProgress: ProgressListener,
): Promise<void> {
  if (activeJob?.key === modelKey(entry)) {
    activeJob.onProgress = onProgress;
    return activeJob.done;
  }

  const job = new InstallJob(entry, onProgress, activeJob);
  activeJob = job;
  try {
    await job.done;
  } finally {
    if (activeJob === job) activeJob = null;
  }
}

export function cancelActiveDownload(): void {
  activeJob?.cancel();
}

export async function listDownloadedModels(): Promise<TTSModelEntry[]> {
  const missing = await Promise.all(ALL_MODELS.map(missingAssets));
  return ALL_MODELS.filter((_, i) => missing[i].length === 0);
}
