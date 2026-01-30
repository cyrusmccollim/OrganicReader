import RNFS from 'react-native-fs';
import { DocumentType, LibraryFile } from '../../types';
import { uriToPath } from '../../utils/fileUri';
import { normalizeLineEndings } from '../../utils/markup';
import { readArchive } from './archive';
import { extractDocxText } from './docx';
import { extractEpubText } from './epub';
import { extractPdfText } from './pdf';

const EXTRACTORS: Record<DocumentType, (path: string) => Promise<string>> = {
  TXT: path => RNFS.readFile(path, 'utf8'),
  PDF: extractPdfText,
  DOCX: async path => extractDocxText(await readArchive(path)),
  EPUB: async path => extractEpubText(await readArchive(path)),
};

/**
 * Plain text of any library document, with "\n" line endings.
 * Everything downstream (viewer, search, sentence offsets) indexes into this
 * exact string, so it is the only place text is normalized.
 */
export async function loadDocumentText(file: LibraryFile): Promise<string> {
  if (!file.uri) throw new Error('Import this file to read it');

  const text = normalizeLineEndings(
    await EXTRACTORS[file.type](uriToPath(file.uri)),
  );
  // An empty TXT is a valid document; the other formats always contain text.
  if (file.type !== 'TXT' && !text.trim()) {
    throw new Error(`No text found in ${file.type}`);
  }
  return text;
}
