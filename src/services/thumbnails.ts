/**
 * Pictures of each document's first page, as it looks in its own format.
 * They are drawn when first needed and kept in the cache directory, which
 * Android may empty at any time.
 */
import { Image, NativeModules } from 'react-native';
import RNFS from 'react-native-fs';
import { DocumentType, LibraryFile } from '../types';
import { pathToUri, uriToPath } from '../utils/fileUri';

export interface Thumbnail {
  uri: string;
  aspectRatio: number;
}

type Document = Pick<LibraryFile, 'uri' | 'type'>;

interface CacheEntry {
  /** When the document last changed. Text documents can be edited. */
  version: number;
  promise: Promise<Thumbnail | null>;
  /** Set once the promise resolves. */
  thumbnail?: Thumbnail | null;
}
const cache = new Map<string, CacheEntry>();

/** Each document has a directory, holding the picture of its latest version. */
const directoryFor = (uri: string) =>
  `${RNFS.CachesDirectoryPath}/thumbnails/${uri.slice(
    uri.lastIndexOf('/') + 1,
  )}`;

/** One at a time: a library's worth of pages at once could exhaust memory. */
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

async function draw(
  uri: string,
  type: DocumentType,
  version: number,
): Promise<Thumbnail | null> {
  const directory = directoryFor(uri);
  const path = `${directory}/${version}.jpg`;
  try {
    if (!(await RNFS.exists(path))) {
      await removeThumbnail(uri);
      await RNFS.mkdir(directory);
      // Moved into place once complete, in case the app is closed meanwhile.
      const draft = `${directory}/draft`;
      await NativeModules.Thumbnails.render(uriToPath(uri), type, draft);
      await RNFS.moveFile(draft, path);
    }
    const { width, height } = await Image.getSize(pathToUri(path));
    return { uri: pathToUri(path), aspectRatio: width / height };
  } catch (error) {
    console.warn(`No thumbnail for ${type}: ${error}`);
    return null;
  }
}

/** The document's first page, or null when it can't be drawn. */
export async function loadThumbnail({
  uri,
  type,
}: Document): Promise<Thumbnail | null> {
  if (!uri || !NativeModules.Thumbnails) return null;
  let version: number;
  try {
    version = Number((await RNFS.stat(uriToPath(uri))).mtime);
  } catch {
    return null; // the document is gone
  }

  const cached = cache.get(uri);
  if (cached?.version === version) return cached.promise;

  const entry: CacheEntry = {
    version,
    promise: enqueue(() => draw(uri, type, version)),
  };
  cache.set(uri, entry);
  entry.thumbnail = await entry.promise;
  return entry.thumbnail;
}

/** The result of an earlier `loadThumbnail`; undefined when there is none yet. */
export function peekThumbnail({ uri }: Document): Thumbnail | null | undefined {
  return uri ? cache.get(uri)?.thumbnail : null;
}

/** Call when a document is deleted for good. */
export async function removeThumbnail(uri: string): Promise<void> {
  const directory = directoryFor(uri);
  if (await RNFS.exists(directory)) await RNFS.unlink(directory);
}
