'use client';

import { useRef, useCallback, useEffect, useState } from 'react';

/**
 * useSilenceDetection
 *
 * Uses AudioContext + AnalyserNode to measure real-time microphone audio level.
 * Fires onSilence() after the configured silence threshold.
 * Also exposes audioLevel (0–100) for waveform visualisation.
 *
 * Silence is defined as: RMS energy below `volumeThreshold` for `silenceMs` ms.
 * Activity resets the silence timer.
 */
export const useSilenceDetection = ({
  onSilence,
  silenceMs       = 2500,   // ms of silence before firing
  volumeThreshold = 8,      // RMS below this = silence (0–100 scale)
  enabled         = true,
} = {}) => {
  const [audioLevel, setAudioLevel]         = useState(0);
  const [silenceCountdown, setSilenceCountdown] = useState(null); // remaining ms
  const [isDetecting, setIsDetecting]       = useState(false);

  const audioCtxRef      = useRef(null);
  const analyserRef      = useRef(null);
  const streamRef        = useRef(null);
  const sourceRef        = useRef(null);
  const rafRef           = useRef(null);
  const silenceStartRef  = useRef(null);
  const isActiveRef      = useRef(false);
  const hasActivityOccurredRef = useRef(false);
  const onSilenceRef     = useRef(onSilence);

  // Keep callback ref fresh
  useEffect(() => { onSilenceRef.current = onSilence; }, [onSilence]);

  // ── Audio analysis loop ─────────────────────────────────────────────────────
  const runAnalysis = useCallback(() => {
    if (!analyserRef.current || !isActiveRef.current) return;

    const dataArray = new Float32Array(analyserRef.current.fftSize);
    analyserRef.current.getFloatTimeDomainData(dataArray);

    // Root Mean Square → volume level (0–100)
    let sumSq = 0;
    for (let i = 0; i < dataArray.length; i++) sumSq += dataArray[i] ** 2;
    const rms   = Math.sqrt(sumSq / dataArray.length);
    const level = Math.min(100, Math.round(rms * 1000)); // scale up

    setAudioLevel(level);

    const now = Date.now();

    if (level < volumeThreshold) {
      // If no activity has occurred yet, don't start counting down silence.
      // This gives the user infinite time to think before they start their answer.
      if (!hasActivityOccurredRef.current) return;

      // Silence — check if threshold met
      if (!silenceStartRef.current) {
        silenceStartRef.current = now;
      }
      const elapsed   = now - silenceStartRef.current;
      const remaining = Math.max(0, silenceMs - elapsed);
      setSilenceCountdown(remaining);

      if (elapsed >= silenceMs) {
        isActiveRef.current    = false;
        silenceStartRef.current = null;
        setSilenceCountdown(null);
        setAudioLevel(0);
        onSilenceRef.current?.();
        return; // stop loop
      }
    } else {
      // Sound detected — reset silence timer
      silenceStartRef.current = null;
      setSilenceCountdown(null);
    }

    rafRef.current = requestAnimationFrame(runAnalysis);
  }, [silenceMs, volumeThreshold]);

  // ── Start detecting ─────────────────────────────────────────────────────────
  const startDetecting = useCallback(async () => {
    if (!enabled) return;
    if (isActiveRef.current) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const ctx    = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;

      const analyser      = ctx.createAnalyser();
      analyser.fftSize    = 1024;
      analyser.smoothingTimeConstant = 0.5;
      analyserRef.current = analyser;

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);
      sourceRef.current = source;

      isActiveRef.current    = true;
      silenceStartRef.current = null;
      setSilenceCountdown(null);
      setIsDetecting(true);

      rafRef.current = requestAnimationFrame(runAnalysis);
    } catch (err) {
      console.warn('[useSilenceDetection] Cannot access microphone for audio analysis:', err.message);
      // Gracefully degrade — don't crash, let main SpeechRecognition continue
    }
  }, [enabled, runAnalysis]);

  // ── Stop detecting ──────────────────────────────────────────────────────────
  const stopDetecting = useCallback(() => {
    isActiveRef.current    = false;
    hasActivityOccurredRef.current = false;
    silenceStartRef.current = null;
    setSilenceCountdown(null);
    setAudioLevel(0);
    setIsDetecting(false);

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    try { sourceRef.current?.disconnect(); }  catch {}
    try {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    } catch {}

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  // ── Notify Activity (reset timer) ───────────────────────────────────────────
  const notifyActivity = useCallback(() => {
    silenceStartRef.current = null;
    hasActivityOccurredRef.current = true;
    setSilenceCountdown(null);
  }, []);

  // ── Cleanup on unmount ──────────────────────────────────────────────────────
  useEffect(() => () => stopDetecting(), [stopDetecting]);

  return {
    audioLevel,
    silenceCountdown,    // remaining ms until auto-submit (for UI countdown)
    isDetecting,
    startDetecting,
    stopDetecting,
    notifyActivity,
  };
};
