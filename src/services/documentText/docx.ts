import { decodeEntities, tidyWhitespace } from '../../utils/markup';
import { Archive } from './archive';

export function extractDocxText(archive: Archive): string {
  const xml = archive.readText('word/document.xml');
  if (xml === null) {
    throw new Error('Invalid DOCX: word/document.xml not found');
  }

  const text = xml
    .replace(/<\/w:p>/gi, '\n\n')
    .replace(/<w:br[^>]*\/>/gi, '\n')
    .replace(/<w:tab\s*\/>/gi, ' ')
    .replace(/<[^>]+>/g, '');

  return tidyWhitespace(decodeEntities(text));
}
