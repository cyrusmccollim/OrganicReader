import { NativeModules } from 'react-native';
import { normalizeLineEndings, tidyWhitespace } from '../../utils/markup';

const ENDS_SENTENCE = /[.!?。？！'"）)]$/;
const STARTS_WITH_CAPITAL = /^[A-ZÀ-ÖØ-ÝА-ЯЁ]/;
const LIST_ITEM = /^(?:[-•◦▪▫○●]|\d+[.)])\s/;
/** A line shorter than this, followed by a capital, is probably a heading. */
const HEADING_MAX_LENGTH = 60;

function startsParagraph(line: string, previous: string): boolean {
  return (
    previous === '' ||
    ENDS_SENTENCE.test(previous) ||
    LIST_ITEM.test(line) ||
    LIST_ITEM.test(previous) ||
    (previous.length < HEADING_MAX_LENGTH && STARTS_WITH_CAPITAL.test(line))
  );
}

/** PDFs hard-wrap every visual line; rejoin the ones that belong to one paragraph. */
export function reflowPdfText(text: string): string {
  const output: string[] = [];
  let previous = '';

  for (const rawLine of normalizeLineEndings(text).split('\n')) {
    const line = rawLine.trim();
    if (line === '') {
      output.push('');
    } else if (startsParagraph(line, previous)) {
      output.push('', line);
    } else {
      output[output.length - 1] += ' ' + line;
    }
    previous = line;
  }

  return tidyWhitespace(output.join('\n'));
}

export async function extractPdfText(path: string): Promise<string> {
  const { PdfExtractor } = NativeModules;
  if (!PdfExtractor) {
    throw new Error(
      'PDF extraction not available.\n\n' +
        'Please rebuild the app:\n' +
        '- iOS: Run "npx pod-install && npm run ios"\n' +
        '- Android: Run "npm run android"',
    );
  }

  const text: string | null = await PdfExtractor.extractText(path);
  if (!text?.trim()) {
    throw new Error('No text found. PDF may be scanned (image-based).');
  }
  return reflowPdfText(text);
}
