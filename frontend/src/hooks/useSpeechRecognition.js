'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

// ─── Browser Compatibility Check ──────────────────────────────────────────────
const getSpeechRecognition = () => {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

export const isSpeechRecognitionSupported = () => !!getSpeechRecognition();

// ─── Hook ──────────────────────────────────────────────────────────────────────
export const useSpeechRecognition = ({ language = 'en-US', continuous = false } = {}) => {
  const [isListening, setIsListening]         = useState(false);
  const [transcript, setTranscript]           = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError]                     = useState(null);
  const [isSupported]                         = useState(() => isSpeechRecognitionSupported());

  const recognitionRef    = useRef(null);
  const finalTranscriptRef = useRef('');
  const shouldRestartRef  = useRef(false);

  // ── Initialise SpeechRecognition instance ───────────────────────────────────
  const init = useCallback(() => {
    const SR = getSpeechRecognition();
    if (!SR) return null;

    const rec = new SR();
    rec.continuous      = continuous;
    rec.interimResults  = true;
    rec.lang            = language;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    rec.onresult = (event) => {
      let interim = '';
      let final   = finalTranscriptRef.current;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        const confidence = result[0].confidence;

        if (result.isFinal) {
          if (confidence >= 0.3 || text.trim().length > 5) {
            final += text + ' ';
          }
        } else {
          interim += text;
        }
      }

      finalTranscriptRef.current = final;
      setTranscript(final.trim());
      setInterimTranscript(interim);
    };

    rec.onerror = (event) => {
      // 'aborted' is perfectly normal when we intentionally call abort() or stop()
      if (event.error === 'aborted') {
        setIsListening(false);
        return;
      }

      // 'no-speech' happens if the mic is on but nothing is said. We don't want to show a scary red error.
      if (event.error === 'no-speech') {
        return;
      }

      const errorMessages = {
        'not-allowed':   'Microphone permission denied. Please allow microphone access.',
        'network':       'Network error occurred during speech recognition.',
        'audio-capture': 'No microphone found. Please connect a microphone.',
        'service-not-allowed': 'Speech recognition service not allowed.',
      };
      
      const msg = errorMessages[event.error] || `Speech recognition error: ${event.error}`;
      setError(msg);
      setIsListening(false);
      console.error('[useSpeechRecognition] Error:', event.error, msg);
    };

    rec.onend = () => {
      setInterimTranscript('');
      if (shouldRestartRef.current && continuous) {
        // Auto-restart for continuous mode
        try { rec.start(); } catch { setIsListening(false); }
      } else {
        setIsListening(false);
        shouldRestartRef.current = false;
      }
    };

    return rec;
  }, [language, continuous]);

  // ── Cleanup on unmount ──────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      shouldRestartRef.current = false;
      try { recognitionRef.current?.abort(); } catch {}
    };
  }, []);

  // ── Start ───────────────────────────────────────────────────────────────────
  const startListening = useCallback(() => {
    if (!isSupported) {
      setError('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }
    if (isListening) return;

    setError(null);

    if (!recognitionRef.current) {
      recognitionRef.current = init();
    }

    shouldRestartRef.current = continuous;
    try {
      recognitionRef.current.start();
    } catch (e) {
      // Already started — ignore
      if (e.name !== 'InvalidStateError') setError(e.message);
    }
  }, [isSupported, isListening, continuous, init]);

  // ── Stop ────────────────────────────────────────────────────────────────────
  const stopListening = useCallback(() => {
    shouldRestartRef.current = false;
    try { recognitionRef.current?.stop(); } catch {}
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  // ── Reset ───────────────────────────────────────────────────────────────────
  const resetTranscript = useCallback(() => {
    finalTranscriptRef.current = '';
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  // ── Abort (hard stop without triggering onend restart) ───────────────────────
  const abort = useCallback(() => {
    shouldRestartRef.current = false;
    try { recognitionRef.current?.abort(); } catch {}
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  return {
    isListening,
    isSupported,
    transcript,
    interimTranscript,
    liveText: transcript + (interimTranscript ? ` ${interimTranscript}` : ''),
    error,
    startListening,
    stopListening,
    resetTranscript,
    abort,
  };
};
