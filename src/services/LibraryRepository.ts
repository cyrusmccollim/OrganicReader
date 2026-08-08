/** Local storage for the document library: metadata in AsyncStorage, contents on disk. */
import RNFS from 'react-native-fs';
import { DeletedFile, LibraryFile } from '../types';
import { dayKey } from '../utils/formatDate';
import { pathToUri, uriToPath } from '../utils/fileUri';
import { loadJson, saveJson } from './jsonStore';
import { StorageKeys } from './StorageKeys';
import { removeThumbnail } from './thumbnails';

export interface Library {
  files: LibraryFile[];
  deletedFiles: DeletedFile[];
  /** Every day anything was read, as day keys. */
  readingDays: string[];
}

const DOCS_DIR = `${RNFS.DocumentDirectoryPath}/OrganicReader/documents`;

async function newDocumentPath(extension: string): Promise<string> {
  await RNFS.mkdir(DOCS_DIR); // no-op when it already exists
  return `${DOCS_DIR}/${Date.now()}.${extension}`;
}

/** Copies a picked cache file into permanent app storage and returns its URI. */
export async function importFile(
  cacheUri: string,
  originalName: string,
): Promise<string> {
  const path = await newDocumentPath(originalName.split('.').pop() ?? 'bin');
  await RNFS.copyFile(uriToPath(cacheUri), path);
  return pathToUri(path);
}

/** Saves text as a new document and returns its URI. */
export async function importText(content: string): Promise<string> {
  const path = await newDocumentPath('txt');
  await RNFS.writeFile(path, content, 'utf8');
  return pathToUri(path);
}

/** Overwrites a plain-text document. */
export async function writeText(uri: string, content: string): Promise<void> {
  await RNFS.writeFile(uriToPath(uri), content, 'utf8');
}

/** Removes documents from disk. Already-missing files are ignored. */
export async function deleteFromDisk(files: LibraryFile[]): Promise<void> {
  await Promise.all(
    files.map(async ({ uri }) => {
      if (!uri) return;
      try {
        const path = uriToPath(uri);
        if (await RNFS.exists(path)) await RNFS.unlink(path);
        await removeThumbnail(uri);
      } catch (error) {
        console.warn('File deletion failed:', error);
      }
    }),
  );
}

/**
 * Stored absolute paths go stale if the app's data directory ever moves.
 * Documents always live in DOCS_DIR, so re-anchor them there.
 */
function reanchor<T extends LibraryFile>(file: T): T {
  if (!file.uri) return file;
  const name = file.uri.slice(file.uri.lastIndexOf('/') + 1);
  return { ...file, uri: pathToUri(`${DOCS_DIR}/${name}`) };
}

async function isOnDisk({ uri }: LibraryFile): Promise<boolean> {
  return !uri || RNFS.exists(uriToPath(uri));
}

/** A bug once saved libraries with every entry repeated. */
function withoutRepeats<T extends LibraryFile>(files: T[]): T[] {
  return [...new Map(files.map(file => [file.id, file])).values()];
}

export async function loadLibrary(): Promise<Library> {
  const [storedFiles, storedDeleted, storedDays] = await Promise.all([
    loadJson<LibraryFile[]>(StorageKeys.LIBRARY),
    loadJson<DeletedFile[]>(StorageKeys.DELETED_LIBRARY),
    loadJson<string[]>(StorageKeys.READING_DAYS),
  ]);

  const files = withoutRepeats(storedFiles ?? []).map(file => ({
    ...reanchor(file),
    // Early versions had no bookmarks, and stored a number like "#3" as the date.
    bookmarks: file.bookmarks ?? [],
    dateAdded: file.dateAdded?.startsWith('#') ? undefined : file.dateAdded,
  }));
  const present = await Promise.all(files.map(isOnDisk));

  return {
    files: files.filter((_, i) => present[i]),
    deletedFiles: withoutRepeats(storedDeleted ?? []).map(reanchor),
    // Until days were recorded, each file's last opening is all that is known.
    readingDays:
      storedDays ??
      files.flatMap(({ lastOpenedAt }) =>
        lastOpenedAt ? [dayKey(new Date(lastOpenedAt))] : [],
      ),
  };
}

export function saveLibrary({
  files,
  deletedFiles,
  readingDays,
}: Library): Promise<void> {
  return saveJson({
    [StorageKeys.LIBRARY]: files,
    [StorageKeys.DELETED_LIBRARY]: deletedFiles,
    [StorageKeys.READING_DAYS]: readingDays,
  });
}
