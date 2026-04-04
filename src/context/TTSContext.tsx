import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { EmitterSubscription } from 'react-native';
import { ensureModel, deleteModel, isDownloadedAsync, listAll, cancelActiveDownload } from '../services/tts/ModelRegistry';
import { detectLanguage } from '../services/tts/LanguageDetector';
import { segmentText, Sentence } from '../services/tts/TextSegmenter';
import { SpeechQueue } from '../services/tts/SpeechQueue';
import { resolveJump, sentenceIndexAt } from '../services/tts/script';
import { SimpleAudio, onAudioProgress } from '../services/tts/SimpleAudio';
import { useReaderSettings } from './ReaderSettingsContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TTSModelEntry, findModel, modelKey, ALL_MODELS } from '../config/ttsModels';

const LAST_VOICE_KEY = 'tts_last_voice';

export type TTSState =
  | 'idle'
  | 'downloading'
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'seeking'
  | 'error';

/** A new object for every sentence, and for every jump within one. */
interface SentenceTiming {
  durationMs: number;
}

interface TTSContextType {
  ttsState: TTSState;
  errorMessage: string | null;
  downloadProgress: number;
  downloadLanguage: string | null;
  sentences: Sentence[];
  activeSentenceIndex: number;
  activeSentenceTiming: SentenceTiming | null;
  progressFraction: number;
  totalEstimatedMs: number;
  totalChars: number;
  downloadedModels: TTSModelEntry[];
  activeModelEntry: TTSModelEntry | null;
  initTTS: (rawText: string) => void;
  play: () => Promise<void>;
  pause: () => Promise<void>;
  stop: () => void;
  seekToFraction: (f: number) => Promise<void>;
  seekToSentence: (index: number) => void;
  jumpSeconds: (delta: number) => void;
  setSpeed: (speed: number) => Promise<void>;
  setVoice: (entry: TTSModelEntry) => void;
  cancelDownload: () => void;
  deleteDownloadedModel: (entry: TTSModelEntry) => Promise<void>;
}

const TTSContext = createContext<TTSContextType>(null!);

