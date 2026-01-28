import {
  errorCodes,
  isErrorWithCode,
  keepLocalCopy,
  pick,
  types,
} from '@react-native-documents/picker';
import { useLibrary } from '../context/LibraryContext';
import * as LibraryRepository from '../services/LibraryRepository';
import { DocumentType, LibraryFile } from '../types';
import { createId } from '../utils/id';

const PICKABLE_TYPES = [
  types.pdf,
  types.docx,
  types.plainText,
  'application/epub+zip',
];

const THUMBNAILS: Record<DocumentType, string> = {
  PDF: '📄',
  DOCX: '📝',
  EPUB: '📖',
  TXT: '📃',
};

export function resolveDocumentType(name: string, mime: string): DocumentType {
  const extension = name.split('.').pop()?.toLowerCase();
  if (extension === 'pdf' || mime.includes('pdf')) return 'PDF';
  if (extension === 'epub' || mime.includes('epub')) return 'EPUB';
  if (extension === 'docx' || /wordprocessingml|msword/.test(mime)) {
    return 'DOCX';
  }
  return 'TXT';
}

/** The user's chosen document, or null when they cancel. */
async function pickDocument() {
  try {
    const [document] = await pick({
      type: PICKABLE_TYPES,
      allowMultiSelection: false,
    });
    return document;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === errorCodes.OPERATION_CANCELED) {
      return null;
    }
    throw e;
  }
}

/** Adds documents to the library. Both functions resolve to the new library entry. */
export function useLibraryImport() {
  const { addFile, files } = useLibrary();

  const addDocument = (
    name: string,
    type: DocumentType,
    uri: string,
  ): LibraryFile => {
    const file: LibraryFile = {
      id: createId(),
      name,
      type,
      thumbnail: THUMBNAILS[type],
      dateAdded: `#${files.length + 1}`,
      progress: 0,
      bookmarks: [],
      uri,
    };
    addFile(file);
    return file;
  };

  const importDocument = async (): Promise<LibraryFile | null> => {
    const picked = await pickDocument();
    if (!picked) return null;

    const fileName = picked.name ?? 'document';
    // Android hands out content:// URIs, which must be resolved to a real file first.
    const [copy] = await keepLocalCopy({
      files: [{ uri: picked.uri, fileName }],
      destination: 'cachesDirectory',
    });
    const uri = await LibraryRepository.importFile(
      copy.status === 'success' ? copy.localUri : picked.uri,
      fileName,
    );
    return addDocument(
      picked.name?.replace(/\.[^.]+$/, '') ?? 'Untitled',
      resolveDocumentType(fileName, picked.type ?? ''),
      uri,
    );
  };

  const importText = async (
    title: string,
    content: string,
  ): Promise<LibraryFile> =>
    addDocument(title, 'TXT', await LibraryRepository.importText(content));

  return { importDocument, importText };
}
