import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ALL_MODELS,
  TTSModelEntry,
  findModel,
  modelKey,
  speaks,
} from '../config/ttsModels';
import { StorageKeys } from '../services/StorageKeys';
import { detectLanguage } from '../services/tts/LanguageDetector';
import {
  cancelActiveDownload,
  ensureModel,
  listDownloadedModels,
  removeUnusedFiles,
} from '../services/tts/ModelRegistry';
import {
  EMPTY_SCRIPT,
  Script,
  resolveJump,
  sentenceIndexAt,
  sentenceSpan,
} from '../services/tts/script';
import { SimpleAudio, onAudioProgress } from '../services/tts/SimpleAudio';
import { SpeechQueue } from '../services/tts/SpeechQueue';
import { segmentText } from '../services/tts/TextSegmenter';
import { Narrator } from '../services/tts/TTSEngine';
import { useReaderSettings } from './ReaderSettingsContext';

export type TTSStatus =
  | { kind: 'idle' } // no voice loaded
  | { kind: 'downloading'; voiceLabel: string; fraction: number }
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'buffering' } // waiting for the first clip after play or seek
  | { kind: 'playing' }
  | { kind: 'paused' }
  | { kind: 'finished' }
  | { kind: 'error'; message: string };

/** The sentence being spoken. A new object each time the position jumps. */
export interface Cursor {
  index: number;
  /** Where in the sentence playback was when this cursor was created. */
  positionMs: number;
  /** Null until the sentence has been synthesized. */
  durationMs: number | null;
}

interface TTSContextType {
  status: TTSStatus;
  script: Script;
  cursor: Cursor | null;
  /** Reading position (0–1), or null when nothing has been played yet. */
  position: number | null;
  /** Estimated length of the whole document at 1× speed; 0 until known. */
  totalMs: number;
  /** Who reads the open document, and in which language. */
  narrator: Narrator | null;
  downloadedVoices: TTSModelEntry[];
  /**
   * Identity is stable, so it is safe as an effect dependency. That matters: an
   * effect re-running it on every render would restart the model download.
   */
  openDocument: (text: string) => void;
  closeDocument: () => void;
  /** Resumes, or starts from `startFraction` if nothing has been played yet. */
  play: (startFraction: number) => void;
  pause: () => void;
  seekToFraction: (fraction: number) => void;
  seekToSentence: (index: number) => void;
  jumpSeconds: (seconds: number) => void;
  /**
   * Changes the preferred voice, and reads the open document with it. Pass
   * `langCode` to correct the document's detected language.
   */
  setVoice: (voice: TTSModelEntry, langCode?: string) => void;
  cancelDownload: () => void;
  dismissError: () => void;
}

const TTSContext = createContext<TTSContextType>(null!);

