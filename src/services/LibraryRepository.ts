/** Local storage for the document library: metadata in AsyncStorage, contents on disk. */
import RNFS from 'react-native-fs';
import { DeletedFile, LibraryFile } from '../types';
import { pathToUri, uriToPath } from '../utils/fileUri';
import { loadJson, saveJson } from './jsonStore';
import { StorageKeys } from './StorageKeys';

export interface Library {
  files: LibraryFile[];
  deletedFiles: DeletedFile[];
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
      } catch (error) {
        console.warn('File deletion failed:', error);
      }
    }),
  );
}

/**
 * iOS moves the app container on every update, which invalidates stored
 * absolute paths. Documents always live in DOCS_DIR, so re-anchor them there.
 */
function reanchor<T extends LibraryFile>(file: T): T {
  if (!file.uri) return file;
  const name = file.uri.slice(file.uri.lastIndexOf('/') + 1);
  return { ...file, uri: pathToUri(`${DOCS_DIR}/${name}`) };
}

async function isOnDisk({ uri }: LibraryFile): Promise<boolean> {
  return !uri || RNFS.exists(uriToPath(uri));
}

export async function loadLibrary(): Promise<Library> {
  const [storedFiles, storedDeleted] = await Promise.all([
    loadJson<LibraryFile[]>(StorageKeys.LIBRARY),
    loadJson<DeletedFile[]>(StorageKeys.DELETED_LIBRARY),
  ]);

  const files = (storedFiles ?? []).map(file => ({
    ...reanchor(file),
    bookmarks: file.bookmarks ?? [], // absent in data from early versions
  }));
  const present = await Promise.all(files.map(isOnDisk));

  return {
    files: files.filter((_, i) => present[i]),
    deletedFiles: (storedDeleted ?? []).map(reanchor),
  };
}

export function saveLibrary({ files, deletedFiles }: Library): Promise<void> {
  return saveJson({
    [StorageKeys.LIBRARY]: files,
    [StorageKeys.DELETED_LIBRARY]: deletedFiles,
  });
}
