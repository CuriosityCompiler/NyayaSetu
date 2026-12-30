'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLocale } from '@/lib/i18n';
import type { ChatResource } from '@/components/chat/ChatMessage';

export const LOCALE_SPEECH_MAP: Record<SupportedLocale, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  mr: 'mr-IN',
};

export type VoiceInputStatus =
  | 'idle'
  | 'requesting'
  | 'recording'
  | 'error'
  | 'unsupported';

export type VoicePlaybackState = 'idle' | 'speaking' | 'paused';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((event: Event) => void) | null;
  onaudiostart: ((event: Event) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((event: Event) => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function mapRecognitionErrorToKey(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'voice.error.permission';
    case 'no-speech':
      return 'voice.error.noSpeech';
    case 'audio-capture':
      return 'voice.error.noMic';
    case 'network':
      return 'voice.error.network';
    case 'language-not-supported':
      return 'voice.error.langUnsupported';
    default:
      return 'voice.error.generic';
  }
}

function joinTranscriptParts(base: string, addition: string): string {
  const cleanBase = base.trimEnd();
  const cleanAddition = addition.trim();
  if (!cleanBase) return cleanAddition;
  if (!cleanAddition) return cleanBase;
  return `${cleanBase} ${cleanAddition}`;
}

export interface UseVoiceInputOptions {
  locale: SupportedLocale;
  onTranscriptChange: (nextValue: string) => void;
  onBeforeStart?: () => void;
}

export function useVoiceInput({
  locale,
  onTranscriptChange,
  onBeforeStart,
}: UseVoiceInputOptions) {
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [status, setStatus] = useState<VoiceInputStatus>('idle');
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [interimText, setInterimText] = useState<string>('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const requestTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionTokenRef = useRef<number>(0);
  const baseTextRef = useRef<string>('');
  const latestFinalRef = useRef<string>('');
  const latestInterimRef = useRef<string>('');
  const manualStopRef = useRef<boolean>(false);
  const erroredRef = useRef<boolean>(false);
  const startedRef = useRef<boolean>(false);
  const onTranscriptChangeRef = useRef(onTranscriptChange);
  const onBeforeStartRef = useRef(onBeforeStart);

  useEffect(() => {
    onTranscriptChangeRef.current = onTranscriptChange;
  }, [onTranscriptChange]);

  useEffect(() => {
    onBeforeStartRef.current = onBeforeStart;
  }, [onBeforeStart]);

  useEffect(() => {
    const supported = getSpeechRecognitionConstructor() !== null;
    setIsSupported(supported);
    if (!supported) {
      setStatus('unsupported');
    }
  }, []);

  const clearRequestTimeout = useCallback(() => {
    if (requestTimeoutRef.current !== null) {
      clearTimeout(requestTimeoutRef.current);
      requestTimeoutRef.current = null;
    }
  }, []);

  const cleanupRecognition = useCallback(() => {
    clearRequestTimeout();
    const rec = recognitionRef.current;
    if (rec) {
      rec.onstart = null;
      rec.onaudiostart = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // Ignore abort errors on already-stopped instances.
      }
      recognitionRef.current = null;
    }
  }, [clearRequestTimeout]);

  useEffect(() => {
    return () => {
      sessionTokenRef.current += 1;
      cleanupRecognition();
    };
  }, [cleanupRecognition]);

  const stopRecording = useCallback(() => {
    sessionTokenRef.current += 1;
    clearRequestTimeout();
    const rec = recognitionRef.current;
    if (!rec) {
      setStatus((prev) => (prev === 'requesting' ? 'idle' : prev));
      return;
    }
    manualStopRef.current = true;
    // Commit any unfinalized interim text so spoken words are never lost on stop.
    if (latestInterimRef.current.trim()) {
      const merged = joinTranscriptParts(
        baseTextRef.current,
        joinTranscriptParts(latestFinalRef.current, latestInterimRef.current),
      );
      onTranscriptChangeRef.current(merged);
      latestInterimRef.current = '';
      setInterimText('');
    }
    try {
      rec.stop();
    } catch {
      cleanupRecognition();
      setStatus('idle');
    }
  }, [cleanupRecognition, clearRequestTimeout]);

  const startRecording = useCallback(
    async (currentInput: string) => {
      const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
      if (!SpeechRecognitionCtor) {
        setIsSupported(false);
        setStatus('unsupported');
        setErrorKey('voice.error.unsupported');
        return;
      }

      if (status === 'recording' || status === 'requesting') {
        stopRecording();
        return;
      }

      onBeforeStartRef.current?.();
      cleanupRecognition();

      sessionTokenRef.current += 1;
      const sessionToken = sessionTokenRef.current;

      setErrorKey(null);
      setInterimText('');
      setStatus('requesting');
      baseTextRef.current = currentInput;
      latestFinalRef.current = '';
      latestInterimRef.current = '';
      manualStopRef.current = false;
      erroredRef.current = false;
      startedRef.current = false;

      // Acquire microphone permission explicitly first so SpeechRecognition
      // does not stall on the initial browser permission prompt.
      if (
        typeof navigator !== 'undefined' &&
        navigator.mediaDevices?.getUserMedia
      ) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          stream.getTracks().forEach((track) => track.stop());
        } catch (err) {
          if (sessionTokenRef.current !== sessionToken) return;
          const errName = err instanceof Error ? err.name : '';
          setStatus('error');
          if (
            errName === 'NotAllowedError' ||
            errName === 'PermissionDeniedError'
          ) {
            setErrorKey('voice.error.permission');
          } else if (
            errName === 'NotFoundError' ||
            errName === 'DevicesNotFoundError' ||
            errName === 'NotReadableError'
          ) {
            setErrorKey('voice.error.noMic');
          } else {
            setErrorKey('voice.error.permission');
          }
          return;
        }
      }

      if (sessionTokenRef.current !== sessionToken) return;

      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = LOCALE_SPEECH_MAP[locale] || 'en-IN';

        const markRecordingStarted = () => {
          if (startedRef.current || sessionTokenRef.current !== sessionToken) {
            return;
          }
          startedRef.current = true;
          clearRequestTimeout();
          setStatus('recording');
          setErrorKey(null);
        };

        recognition.onstart = markRecordingStarted;
        recognition.onaudiostart = markRecordingStarted;

        recognition.onresult = (event: SpeechRecognitionEventLike) => {
          markRecordingStarted();
          let finalParts = '';
          let interimParts = '';

          for (let i = 0; i < event.results.length; i += 1) {
            const result = event.results[i];
            const transcript = result[0]?.transcript || '';
            if (result.isFinal) {
              finalParts = joinTranscriptParts(finalParts, transcript);
            } else {
              interimParts = joinTranscriptParts(interimParts, transcript);
            }
          }

          latestFinalRef.current = finalParts;
          latestInterimRef.current = interimParts;
          setInterimText(interimParts);

          if (finalParts) {
            onTranscriptChangeRef.current(
              joinTranscriptParts(baseTextRef.current, finalParts),
            );
          }
        };

        recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
          clearRequestTimeout();
          if (event.error === 'aborted' && manualStopRef.current) {
            return;
          }
          erroredRef.current = true;
          setInterimText('');
          setStatus('error');
          setErrorKey(mapRecognitionErrorToKey(event.error));
        };

        recognition.onend = () => {
          clearRequestTimeout();
          recognitionRef.current = null;
          setInterimText('');
          if (!erroredRef.current) {
            setStatus('idle');
          }
        };

        recognitionRef.current = recognition;

        requestTimeoutRef.current = setTimeout(() => {
          if (!startedRef.current && recognitionRef.current === recognition) {
            cleanupRecognition();
            setStatus('error');
            setErrorKey('voice.error.timeout');
          }
        }, 7000);

        recognition.start();
      } catch {
        cleanupRecognition();
        setStatus('error');
        setErrorKey('voice.error.generic');
      }
    },
    [
      cleanupRecognition,
      clearRequestTimeout,
      locale,
      status,
      stopRecording,
    ],
  );

  const toggleRecording = useCallback(
    (currentInput: string) => {
      if (status === 'recording' || status === 'requesting') {
        stopRecording();
      } else {
        void startRecording(currentInput);
      }
    },
    [startRecording, status, stopRecording],
  );

  const clearError = useCallback(() => {
    setErrorKey(null);
    setStatus(isSupported ? 'idle' : 'unsupported');
  }, [isSupported]);

  return {
    isSupported,
    status,
    errorKey,
    interimText,
    startRecording,
    stopRecording,
    toggleRecording,
    clearError,
  };
}