export function TTSProvider({ children }: { children: React.ReactNode }) {
  const {
    autoSkip,
    player: { playbackSpeed },
  } = useReaderSettings();

  const [status, setStatus] = useState<TTSStatus>({ kind: 'idle' });
  const [script, setScript] = useState(EMPTY_SCRIPT);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const [msPerChar, setMsPerChar] = useState(0);
  const [narrator, setNarrator] = useState<Narrator | null>(null);
  const [downloadedVoices, setDownloadedVoices] = useState<TTSModelEntry[]>([]);

  const queueRef = useRef<SpeechQueue | null>(null);
  const voiceReadyRef = useRef(false);
  /** Bumped whenever a pending openDocument becomes irrelevant. */
  const sessionRef = useRef(0);
  const preferredVoiceRef = useRef<TTSModelEntry | null>(null);
  /** Updated ~10×/s, so deliberately not state. */
  const positionMsRef = useRef(0);
  const durationsRef = useRef(new Map<number, number>());

  // Settings changes apply from the next document, not mid-sentence.
  const autoSkipRef = useRef(autoSkip);
  autoSkipRef.current = autoSkip;

  const refreshDownloadedVoices = useCallback(() => {
    listDownloadedModels()
      .then(setDownloadedVoices)
      .catch(e => console.warn('Listing voices failed:', e));
  }, []);

  useEffect(() => {
    refreshDownloadedVoices();
    removeUnusedFiles().catch(e =>
      console.warn('Removing unused voices failed:', e),
    );
    AsyncStorage.getItem(StorageKeys.LAST_VOICE)
      .then(key => {
        preferredVoiceRef.current ??=
          ALL_MODELS.find(model => modelKey(model) === key) ?? null;
      })
      .catch(e => console.warn('Loading the last voice failed:', e));

    const subscription = onAudioProgress(positionMs => {
      positionMsRef.current = positionMs;
    });
    return () => subscription.remove();
  }, [refreshDownloadedVoices]);

  useEffect(() => {
    SimpleAudio.setRate(playbackSpeed).catch(e =>
      console.warn('Setting playback speed failed:', e),
    );
  }, [playbackSpeed]);

  const stopSpeaking = useCallback(() => {
    queueRef.current?.dispose();
    queueRef.current = null;
  }, []);

  const reset = useCallback(() => {
    sessionRef.current++;
    voiceReadyRef.current = false;
    stopSpeaking();
    durationsRef.current.clear();
    setScript(EMPTY_SCRIPT);
    setCursor(null);
    setMsPerChar(0);
    setStatus({ kind: 'idle' });
  }, [stopSpeaking]);

  const prepare = useCallback(
    async (text: string, newNarrator: Narrator) => {
      reset();
      const session = sessionRef.current;
      const isCurrent = () => session === sessionRef.current;

      const sentences = segmentText(text, autoSkipRef.current);
      setScript({ text, sentences });
      setNarrator(newNarrator);
      if (sentences.length === 0) return;

      setStatus({ kind: 'loading' });
      try {
        await ensureModel(newNarrator.voice, fraction => {
          if (!isCurrent()) return;
          setStatus({
            kind: 'downloading',
            voiceLabel: newNarrator.voice.voiceLabel,
            fraction,
          });
        });
        refreshDownloadedVoices();
        if (!isCurrent()) return;
        voiceReadyRef.current = true;
        setStatus({ kind: 'ready' });
      } catch (e) {
        if (!isCurrent()) return;
        const reason = e instanceof Error ? e.message : 'unknown error';
        setStatus({
          kind: 'error',
          message: `Voice download failed: ${reason}`,
        });
      }
    },
    [reset, refreshDownloadedVoices],
  );

  const openDocument = useCallback(
    (text: string) => {
      const detected = detectLanguage(text);
      const preferred = preferredVoiceRef.current;
      const voice =
        preferred && speaks(preferred, detected)
          ? preferred
          : findModel(detected);
      prepare(text, {
        voice,
        langCode: speaks(voice, detected) ? detected : 'en',
      });
    },
    [prepare],
  );

  const speakFrom = useCallback(
    (index: number) => {
      if (!narrator) return;
      stopSpeaking();
      positionMsRef.current = 0;
      setCursor({ index, positionMs: 0, durationMs: null });
      setStatus({ kind: 'buffering' });

      queueRef.current = new SpeechQueue(script.sentences, index, narrator, {
        onSentenceStart: (sentenceIndex, durationMs, positionMs) => {
          durationsRef.current.set(sentenceIndex, durationMs);
          positionMsRef.current = positionMs;
          setCursor({ index: sentenceIndex, positionMs, durationMs });
          setStatus({ kind: 'playing' });
          // The first clip sets the pace for all estimates, so the displayed
          // total doesn't wobble from sentence to sentence.
          setMsPerChar(
            known =>
              known ||
              durationMs / script.sentences[sentenceIndex].ttsText.length,
          );
        },
        onFinished: () => {
          stopSpeaking();
          setCursor(null);
          setStatus({ kind: 'finished' });
        },
        onError: error => {
          console.warn('Speech failed:', error);
          stopSpeaking();
          setStatus({
            kind: 'error',
            message: `Playback failed: ${error.message}`,
          });
        },
      });
    },
    [script, narrator, stopSpeaking],
  );

  const seekToSentence = useCallback(
    (index: number) => {
      if (!voiceReadyRef.current) return;
      if (!queueRef.current?.seekTo(index)) speakFrom(index);
    },
    [speakFrom],
  );

  const seekToFraction = useCallback(
    (fraction: number) => seekToSentence(sentenceIndexAt(script, fraction)),
    [script, seekToSentence],
  );

  const play = (startFraction: number) => {
    switch (status.kind) {
      case 'idle':
      case 'error':
        // The voice never loaded; try again.
        if (narrator && script.text) prepare(script.text, narrator);
        break;
      case 'paused':
        // Status first: resuming after the last clip finishes immediately.
        setStatus({ kind: 'playing' });
        queueRef.current?.resume();
        break;
      case 'ready':
      case 'finished':
        speakFrom(
          cursor?.index ??
            sentenceIndexAt(script, startFraction < 1 ? startFraction : 0),
        );
        break;
    }
  };

  const pause = () => {
    queueRef.current?.pause();
    setStatus({ kind: 'paused' });
  };

  const jumpSeconds = (seconds: number) => {
    if (!cursor) return;
    const { sentences } = script;
    const target = resolveJump(
      sentences.length,
      i =>
        durationsRef.current.get(i) ?? msPerChar * sentences[i].ttsText.length,
      { index: cursor.index, positionMs: positionMsRef.current },
      seconds * 1000,
    );
    if (!queueRef.current?.seekTo(target.index, target.positionMs)) {
      speakFrom(target.index);
    }
  };

  const setVoice = (voice: TTSModelEntry, langCode?: string) => {
    preferredVoiceRef.current = voice;
    AsyncStorage.setItem(StorageKeys.LAST_VOICE, modelKey(voice)).catch(e =>
      console.warn('Saving the last voice failed:', e),
    );
    if (!script.text) return;
    const language =
      [langCode, narrator?.langCode].find(
        code => code && speaks(voice, code),
      ) ?? voice.langCodes[0];
    prepare(script.text, { voice, langCode: language });
  };

  const cancelDownload = () => {
    sessionRef.current++;
    cancelActiveDownload();
    setStatus({ kind: 'idle' });
  };

  const dismissError = () =>
    setStatus({ kind: voiceReadyRef.current ? 'ready' : 'idle' });

  const ttsLength = useMemo(
    () => script.sentences.reduce((sum, s) => sum + s.ttsText.length, 0),
    [script],
  );

  let position: number | null = null;
  if (cursor) position = sentenceSpan(script, cursor.index).start;
  else if (status.kind === 'finished') position = 1;

  return (
    <TTSContext.Provider
      value={{
        status,
        script,
        cursor,
        position,
        totalMs: Math.round(msPerChar * ttsLength),
        narrator,
        downloadedVoices,
        openDocument,
        closeDocument: reset,
        play,
        pause,
        seekToFraction,
        seekToSentence,
        jumpSeconds,
        setVoice,
        cancelDownload,
        dismissError,
      }}
    >
      {children}
    </TTSContext.Provider>
  );
}

export function useTTS() {
  return useContext(TTSContext);
}
