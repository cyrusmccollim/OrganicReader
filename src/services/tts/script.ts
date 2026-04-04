import { clamp } from '../../utils/clamp';
import { Sentence } from './TextSegmenter';

/** A document prepared for speech. */
export interface Script {
  text: string;
  sentences: Sentence[];
}

export const EMPTY_SCRIPT: Script = { text: '', sentences: [] };

/** Where a sentence begins and ends, as fractions (0–1) of the document. */
export function sentenceSpan({ text, sentences }: Script, index: number) {
  const next = sentences[index + 1];
  return {
    start: sentences[index].charStart / text.length,
    end: (next?.charStart ?? sentences[index].charEnd) / text.length,
  };
}

/** The last sentence starting at or before `fraction` of the document. */
export function sentenceIndexAt(
  { text, sentences }: Script,
  fraction: number,
): number {
  // Half a character of slack, so that a sentence's own start fraction finds
  // that sentence despite floating-point rounding.
  const target = fraction * text.length + 0.5;
  const next = sentences.findIndex(({ charStart }) => charStart > target);
  return Math.max(0, (next === -1 ? sentences.length : next) - 1);
}

/** Moves `deltaMs` from a playback position, crossing sentences as needed. */
export function resolveJump(
  sentenceCount: number,
  durationOf: (index: number) => number,
  from: { index: number; positionMs: number },
  deltaMs: number,
): { index: number; positionMs: number } {
  let index = from.index;
  let positionMs = from.positionMs + deltaMs;
  while (positionMs < 0 && index > 0) {
    index--;
    positionMs += durationOf(index);
  }
  while (index < sentenceCount - 1 && positionMs >= durationOf(index)) {
    positionMs -= durationOf(index);
    index++;
  }
  return { index, positionMs: clamp(positionMs, 0, durationOf(index)) };
}