export function TTSProvider({ children }: { children: React.ReactNode }) {
  const { autoSkip } = useReaderSettings();

  const [ttsState, setTtsState] = useState<TTSState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadLanguage, setDownloadLanguage] = useState<string | null>(null);
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [activeSentenceIndex, setActiveSentenceIndex] = useState(0);
  const [activeSentenceTiming, setActiveSentenceTiming] = useState<SentenceTiming | null>(null);
  const [progressFraction, setProgressFraction] = useState(0);
  const [totalEstimatedMs, setTotalEstimatedMs] = useState(0);
  const [totalChars, setTotalChars] = useState(0);
  const [downloadedModels, setDownloadedModels] = useState<TTSModelEntry[]>([]);
  const [activeModelEntry, setActiveModelEntry] = useState<TTSModelEntry | null>(null);

  const rawTextRef = useRef<string>('');
  const overrideEntryRef = useRef<TTSModelEntry | null>(null);
  const queueRef = useRef<SpeechQueue | null>(null);
  const durationsRef = useRef(new Map<number, number>());
  const sentencesRef = useRef<Sentence[]>([]);
  const totalCharsRef = useRef(1);
  const msPerCharRef = useRef(0);
  const modelReadyRef = useRef(false);

  // Position within CURRENT audio segment (ms), updated by AudioProgress events.
  // NOT state -- no re-renders.
  const positionWithinFileRef = useRef(0);

  const progressSubRef = useRef<EmitterSubscription | null>(null);

  const refreshDownloadedModels = useCallback(async () => {
    const all = listAll();
    const checked = await Promise.all(all.map(m => isDownloadedAsync(m)));
    setDownloadedModels(all.filter((_, i) => checked[i]));
  }, []);

  useEffect(() => {
    refreshDownloadedModels();
    AsyncStorage.getItem(LAST_VOICE_KEY).then(key => {
      if (!key) return;
      const entry = ALL_MODELS.find(m => modelKey(m) === key);
      if (entry) overrideEntryRef.current = entry;
    });
  }, [refreshDownloadedModels]);

  // Subscribe to AudioProgress -- ONLY update positionWithinFileRef (no setState = no re-renders)
  useEffect(() => {
    progressSubRef.current?.remove();
    progressSubRef.current = onAudioProgress((posMs) => {
      positionWithinFileRef.current = posMs;
    });
    return () => {
      progressSubRef.current?.remove();
      progressSubRef.current = null;
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    queueRef.current?.dispose();
    queueRef.current = null;
    positionWithinFileRef.current = 0;
  }, []);

  const handleSentenceStart = useCallback((index: number, durationMs: number, positionMs: number) => {
    const { charStart, ttsText } = sentencesRef.current[index];
    durationsRef.current.set(index, durationMs);
    positionWithinFileRef.current = positionMs;
    setActiveSentenceTiming({ durationMs });
    setActiveSentenceIndex(index);
    setProgressFraction(charStart / totalCharsRef.current);

    // The first sentence sets the pace, so the total doesn't jump around
    if (msPerCharRef.current === 0) {
      msPerCharRef.current = durationMs / ttsText.length;
      const ttsLength = sentencesRef.current.reduce((sum, s) => sum + s.ttsText.length, 0);
      setTotalEstimatedMs(Math.round(msPerCharRef.current * ttsLength));
    }

    setTtsState('playing');
  }, []);

  const initTTS = useCallback(async (rawText: string) => {
    if (!rawText.trim()) return;

    rawTextRef.current = rawText;
    stopSpeaking();
    modelReadyRef.current = false;
    setErrorMessage(null);

    durationsRef.current.clear();
    msPerCharRef.current = 0;
    setTotalEstimatedMs(0);
    setActiveSentenceIndex(0);
    setActiveSentenceTiming(null);
    setProgressFraction(0);

    const detectedLang = detectLanguage(rawText);
    const entry = overrideEntryRef.current ?? findModel(detectedLang);
    setActiveModelEntry(entry);

    const segs = segmentText(rawText, autoSkip);
    setSentences(segs);
    sentencesRef.current = segs;
    const chars = rawText.length || 1;
    totalCharsRef.current = chars;
    setTotalChars(chars);

    if (segs.length === 0) { setTtsState('idle'); return; }

    try {
      await SimpleAudio.stop();
      const alreadyDownloaded = await isDownloadedAsync(entry);
      if (!alreadyDownloaded) {
        setTtsState('downloading');
        setDownloadLanguage(entry.voiceLabel);
        setDownloadProgress(0);
      } else {
        setTtsState('loading');
      }

      const model = await ensureModel(entry, (f) => {
        if (!alreadyDownloaded) setDownloadProgress(f);
      });
      setActiveModelEntry(model.entry);
      await refreshDownloadedModels();
    } catch (err: any) {
      const msg = err?.message?.includes('cancelled')
        ? 'Download cancelled'
        : `Voice download failed: ${err?.message ?? 'unknown error'}`;
      console.warn('TTS model init failed:', err);
      setErrorMessage(msg);
      setTtsState('error');
      return;
    }

    setDownloadLanguage(null);
    modelReadyRef.current = true;
    setTtsState('ready');
  }, [autoSkip, stopSpeaking, refreshDownloadedModels]);

  const speakFrom = useCallback((index: number) => {
    stopSpeaking();
    queueRef.current = new SpeechQueue(sentencesRef.current, index, {
      onSentenceStart: handleSentenceStart,
      onFinished: () => {
        stopSpeaking();
        setActiveSentenceIndex(0);
        setTtsState('ready');
      },
      onError: (err) => {
        console.warn('Speech failed:', err);
        stopSpeaking();
        setErrorMessage(`Playback failed: ${err.message}`);
        setTtsState('error');
      },
    });
  }, [stopSpeaking, handleSentenceStart]);

  const play = useCallback(async () => {
    if (ttsState === 'downloading' || ttsState === 'loading') return;

    // Retry init on error or idle (e.g. after failed Melo init)
    if ((ttsState === 'idle' || ttsState === 'error') && rawTextRef.current) {
      initTTS(rawTextRef.current);
      return;
    }

    if (ttsState === 'ready' || !queueRef.current) {
      speakFrom(activeSentenceIndex);
      return;
    }

    setTtsState('playing');
    queueRef.current.resume();
  }, [ttsState, activeSentenceIndex, speakFrom, initTTS]);

  const pause = useCallback(async () => {
    queueRef.current?.pause();
    setTtsState('paused');
  }, []);

  const stop = useCallback(() => {
    stopSpeaking();
    setTtsState(modelReadyRef.current ? 'ready' : 'idle');
    setActiveSentenceIndex(0);
    setActiveSentenceTiming(null);
    setProgressFraction(0);
  }, [stopSpeaking]);

  const seekToSentence = useCallback((index: number) => {
    const sents = sentencesRef.current;
    if (index < 0 || index >= sents.length) return;

    // Update UI immediately regardless of seek path.
    setActiveSentenceIndex(index);
    setProgressFraction(sents[index].charStart / totalCharsRef.current);

    // Fast path: already synthesized — plays instantly.
    if (queueRef.current?.seekTo(index)) return;

    setTtsState('seeking');
    speakFrom(index);
  }, [speakFrom]);

  const seekToFraction = useCallback(async (f: number) => {
    seekToSentence(sentenceIndexAt({ text: rawTextRef.current, sentences: sentencesRef.current }, f));
  }, [seekToSentence]);

  const jumpSeconds = useCallback((delta: number) => {
    if (!queueRef.current) return;
    const sents = sentencesRef.current;
    const target = resolveJump(
      sents.length,
      i => durationsRef.current.get(i) ?? msPerCharRef.current * sents[i].ttsText.length,
      { index: activeSentenceIndex, positionMs: positionWithinFileRef.current },
      delta * 1000,
    );
    if (queueRef.current.seekTo(target.index, target.positionMs)) return;
    setTtsState('seeking');
    speakFrom(target.index);
  }, [activeSentenceIndex, speakFrom]);

  const setSpeed = useCallback(async (speed: number) => {
    await SimpleAudio.setRate(speed);
  }, []);

  const setVoice = useCallback((entry: TTSModelEntry) => {
    overrideEntryRef.current = entry;
    AsyncStorage.setItem(LAST_VOICE_KEY, modelKey(entry)).catch(() => {});
    if (rawTextRef.current) initTTS(rawTextRef.current);
  }, [initTTS]);

  const cancelDownload = useCallback(() => {
    cancelActiveDownload();
    setTtsState(modelReadyRef.current ? 'ready' : 'idle');
    setDownloadLanguage(null);
    setDownloadProgress(0);
  }, []);

  const deleteDownloadedModel = useCallback(async (entry: TTSModelEntry) => {
    await deleteModel(entry);
    refreshDownloadedModels();
  }, [refreshDownloadedModels]);

  const initTTSRef = useRef(initTTS);
  initTTSRef.current = initTTS;

  return (
    <TTSContext.Provider value={{
      ttsState, errorMessage, downloadProgress, downloadLanguage,
      sentences, activeSentenceIndex, activeSentenceTiming,
      progressFraction, totalEstimatedMs, totalChars,
      downloadedModels, activeModelEntry,
      initTTS: (text) => initTTSRef.current(text),
      play, pause, stop, seekToFraction, seekToSentence, jumpSeconds,
      setSpeed, setVoice, cancelDownload, deleteDownloadedModel,
    }}>
      {children}
    </TTSContext.Provider>
  );
}

export function useTTS() {
  return useContext(TTSContext);
}
