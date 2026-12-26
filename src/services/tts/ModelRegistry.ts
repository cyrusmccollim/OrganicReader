/** Downloads voice models and loads them into the native speech engine. */
import RNFS from 'react-native-fs';
import { unzip } from 'react-native-zip-archive';
import {
  ALL_MODELS,
  TTSModelEntry,
  VOICE_RELEASE,
} from '../../config/ttsModels';
import { SpeechEngine } from './TTSEngine';

const MODELS_DIR = `${RNFS.DocumentDirectoryPath}/tts-models`;
/** Pronunciation data that all Piper voices share. */
const ESPEAK = 'espeak-ng-data';

/** A directory that a voice needs, published as a zip that contains it. */
interface Asset {
  url: string;
  path: string;
  /** Approximate share of the voice's total download size. */
  weight: number;
}

/** Anything smaller is an error page, not a zip of voice files. */
const MIN_ZIP_BYTES = 500_000;

type ProgressListener = (fraction: number) => void;

function assetNamed(name: string, weight: number): Asset {
  return {
    url: `${VOICE_RELEASE}/${name}.zip`,
    path: `${MODELS_DIR}/${name}`,
    weight,
  };
}

function assetsFor({ engine, voiceDirName }: TTSModelEntry): Asset[] {
  const model = assetNamed(voiceDirName, 90);
  return engine === 'piper' ? [model, assetNamed(ESPEAK, 10)] : [model];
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

/** Settles when removeUnusedFiles is done, so that it can't delete a download. */
let cleanup: Promise<void> = Promise.resolve();

async function deleteUnusedFiles(): Promise<void> {
  if (!(await RNFS.exists(MODELS_DIR))) return;
  const used = new Set<string>();
  for (const asset of ALL_MODELS.flatMap(assetsFor)) {
    if (await isInstalled(asset)) {
      used.add(asset.path).add(completionMarker(asset));
    }
  }
  for (const { name } of await RNFS.readDir(MODELS_DIR)) {
    const path = `${MODELS_DIR}/${name}`;
    if (!used.has(path)) await remove(path);
  }
}

/**
 * Frees the space taken by voices that the app no longer offers and by installs
 * that never finished. Does nothing during an install.
 */
export function removeUnusedFiles(): Promise<void> {
  if (activeJob) return Promise.resolve();
  const task = deleteUnusedFiles();
  cleanup = task.catch(() => {}); // reported to the caller
  return task;
}

/** One ensureModel call. At most one runs at a time; a newer one replaces it. */
class InstallJob {
  /** Speakers that share a model also share its install. */
  readonly model: string;
  readonly done: Promise<void>;
  private cancelled = false;
  private downloadId: number | null = null;

  constructor(
    entry: TTSModelEntry,
    public onProgress: ProgressListener,
    previous: InstallJob | null,
  ) {
    this.model = entry.voiceDirName;
    this.done = this.run(entry, previous);
  }

  cancel() {
    this.cancelled = true;
    if (this.downloadId !== null) RNFS.stopDownload(this.downloadId);
  }

  private async run(entry: TTSModelEntry, previous: InstallJob | null) {
    previous?.cancel();
    await previous?.done.catch(() => {}); // reported to its own caller
    await cleanup;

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
    const download = `${asset.path}.part`;
    await RNFS.mkdir(MODELS_DIR);

    try {
      await this.download(asset, download, onProgress);
      await remove(asset.path); // incomplete, or it wouldn't be installed again
      await unzip(download, MODELS_DIR);
      if (!(await RNFS.exists(asset.path))) {
        throw new Error(`${asset.url} did not contain ${asset.path}`);
      }
      await RNFS.writeFile(completionMarker(asset), '', 'utf8');
    } finally {
      await remove(download);
    }
  }

  private async download(
    { url }: Asset,
    toFile: string,
    onProgress: ProgressListener,
  ) {
    this.throwIfCancelled();
    onProgress(0);

    let expectedSize = 0; // unknown for some servers
    const { jobId, promise } = RNFS.downloadFile({
      fromUrl: url,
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
    if (size < MIN_ZIP_BYTES) {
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
let loadedModel: string | null = null;

async function loadIntoEngine(entry: TTSModelEntry): Promise<void> {
  if (loadedModel === entry.voiceDirName) return;

  loadedModel = null;
  await SpeechEngine.load(
    entry.engine,
    `${MODELS_DIR}/${entry.voiceDirName}`,
    `${MODELS_DIR}/${ESPEAK}`,
  );
  loadedModel = entry.voiceDirName;
}

/**
 * Loads the model that `entry` needs, downloading whatever is missing first.
 * `onProgress` is only called when there is something to download. Asking for
 * the model that is already being installed joins that install; asking for a
 * different one cancels it.
 */
export async function ensureModel(
  entry: TTSModelEntry,
  onProgress: ProgressListener,
): Promise<void> {
  if (activeJob?.model === entry.voiceDirName) {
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