const MUTE_STORAGE_KEY = 'nyaya_voice_muted';

function splitIntoSpeechChunks(text: string, maxLength = 190): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLength) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?।॥\n])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!sentence) continue;
    if (sentence.length > maxLength) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(' ');
      let part = '';
      for (const word of words) {
        if ((part ? `${part} ${word}` : word).length > maxLength) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = part ? `${part} ${word}` : word;
        }
      }
      if (part) chunks.push(part.trim());
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxLength) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

function selectVoiceForLocale(
  voices: SpeechSynthesisVoice[],
  targetLang: string,
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const normalized = targetLang.toLowerCase();
  const prefix = normalized.split('-')[0];

  return (
    voices.find((v) => v.lang.toLowerCase() === normalized) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(`${prefix}-`)) ||
    voices.find((v) => v.lang.toLowerCase() === prefix) ||
    null
  );
}

export function buildSpokenResponseText(
  content: string,
  resources: ChatResource[] = [],
): string {
  const parts: string[] = [];
  const mainText = content.replace(/https?:\/\/\S+/g, '').trim();
  if (mainText) {
    parts.push(mainText);
  }

  for (const resource of resources.slice(0, 2)) {
    const title = resource.title?.trim();
    const summary = resource.summary?.replace(/https?:\/\/\S+/g, '').trim();
    if (title && summary) {
      parts.push(`${title}. ${summary}`);
    } else if (title) {
      parts.push(title);
    }
  }

  return parts.join(' ');
}

