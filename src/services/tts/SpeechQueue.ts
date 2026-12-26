import { SimpleAudio, onAudioComplete, onAudioError } from './SimpleAudio';
import { Sentence } from './TextSegmenter';
import { Narrator, SpeechClip, deleteClip, synthesize } from './TTSEngine';

interface QueuedClip extends SpeechClip {
  sentenceIndex: number;
}

interface SpeechQueueListener {
  /** Also called when a seek moves within the sentence already playing. */
  onSentenceStart(index: number, durationMs: number, positionMs: number): void;
  onFinished(): void;
  onError(error: Error): void;
}

/** Clips to keep synthesized ahead of the one playing. */
const LOOKAHEAD = 3;

function toError(e: unknown): Error {
  return e instanceof Error ? e : new Error(String(e));
}

/**
 * Speaks sentences in order from `startIndex`, synthesizing ahead of playback.
 * Starts immediately on construction; dispose() when done or to jump elsewhere.
 */
export class SpeechQueue {
  private current: QueuedClip | null = null;
  private ready: QueuedClip[] = [];
  private paused = false;
  private disposed = false;
  private nextIndex: number;
  /** Set while synthesis is waiting for room in the queue. */
  private resumeSynthesis: (() => void) | null = null;

  private readonly subscriptions = [
    onAudioComplete(() => this.advance()),
    onAudioError(error => this.fail(error)),
  ];

  constructor(
    private readonly sentences: Sentence[],
    startIndex: number,
    private readonly narrator: Narrator,
    private readonly listener: SpeechQueueListener,
  ) {
    this.nextIndex = startIndex;
    this.synthesizeAhead();
  }

  pause() {
    this.paused = true;
    SimpleAudio.pause();
  }

  resume() {
    this.paused = false;
    if (this.current) {
      SimpleAudio.resume().catch(e => this.fail(e));
    } else {
      this.playNext();
    }
  }

  /**
   * Plays from a sentence that is already synthesized. Returns false when it
   * isn't, in which case the caller should start a new queue there.
   * `positionMs` only applies within the sentence currently playing.
   */
  seekTo(index: number, positionMs = 0): boolean {
    if (this.current?.sentenceIndex === index) {
      SimpleAudio.seekTo(positionMs).catch(e => this.fail(e));
      if (this.paused) this.resume();
      this.listener.onSentenceStart(index, this.current.durationMs, positionMs);
      return true;
    }

    const queuePosition = this.ready.findIndex(c => c.sentenceIndex === index);
    if (queuePosition === -1) return false;

    this.ready.splice(0, queuePosition).forEach(deleteClip);
    this.paused = false;
    SimpleAudio.stop();
    this.advance();
    return true;
  }

  dispose() {
    this.disposed = true;
    this.subscriptions.forEach(subscription => subscription.remove());
    this.resumeSynthesis?.();
    SimpleAudio.stop();
    this.ready.forEach(deleteClip);
    if (this.current) deleteClip(this.current);
  }

  private fail(e: unknown) {
    if (!this.disposed) this.listener.onError(toError(e));
  }

  /** Retires the current clip and moves on. */
  private advance() {
    if (this.current) deleteClip(this.current);
    this.current = null;
    this.playNext();
  }

  private playNext() {
    if (this.current || this.paused) return;

    const clip = this.ready.shift();
    if (!clip) {
      // Either everything has been spoken or synthesis is behind; in the
      // latter case it calls back here when the next clip is ready.
      if (this.nextIndex >= this.sentences.length) this.listener.onFinished();
      return;
    }

    this.current = clip;
    this.resumeSynthesis?.();
    this.listener.onSentenceStart(clip.sentenceIndex, clip.durationMs, 0);
    SimpleAudio.play(clip.path).catch(e => this.fail(e));
    if (this.ready.length > 0) SimpleAudio.preWarm(this.ready[0].path);
  }

  private async synthesizeAhead() {
    try {
      while (this.nextIndex < this.sentences.length) {
        if (this.ready.length >= LOOKAHEAD) {
          await new Promise<void>(resolve => {
            this.resumeSynthesis = resolve;
          });
          this.resumeSynthesis = null;
        }
        if (this.disposed) return;

        const clip = await synthesize(
          this.sentences[this.nextIndex].ttsText,
          this.narrator,
        );
        if (this.disposed) {
          deleteClip(clip);
          return;
        }
        this.ready.push({ ...clip, sentenceIndex: this.nextIndex });
        this.nextIndex++;
        this.playNext();
      }
    } catch (e) {
      this.fail(e);
    }
  }
}
