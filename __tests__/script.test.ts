import { DEFAULT_AUTO_SKIP } from '../src/config/readerSettings';
import { splitIntoLines } from '../src/components/SpokenText';
import { findMatches } from '../src/hooks/useTextSearch';
import { snapSpeed } from '../src/screens/playback/SpeedSheet';
import {
  resolveJump,
  sentenceIndexAt,
  sentenceSpan,
} from '../src/services/tts/script';
import { segmentText } from '../src/services/tts/TextSegmenter';

const text =
  'Dr. Smith arrived. He sat down [1].\n\nCHAPTER TWO\n\nIt was "late". See https://a.b now!';
const sentences = segmentText(text, DEFAULT_AUTO_SKIP);
const script = { text, sentences };

describe('segmentText', () => {
  it('splits sentences, skipping headings and unspoken fragments', () => {
    expect(sentences.map(s => s.ttsText)).toEqual([
      'Dr. Smith arrived.',
      'He sat down .',
      'It was "late".',
      'See now!',
    ]);
  });

  it('reports offsets into the original text', () => {
    for (const s of sentences) {
      expect(text.slice(s.charStart, s.charEnd)).toBe(s.text);
    }
  });

  it('chunks long sentences without gaps', () => {
    const long = `${'some words here, '.repeat(60)}end.`;
    const chunks = segmentText(long, DEFAULT_AUTO_SKIP);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map(c => c.text).join('')).toBe(long);
    expect(chunks.map(c => c.index)).toEqual(chunks.map((_, i) => i));
  });
});

describe('positions', () => {
  it('finds a sentence from its own start fraction', () => {
    sentences.forEach((_, i) => {
      expect(sentenceIndexAt(script, sentenceSpan(script, i).start)).toBe(i);
    });
  });

  it('clamps to the ends of the document', () => {
    expect(sentenceIndexAt(script, 0)).toBe(0);
    expect(sentenceIndexAt(script, 1)).toBe(sentences.length - 1);
  });

  it.each([
    ['within a sentence', 1, 500, 2000, { index: 1, positionMs: 2500 }],
    ['forward', 0, 3000, 10_000, { index: 2, positionMs: 3000 }],
    ['backward', 2, 1000, -10_000, { index: 0, positionMs: 1000 }],
    ['before the start', 0, 1000, -10_000, { index: 0, positionMs: 0 }],
    ['past the end', 3, 1000, 10_000, { index: 3, positionMs: 5000 }],
  ])('jumps %s', (_name, index, positionMs, delta, expected) => {
    expect(resolveJump(4, () => 5000, { index, positionMs }, delta)).toEqual(
      expected,
    );
  });
});

it('lays sentences out in lines, losing no text', () => {
  const lines = splitIntoLines(script);
  const rebuilt = lines
    .map(line => line.map(p => (typeof p === 'string' ? p : p.text)).join(''))
    .join('\n');
  expect(rebuilt).toBe(text);
});

it('searches literally and ignores case', () => {
  expect(findMatches('A.b a.B axb', 'a.b')).toEqual([
    { start: 0, end: 3 },
    { start: 4, end: 7 },
  ]);
  expect(findMatches('abc', '  ')).toEqual([]);
});

it('snaps speeds to the step and the allowed range', () => {
  expect(snapSpeed(1.04, 0.05)).toBe(1.05);
  expect(snapSpeed(1.26, 0.1)).toBe(1.3);
  expect(snapSpeed(5, 0.1)).toBe(2);
  expect(snapSpeed(0, 0.1)).toBe(0.5);
});