export function useVoiceOutput(locale: SupportedLocale) {
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [playbackState, setPlaybackState] = useState<VoicePlaybackState>('idle');
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const playbackTokenRef = useRef<number>(0);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const speakDelayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopActiveAudio = useCallback(() => {
    const audio = activeAudioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = '';
      activeAudioRef.current = null;
    }
  }, []);

  useEffect(() => {
    const hasSpeechSynth =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined';
    const hasAudio = typeof window !== 'undefined' && typeof Audio !== 'undefined';
    setIsSupported(hasSpeechSynth || hasAudio);

    if (hasSpeechSynth) {
      const loadVoices = () => {
        voicesRef.current = window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);

      try {
        const savedMuted = localStorage.getItem(MUTE_STORAGE_KEY);
        if (savedMuted === 'true') {
          setIsMuted(true);
        }
      } catch {
        // Ignore storage read failures.
      }

      return () => {
        playbackTokenRef.current += 1;
        if (speakDelayTimerRef.current !== null) {
          clearTimeout(speakDelayTimerRef.current);
          speakDelayTimerRef.current = null;
        }
        activeUtteranceRef.current = null;
        stopActiveAudio();
        window.speechSynthesis.removeEventListener?.(
          'voiceschanged',
          loadVoices,
        );
        window.speechSynthesis.cancel();
      };
    }

    return () => {
      playbackTokenRef.current += 1;
      stopActiveAudio();
    };
  }, [stopActiveAudio]);

  const stop = useCallback(() => {
    playbackTokenRef.current += 1;
    if (speakDelayTimerRef.current !== null) {
      clearTimeout(speakDelayTimerRef.current);
      speakDelayTimerRef.current = null;
    }
    activeUtteranceRef.current = null;
    stopActiveAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlaybackState('idle');
    setActiveMessageId(null);
  }, [stopActiveAudio]);

  const pause = useCallback(() => {
    if (activeAudioRef.current && !activeAudioRef.current.paused) {
      activeAudioRef.current.pause();
      setPlaybackState('paused');
      return;
    }
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.speaking &&
      !window.speechSynthesis.paused
    ) {
      window.speechSynthesis.pause();
      setPlaybackState('paused');
    }
  }, []);

  const resume = useCallback(() => {
    if (activeAudioRef.current && activeAudioRef.current.paused) {
      void activeAudioRef.current.play();
      setPlaybackState('speaking');
      return;
    }
    if (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.paused
    ) {
      window.speechSynthesis.resume();
      setPlaybackState('speaking');
    }
  }, []);

  const speak = useCallback(
    (messageId: string, text: string, langOverride?: string) => {
      if (typeof window === 'undefined') return;

      const chunks = splitIntoSpeechChunks(text);
      if (!chunks.length) return;

      playbackTokenRef.current += 1;
      const token = playbackTokenRef.current;

      if (speakDelayTimerRef.current !== null) {
        clearTimeout(speakDelayTimerRef.current);
        speakDelayTimerRef.current = null;
      }

      stopActiveAudio();

      const hasSpeechSynth =
        'speechSynthesis' in window &&
        typeof SpeechSynthesisUtterance !== 'undefined';
      const synth = hasSpeechSynth ? window.speechSynthesis : null;
      const wasActive = Boolean(
        synth && (synth.speaking || synth.pending || synth.paused),
      );
      if (synth && wasActive) {
        synth.cancel();
      }

      const shortLocale = (langOverride || locale || 'en')
        .toLowerCase()
        .split('-')[0] as SupportedLocale;
      const targetLang = LOCALE_SPEECH_MAP[shortLocale] || 'en-IN';
      const availableVoices = synth
        ? voicesRef.current.length > 0
          ? voicesRef.current
          : synth.getVoices()
        : [];
      const nativeVoice = selectVoiceForLocale(availableVoices, targetLang);

      setActiveMessageId(messageId);
      setPlaybackState('speaking');

      const speakViaServerTts = (index: number) => {
        if (playbackTokenRef.current !== token) return;
        if (index >= chunks.length) {
          activeAudioRef.current = null;
          setPlaybackState('idle');
          setActiveMessageId(null);
          return;
        }

        const audio = new Audio(
          `/api/tts?lang=${encodeURIComponent(shortLocale)}&text=${encodeURIComponent(
            chunks[index],
          )}`,
        );
        activeAudioRef.current = audio;

        audio.onended = () => {
          if (playbackTokenRef.current !== token) return;
          speakViaServerTts(index + 1);
        };

        audio.onerror = () => {
          if (playbackTokenRef.current !== token) return;
          activeAudioRef.current = null;
          setPlaybackState('idle');
          setActiveMessageId(null);
        };

        void audio.play().catch(() => {
          if (playbackTokenRef.current !== token) return;
          activeAudioRef.current = null;
          setPlaybackState('idle');
          setActiveMessageId(null);
        });
      };

      const speakViaNativeSynth = (index: number) => {
        if (!synth || !nativeVoice || playbackTokenRef.current !== token) return;
        if (index >= chunks.length) {
          activeUtteranceRef.current = null;
          setPlaybackState('idle');
          setActiveMessageId(null);
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunks[index]);
        activeUtteranceRef.current = utterance;
        utterance.voice = nativeVoice;
        utterance.lang = nativeVoice.lang;
        utterance.rate = 1;
        utterance.pitch = 1;

        utterance.onend = () => {
          if (playbackTokenRef.current !== token) return;
          speakViaNativeSynth(index + 1);
        };

        utterance.onerror = (event) => {
          if (playbackTokenRef.current !== token) return;
          if (event.error === 'interrupted' || event.error === 'canceled') {
            return;
          }
          activeUtteranceRef.current = null;
          // Fall back to /api/tts if native synthesis fails.
          speakViaServerTts(index);
        };

        synth.speak(utterance);
      };

      const startPlayback = () => {
        if (playbackTokenRef.current !== token) return;
        if (synth && nativeVoice) {
          speakViaNativeSynth(0);
        } else {
          speakViaServerTts(0);
        }
      };

      if (wasActive) {
        speakDelayTimerRef.current = setTimeout(() => {
          speakDelayTimerRef.current = null;
          startPlayback();
        }, 60);
      } else {
        startPlayback();
      }
    },
    [locale, stopActiveAudio],
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stop();
      }
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write failures.
      }
      return next;
    });
  }, [stop]);

  return {
    isSupported,
    playbackState,
    activeMessageId,
    isMuted,
    speak,
    pause,
    resume,
    stop,
    toggleMute,
  };
}
