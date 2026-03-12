import { AutoSkipSettings } from '../../config/readerSettings';

export interface Sentence {
  index: number;
  text: string; // slice of the document text -- shown to user
  ttsText: string; // auto-skip processed version -- fed to TTS engine
  charStart: number;
  charEnd: number;
}

// Abbreviations we do NOT want to split on
const ABBREV = /\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|[A-Z])\.\s*$/;

interface RawSentence {
  text: string;
  start: number;
  end: number;
}

/**
 * Split a single paragraph of text into sentences, tracking absolute positions
 * within the full document (via globalStart offset).
 */
function splitParagraph(text: string, globalStart: number): RawSentence[] {
  const results: RawSentence[] = [];
  let last = 0;
  const takeUntil = (end: number) => {
    const sentence = text.slice(last, end).trim();
    if (!sentence) return;
    const start = globalStart + text.indexOf(sentence, last);
    results.push({ text: sentence, start, end: start + sentence.length });
  };

  for (const match of text.matchAll(/([.!?]+)(\s+)(?=[A-Z"'])/g)) {
    const punctuationEnd = match.index + match[1].length;
    if (ABBREV.test(text.slice(last, punctuationEnd))) continue;
    takeUntil(punctuationEnd);
    last = punctuationEnd + 1;
  }
  takeUntil(text.length);

  return results;
}

/**
 * Split the full text into sentences.
 * Paragraph breaks (2+ consecutive newlines) act as hard boundaries so
 * sentences never span across paragraphs.
 */
function splitSentences(documentText: string): RawSentence[] {
  const results: RawSentence[] = [];
  const paraBreakRe = /\n{2,}/g;
  let segStart = 0;

  for (const m of documentText.matchAll(paraBreakRe)) {
    const paraText = documentText.slice(segStart, m.index);
    if (paraText.trim()) {
      results.push(...splitParagraph(paraText, segStart));
    }
    segStart = m.index + m[0].length;
  }

  const remaining = documentText.slice(segStart);
  if (remaining.trim()) {
    results.push(...splitParagraph(remaining, segStart));
  }

  return results;
}

function applyAutoSkip(text: string, settings: AutoSkipSettings): string {
  let t = text;
  if (settings.citations) {
    t = t.replace(/\[\d+(?:,\s*\d+)*\]/g, '');
    t = t.replace(/\([\w\s,&.]+\d{4}[a-z]?\)/g, '');
  }
  if (settings.urls) {
    t = t.replace(/https?:\/\/\S+/g, '');
    t = t.replace(/www\.\S+/g, '');
  }
  if (settings.parentheses) {
    t = t.replace(/\([^)]{0,200}\)/g, '');
  }
  if (settings.brackets) {
    t = t.replace(/\[[^\]]{0,200}\]/g, '');
  }
  if (settings.braces) {
    t = t.replace(/\{[^}]{0,200}\}/g, '');
  }
  return t.replace(/\s{2,}/g, ' ').trim();
}

function shouldSkipSentence(text: string, settings: AutoSkipSettings): boolean {
  if (text.length < 3) return true;

  if (settings.headers) {
    const trimmed = text.trim();
    if (
      trimmed.length < 80 &&
      trimmed === trimmed.toUpperCase() &&
      /[A-Z]/.test(trimmed)
    ) {
      return true;
    }
  }

  if (settings.footers) {
    if (/^\d+$/.test(text.trim())) return true;
  }

  return false;
}

function splitLongSentence(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];
  const re = /([,;:])(\s+)/g;
  const parts: string[] = [];
  let last = 0;
  for (const match of text.matchAll(re)) {
    const end = match.index + match[0].length;
    const chunk = text.slice(last, end).trim();
    if (chunk.length > 0) parts.push(chunk);
    last = end;
  }
  const remainder = text.slice(last).trim();
  if (remainder.length > 0) parts.push(remainder);
  return parts.length > 1 ? parts : [text];
}

/**
 * Splits a document (as returned by loadDocumentText) into speakable sentences.
 * charStart/charEnd index into `documentText`.
 */
export function segmentText(
  documentText: string,
  autoSkip: AutoSkipSettings,
): Sentence[] {
  const sentences: Sentence[] = [];
  const add = (ttsText: string, charStart: number, charEnd: number) =>
    sentences.push({
      index: sentences.length,
      text: documentText.slice(charStart, charEnd),
      ttsText,
      charStart,
      charEnd,
    });

  for (const { text, start, end } of splitSentences(documentText)) {
    const ttsText = applyAutoSkip(text, autoSkip);
    if (shouldSkipSentence(ttsText, autoSkip)) continue;

    // Auto-skip may have removed characters, so chunk boundaries within a long
    // sentence are mapped back to the document proportionally.
    const chunks = splitLongSentence(ttsText, 400);
    let chunkStart = start;
    chunks.forEach((chunk, i) => {
      const length = Math.round(
        (end - start) * (chunk.length / ttsText.length),
      );
      const chunkEnd =
        i === chunks.length - 1 ? end : Math.min(chunkStart + length, end);
      add(chunk, chunkStart, chunkEnd);
      chunkStart = chunkEnd;
    });
  }

  return sentences;
}
