'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

// ─── Browser Compatibility Check ──────────────────────────────────────────────
export const isSpeechSynthesisSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window;

// ─── Voice Preference (English, natural-sounding) ─────────────────────────────
const selectBestVoice = (voices) => {
  const preferred = [
    'Google US English',
    'Google UK English Female',
    'Microsoft Aria Online (Natural)',
    'Microsoft Guy Online (Natural)',
    'Samantha',
    'Alex',
    'Karen',
    'Daniel',
  ];

  for (const name of preferred) {
    const match = voices.find(v => v.name === name && v.lang.startsWith('en'));
    if (match) return match;
  }

  // Fallback: first English voice, then any voice
  return voices.find(v => v.lang.startsWith('en')) || voices[0] || null;
};

// ─── Hook ──────────────────────────────────────────────────────────────────────
export const useSpeechSynthesis = ({ rate = 0.92, pitch = 1.05, volume = 1 } = {}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused]     = useState(false);
  const [isSupported]               = useState(() => isSpeechSynthesisSupported());
  const [voices, setVoices]         = useState([]);

  const utteranceRef     = useRef(null);
  const keepAliveRef     = useRef(null); // Chrome TTS stall fix

  // ── Load voices (async on some browsers) ────────────────────────────────────
  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) setVoices(available);
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [isSupported]);

  // ── Chrome keep-alive: Chrome pauses TTS after ~15s unless we poke it ───────
  const startKeepAlive = useCallback(() => {
    if (keepAliveRef.current) clearInterval(keepAliveRef.current);
    keepAliveRef.current = setInterval(() => {
      if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
        // no-op — just accessing the property keeps Chrome awake
      } else if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 5000);
  }, []);

  const stopKeepAlive = useCallback(() => {
    if (keepAliveRef.current) {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
  }, []);

  // ── Cleanup on unmount ──────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      stopKeepAlive();
      if (isSupported) window.speechSynthesis.cancel();
    };
  }, [isSupported, stopKeepAlive]);

  // ── Speak ───────────────────────────────────────────────────────────────────
  /**
   * @param {string} text
   * @param {{ onEnd?, onStart?, onError?, voiceOverride? }} options
   *   voiceOverride — a SpeechSynthesisVoice object to use instead of the default
   */
  const speak = useCallback((text, { onEnd, onStart, onError, voiceOverride } = {}) => {
    if (!isSupported || !text?.trim()) {
      console.warn('[TTS] Not supported or empty text');
      onEnd?.();  // advance the flow even if TTS unavailable
      return;
    }

    // Cancel any ongoing speech first
    stopKeepAlive();
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);

    // Small delay so cancel() flushes before we queue the new utterance
    const queueSpeak = () => {
      const utterance   = new SpeechSynthesisUtterance(text.trim());
      utterance.rate    = rate;
      utterance.pitch   = pitch;
      utterance.volume  = volume;

      // Voice selection: explicit override > best auto-pick
      const currentVoices = window.speechSynthesis.getVoices();
      const voicePool     = currentVoices.length > 0 ? currentVoices : voices;
      const chosenVoice   = voiceOverride || selectBestVoice(voicePool);
      if (chosenVoice) utterance.voice = chosenVoice;

      console.log(`[TTS] Speaking: "${text.slice(0, 60)}..." | Voice: ${chosenVoice?.name || 'default'} | Rate: ${rate}`);

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
        startKeepAlive();
        onStart?.();
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        stopKeepAlive();
        utteranceRef.current = null;
        console.log('[TTS] Speech ended — triggering onEnd callback');
        onEnd?.();
      };

      utterance.onerror = (e) => {
        stopKeepAlive();
        if (e.error === 'interrupted' || e.error === 'canceled') {
          // Caused by cancel() — safe to ignore, but still advance flow
          console.log('[TTS] Interrupted/canceled — advancing flow');
          return;
        }
        console.error('[TTS] Error:', e.error);
        setIsSpeaking(false);
        setIsPaused(false);
        onError?.(e.error);
        // Advance the flow so interview doesn't freeze on TTS error
        onEnd?.();
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    };

    // 80ms delay — gives cancel() time to flush the queue
    setTimeout(queueSpeak, 80);
  }, [isSupported, rate, pitch, volume, voices, startKeepAlive, stopKeepAlive]);

  // ── Stop ────────────────────────────────────────────────────────────────────
  const stop = useCallback(() => {
    if (!isSupported) return;
    stopKeepAlive();
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, [isSupported, stopKeepAlive]);

  // ── Pause ───────────────────────────────────────────────────────────────────
  const pause = useCallback(() => {
    if (!isSupported || !isSpeaking) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isSupported, isSpeaking]);

  // ── Resume ──────────────────────────────────────────────────────────────────
  const resume = useCallback(() => {
    if (!isSupported || !isPaused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isSupported, isPaused]);

  return {
    speak,
    stop,
    pause,
    resume,
    isSpeaking,
    isPaused,
    isSupported,
    voices,
  };
};
