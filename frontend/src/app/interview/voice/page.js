'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import { useSpeechRecognition } from '@/hooks/useSpeechRecognition';
import { useSpeechSynthesis }   from '@/hooks/useSpeechSynthesis';
import { useSilenceDetection }  from '@/hooks/useSilenceDetection';
import { useInterviewStore }    from '@/store/interviewStore';

import {
  BrainCircuit, Mic, MicOff, Volume2, Loader2, CheckCircle2,
  ArrowRight, AlertTriangle, AlertCircle, Clock, ChevronDown,
  ChevronUp, RotateCcw, Settings2, User, Bot, Play, Square,
} from 'lucide-react';

const BACKEND = 'http://localhost:5001';

// ─────────────────────────────────────────────────────────────────────────────
// Voice State Machine
// ─────────────────────────────────────────────────────────────────────────────
const VS = {
  IDLE:               'IDLE',
  READY:              'READY',               // Session loaded — awaiting user click to start TTS
  AI_SPEAKING:        'AI_SPEAKING',
  THINKING:           'THINKING',            // Post-TTS countdown before mic activates
  USER_LISTENING:     'USER_LISTENING',
  SILENCE_DETECTED:   'SILENCE_DETECTED',
  PROCESSING:         'PROCESSING',
  INTERVIEW_COMPLETE: 'INTERVIEW_COMPLETE',
};

const VOICE_META = {
  [VS.IDLE]:               { label: 'Ready',              color: 'text-muted-foreground', dot: 'bg-muted-foreground',   icon: Mic,          bg: 'bg-muted/30' },
  [VS.READY]:              { label: 'Ready to Begin',     color: 'text-primary',          dot: 'bg-primary',            icon: Play,         bg: 'bg-primary/10' },
  [VS.AI_SPEAKING]:        { label: 'AI Speaking',        color: 'text-violet-500',       dot: 'bg-violet-500',         icon: Volume2,      bg: 'bg-violet-500/8' },
  [VS.THINKING]:           { label: 'Think Time',         color: 'text-amber-500',        dot: 'bg-amber-500',          icon: Clock,        bg: 'bg-amber-500/8' },
  [VS.USER_LISTENING]:     { label: 'Listening',          color: 'text-red-500',          dot: 'bg-red-500',            icon: Mic,          bg: 'bg-red-500/8' },
  [VS.SILENCE_DETECTED]:   { label: 'Got it...',          color: 'text-amber-500',        dot: 'bg-amber-500',          icon: Loader2,      bg: 'bg-amber-500/8' },
  [VS.PROCESSING]:         { label: 'Thinking',           color: 'text-sky-500',          dot: 'bg-sky-500',            icon: BrainCircuit, bg: 'bg-sky-500/8' },
  [VS.INTERVIEW_COMPLETE]: { label: 'Complete',           color: 'text-green-500',        dot: 'bg-green-500',          icon: CheckCircle2, bg: 'bg-green-500/8' },
};

// ─────────────────────────────────────────────────────────────────────────────
// Small pure components
// ─────────────────────────────────────────────────────────────────────────────

/** Animated AI orb with glow and ping rings */
function AIOrb({ state }) {
  const isAISpeaking  = state === VS.AI_SPEAKING;
  const isThinking    = state === VS.PROCESSING;
  const isThinkTime   = state === VS.THINKING;
  const isDone        = state === VS.INTERVIEW_COMPLETE;
  return (
    <div className="relative flex items-center justify-center w-36 h-36">
      {/* Outer glow rings — only when speaking */}
      {isAISpeaking && (
        <>
          <div className="absolute inset-0 rounded-full bg-violet-500/10 animate-ping [animation-duration:1.4s]" />
          <div className="absolute inset-[-10px] rounded-full border border-violet-400/30 animate-ping [animation-duration:2s] [animation-delay:0.3s]" />
          <div className="absolute inset-[-20px] rounded-full border border-violet-300/15 animate-ping [animation-duration:2.8s] [animation-delay:0.6s]" />
        </>
      )}
      {/* Thinking time pulse ring */}
      {isThinkTime && (
        <div className="absolute inset-[-8px] rounded-full border-2 border-amber-400/40 animate-pulse" />
      )}
      {/* Core circle */}
      <div className={`
        w-28 h-28 rounded-full border-4 flex items-center justify-center
        transition-all duration-700 shadow-2xl
        ${isAISpeaking ? 'border-violet-400 bg-violet-500/15 shadow-[0_0_40px_rgba(139,92,246,0.35)]' :
          isDone       ? 'border-green-400 bg-green-500/15 shadow-[0_0_30px_rgba(34,197,94,0.3)]' :
          isThinking   ? 'border-sky-400 bg-sky-500/15' :
          isThinkTime  ? 'border-amber-400 bg-amber-500/10' :
          'border-border bg-primary/5'}
      `}>
        {isDone
          ? <CheckCircle2 className="w-12 h-12 text-green-500" />
          : isThinking
          ? <Loader2 className="w-12 h-12 text-sky-500 animate-spin" />
          : isThinkTime
          ? <Clock className="w-12 h-12 text-amber-500" />
          : <BrainCircuit className={`w-12 h-12 transition-colors duration-500 ${isAISpeaking ? 'text-violet-500' : 'text-primary/60'}`} />
        }
      </div>
      {/* Status dot */}
      <span className={`absolute bottom-3 right-3 w-4 h-4 rounded-full border-2 border-background transition-colors duration-300
        ${isAISpeaking ? 'bg-violet-500' : isDone ? 'bg-green-500' : 'bg-muted-foreground'}`}
      />
    </div>
  );
}

/** Audio level visualizer — 12 bars driven by audioLevel */
function AudioBars({ level = 0, active, color = 'bg-primary' }) {
  const bars = [3, 7, 11, 8, 13, 9, 6, 12, 8, 5, 10, 4];
  return (
    <div className="flex items-end gap-[3px] h-12 px-2">
      {bars.map((h, i) => (
        <div
          key={i}
          style={{
            height: active ? `${Math.max(4, (level / 100) * h * 4 + (i % 3 === 0 ? 4 : 0))}px` : '4px',
            transitionProperty: 'height',
            transitionDuration: `${100 + i * 20}ms`,
          }}
          className={`w-2 rounded-full ${color} transition-all`}
        />
      ))}
    </div>
  );
}

/** Conversation bubble */
function ConvBubble({ entry }) {
  const isAI = entry.role === 'ai';
  return (
    <div className={`flex gap-2.5 ${isAI ? '' : 'flex-row-reverse'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5
        ${isAI ? 'bg-violet-500/15 text-violet-600' : 'bg-primary/10 text-primary'}`}>
        {isAI ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
      </div>
      <div className={`max-w-[85%] space-y-1 ${isAI ? '' : 'items-end flex flex-col'}`}>
        <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed
          ${isAI
            ? 'bg-violet-500/10 text-foreground rounded-tl-sm'
            : 'bg-primary/10 text-foreground rounded-tr-sm'
          }`}>
          {entry.text}
        </div>
        {/* Inline score badge */}
        {entry.score !== undefined && (
          <div className={`flex items-center gap-1.5 text-xs ${isAI ? 'pl-1' : 'pr-1'}`}>
            <span className={`font-bold tabular-nums
              ${entry.score >= 8 ? 'text-green-600' : entry.score >= 5 ? 'text-amber-500' : 'text-red-500'}`}>
              {entry.score}/10
            </span>
            {entry.category && <span className="text-muted-foreground">· {entry.category}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

/** Voice selector dropdown */
function VoiceSelector({ voices, selectedVoiceName, onSelect }) {
  const [open, setOpen] = useState(false);
  const englishVoices   = voices.filter(v => v.lang.startsWith('en'));
  if (englishVoices.length === 0) return null;

  return (
    <div className="relative">
      <Button size="sm" variant="ghost" className="gap-1.5 text-xs" onClick={() => setOpen(o => !o)}>
        <Settings2 className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Voice</span>
        {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </Button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 bg-popover border rounded-xl shadow-xl p-1 min-w-[220px] max-h-48 overflow-y-auto">
          {englishVoices.map(v => (
            <button
              key={v.name}
              onClick={() => { onSelect(v.name); setOpen(false); }}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-muted transition-colors flex justify-between items-center gap-2
                ${selectedVoiceName === v.name ? 'bg-primary/10 font-semibold' : ''}`}
            >
              <span className="truncate">{v.name}</span>
              <span className="text-muted-foreground shrink-0">{v.lang}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Elapsed time display */
function ElapsedTimer({ startTime }) {
  const [elapsed, setElapsed] = useState('0:00');
  useEffect(() => {
    if (!startTime) return;
    const tick = () => {
      const s = Math.floor((Date.now() - startTime) / 1000);
      setElapsed(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [startTime]);
  return <span className="tabular-nums font-mono text-sm">{elapsed}</span>;
}

/** Silence countdown ring */
function SilenceCountdown({ ms, totalMs }) {
  if (ms === null) return null;
  const pct = ((totalMs - ms) / totalMs) * 100;
  return (
    <div className="flex items-center gap-2 text-xs text-amber-500 animate-in fade-in">
      <div className="relative w-5 h-5">
        <svg className="w-5 h-5 -rotate-90" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2" fill="none" />
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2" fill="none"
            strokeDasharray={`${2 * Math.PI * 8}`}
            strokeDashoffset={`${2 * Math.PI * 8 * (1 - pct / 100)}`}
            strokeLinecap="round"
          />
        </svg>
      </div>
      Submitting in {Math.ceil(ms / 1000)}s
    </div>
  );
}

/** Thinking countdown ring shown between AI speaking and mic-start */
function ThinkingTimer({ seconds, totalSeconds, onSkip }) {
  const pct = ((totalSeconds - seconds) / totalSeconds) * 100;
  const radius = 36;
  const circ = 2 * Math.PI * radius;
  return (
    <div className="flex flex-col items-center gap-4 animate-in fade-in slide-in-from-bottom-2 duration-400">
      <p className="text-sm font-semibold text-amber-500 tracking-wide uppercase">Take a moment to think</p>
      <div className="relative w-28 h-28 flex items-center justify-center">
        {/* BG track */}
        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 80 80">
          <circle cx="40" cy="40" r={radius} stroke="currentColor" strokeOpacity="0.12"
            strokeWidth="5" fill="none" className="text-amber-500" />
          <circle cx="40" cy="40" r={radius} stroke="currentColor" strokeWidth="5" fill="none"
            strokeDasharray={circ}
            strokeDashoffset={circ * (pct / 100)}
            strokeLinecap="round"
            className="text-amber-500 transition-all duration-1000 ease-linear"
          />
        </svg>
        <div className="flex flex-col items-center leading-none">
          <span className="text-3xl font-black tabular-nums text-amber-500">{String(seconds).padStart(2,'0')}</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">sec</span>
        </div>
      </div>
      <button
        onClick={onSkip}
        className="px-6 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold shadow-lg transition-all duration-200 hover:scale-105 active:scale-95 gap-2 flex items-center"
      >
        <Mic className="w-4 h-4" /> Answer Now
      </button>
      <p className="text-xs text-muted-foreground">Mic starts automatically when timer ends</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────
export default function VoiceInterviewPage() {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  // ── Zustand ────────────────────────────────────────────────────────────────
  const { role, interviewType, experienceLevel } = useInterviewStore(s => s.setupData);
  const rawText    = useInterviewStore(s => s.analysisData.rawText);
  const setResults = useInterviewStore(s => s.setResults);

  // ── Core state ─────────────────────────────────────────────────────────────
  const [voiceState, setVoiceState]         = useState(VS.IDLE);
  const [sessionId, setSessionId]           = useState(null);
  const [initStatus, setInitStatus]         = useState('idle'); // idle|loading|ready|failed
  const [initError, setInitError]           = useState(null);

  // Interview flow state
  const [currentQuestion, setCurrentQuestion]   = useState(null);
  const [questionNumber, setQuestionNumber]     = useState(0);
  const [totalQuestions, setTotalQuestions]     = useState(15);
  const [conversationLog, setConversationLog]   = useState([]); // [{role, text, score?, category?}]
  const [candidateSummary, setCandidateSummary] = useState('');
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [networkError, setNetworkError]         = useState(null);
  const [showEndDialog, setShowEndDialog]       = useState(false);

  // Voice preferences (persisted)
  const [selectedVoiceName, setSelectedVoiceName] = useState(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem('preferred-voice') || '';
  });

  const THINKING_DURATION = 10; // seconds

  const hasStarted        = useRef(false);
  const isSubmittingRef   = useRef(false);  // guard against double-submit
  const voiceStateRef     = useRef(VS.IDLE);
  const thinkingTimerRef  = useRef(null);    // interval ID for thinking countdown
  const SILENCE_THRESHOLD = 3000;

  // Thinking countdown state
  const [thinkingSeconds, setThinkingSeconds] = useState(THINKING_DURATION);

  const transcriptRef = useRef('');
  const resetTranscriptRef = useRef(null);

  // Keep voiceStateRef in sync
  useEffect(() => { voiceStateRef.current = voiceState; }, [voiceState]);

  // ── Speech hooks ───────────────────────────────────────────────────────────
  const {
    isListening, transcript, interimTranscript,
    error: micError, isSupported: isMicSupported,
    startListening, stopListening, resetTranscript, abort: abortMic,
  } = useSpeechRecognition({ language: 'en-US', continuous: true });

  useEffect(() => { transcriptRef.current = transcript; }, [transcript]);
  useEffect(() => { resetTranscriptRef.current = resetTranscript; }, [resetTranscript]);

  const {
    speak, stop: stopSpeaking, pause: pauseSpeaking, resume: resumeSpeaking,
    isSpeaking, isPaused, voices,
  } = useSpeechSynthesis({ rate: 0.90, pitch: 1.02 });

  // ── Forward-declare refs so silence hook can reference them ──────────
  const submitAnswerRef = useRef(null);
  const startDetectingRef = useRef(null);

  const onSilenceDetected = useCallback(() => {
    if (voiceStateRef.current !== VS.USER_LISTENING) return;

    // Ignore short noises (less than 5 chars)
    const currentText = transcriptRef.current.trim();
    if (currentText.length < 5) {
      console.log('[Voice] Transcript too short, ignoring silence auto-submit and restarting detector.');
      resetTranscriptRef.current?.();
      // Restart the silence detector to wait for real speech
      startDetectingRef.current?.();
      return;
    }

    setVoiceState(VS.SILENCE_DETECTED);
    // Auto-submit after a tiny grace period
    setTimeout(() => { submitAnswerRef.current?.(); }, 400);
  }, []);

  const {
    audioLevel, silenceCountdown,
    startDetecting, stopDetecting, notifyActivity,
  } = useSilenceDetection({
    onSilence:       onSilenceDetected,
    silenceMs:       SILENCE_THRESHOLD,
    volumeThreshold: 8,
    enabled:         isMicSupported,
  });

  // ── Sync refs and timers ────────────────────────────────────────────────
  useEffect(() => { startDetectingRef.current = startDetecting; }, [startDetecting]);

  useEffect(() => {
    if (transcript || interimTranscript) notifyActivity();
  }, [transcript, interimTranscript, notifyActivity]);

  // ── Voice preference & speakWithVoice (must be defined before speakAndListen) ──
  const handleVoiceSelect = (name) => {
    setSelectedVoiceName(name);
    localStorage.setItem('preferred-voice', name);
  };

  const selectedVoice = useMemo(() => {
    if (!selectedVoiceName) return null;
    return voices.find(v => v.name === selectedVoiceName) || null;
  }, [voices, selectedVoiceName]);

  const speakWithVoice = useCallback((text, callbacks = {}) => {
    speak(text, {
      ...callbacks,
      voiceOverride: selectedVoice || undefined,
    });
  }, [speak, selectedVoice]);

  // ── Hard start listening (no thinking time — e.g. Answer Now button) ──────
  const startListeningPhase = useCallback(() => {
    if (!isMicSupported) return;
    // Cancel any running thinking timer
    if (thinkingTimerRef.current) {
      clearInterval(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
    setVoiceState(VS.USER_LISTENING);
    resetTranscript();
    setTimeout(() => {
      startListening();
      startDetecting();
    }, 350); // brief pause so Chrome doesn't mistake TTS audio for speech
  }, [isMicSupported, resetTranscript, startListening, startDetecting]);

  // ── Start 10s thinking countdown, then auto-start mic ────────────────────────
  const startThinkingPhase = useCallback(() => {
    setVoiceState(VS.THINKING);
    setThinkingSeconds(THINKING_DURATION);

    let remaining = THINKING_DURATION;
    let lastTick = Date.now();

    // Handle tab visibility: pause countdown when hidden
    const onVisibilityChange = () => {
      if (!document.hidden) {
        // Resumed — reset lastTick so we don't count hidden time
        lastTick = Date.now();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    thinkingTimerRef.current = setInterval(() => {
      if (document.hidden) return; // paused while tab is hidden
      const now = Date.now();
      const delta = Math.round((now - lastTick) / 1000);
      if (delta < 1) return;
      lastTick = now;
      remaining -= delta;
      if (remaining <= 0) {
        clearInterval(thinkingTimerRef.current);
        thinkingTimerRef.current = null;
        document.removeEventListener('visibilitychange', onVisibilityChange);
        // Auto-start mic
        if (voiceStateRef.current === VS.THINKING) {
          setVoiceState(VS.USER_LISTENING);
          resetTranscript();
          setTimeout(() => { startListening(); startDetecting(); }, 350);
        }
      } else {
        setThinkingSeconds(remaining);
      }
    }, 500); // poll every 500ms for smooth updates
  }, [THINKING_DURATION, resetTranscript, startListening, startDetecting]);

  // ── Speak a question, then start thinking countdown ──────────────────────
  const speakAndListen = useCallback((questionText) => {
    setVoiceState(VS.AI_SPEAKING);
    speakWithVoice(questionText, {
      onEnd: startThinkingPhase,
    });
  }, [speakWithVoice, startThinkingPhase]);

  // Cleanup thinking timer on unmount
  useEffect(() => {
    return () => {
      if (thinkingTimerRef.current) clearInterval(thinkingTimerRef.current);
    };
  }, []);



  // ── START SESSION ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isMounted || !role || hasStarted.current) return;
    hasStarted.current = true;

    const startSession = async () => {
      setInitStatus('loading');
      setInitError(null);

      const resumeText = rawText?.trim().length > 100
        ? rawText
        : `Candidate applying for ${role} position. Experience: ${experienceLevel}. Interview type: ${interviewType}.`;

      try {
        const res = await fetch(`${BACKEND}/api/interview/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText, role, interviewType, experienceLevel }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err?.error?.message || `Server error ${res.status}`);
        }

        const data = await res.json();
        setSessionId(data.sessionId);
        setCandidateSummary(data.candidateSummary || '');
        setTotalQuestions(data.totalSeededQuestions || 15);
        setSessionStartTime(Date.now());

        const firstQ = data.firstQuestion;
        setCurrentQuestion(firstQ);
        setQuestionNumber(1);
        setInitStatus('ready');

        // Add AI's first question to conversation log
        setConversationLog([{ role: 'ai', text: firstQ.question || firstQ }]);

        // ── IMPORTANT: Don't auto-speak here.
        // Chrome blocks speechSynthesis without a user gesture.
        // The user must click "Begin Interview" first.
        // Once they click, speakAndListen() is called.
        setVoiceState(VS.READY);

      } catch (err) {
        console.error('[VoiceInterview] Start failed:', err);
        setInitStatus('failed');
        setInitError(`Failed to start: ${err.message}. Make sure the backend is running on port 5000.`);
        hasStarted.current = false; // allow retry
      }
    };

    startSession();
  }, [isMounted, role]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Mount guard ─────────────────────────────────────────────────────────────
  useEffect(() => { setIsMounted(true); }, []);
  useEffect(() => { if (isMounted && !role) router.push('/interview/setup'); }, [isMounted, role, router]);

  // ── Mic error passthrough ──────────────────────────────────────────────────
  useEffect(() => {
    if (micError && micError !== 'Recording was stopped.') setNetworkError(micError);
  }, [micError]);

  // ── SUBMIT ANSWER ──────────────────────────────────────────────────────────
  const handleSubmitAnswer = useCallback(async (forceText = null) => {
    const answerText = (forceText ?? transcript).trim();

    if (!sessionId) return;
    if (!answerText && !forceText) {
      // Empty transcript — re-start listening
      setNetworkError('No speech detected. Try again or type your answer.');
      setVoiceState(VS.IDLE);
      return;
    }
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    // Stop all active streams
    // Cancel thinking timer if still running
    if (thinkingTimerRef.current) {
      clearInterval(thinkingTimerRef.current);
      thinkingTimerRef.current = null;
    }
    abortMic();
    stopDetecting();
    stopSpeaking();
    setVoiceState(VS.PROCESSING);
    setNetworkError(null);

    const answerForApi = answerText || '(No answer provided)';
    resetTranscript();

    // Add user answer to log
    setConversationLog(prev => [...prev, { role: 'user', text: answerForApi }]);

    try {
      const res = await fetch(`${BACKEND}/api/interview/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, answer: answerForApi }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || `Answer API ${res.status}`);
      }

      const data = await res.json();
      const score = data.evaluation?.overallScore;
      const category = currentQuestion?.category;

      // Annotate previous user bubble with score
      if (score !== undefined) {
        setConversationLog(prev => {
          const copy = [...prev];
          for (let i = copy.length - 1; i >= 0; i--) {
            if (copy[i].role === 'user' && copy[i].score === undefined) {
              copy[i] = { ...copy[i], score, category };
              break;
            }
          }
          return copy;
        });
      }

      // ── Interview complete ────────────────────────────────────────────────
      if (data.interviewComplete) {
        setVoiceState(VS.INTERVIEW_COMPLETE);
        setQuestionNumber(prev => prev + 1);

        const closing = data.closingMessage || 'Great job! Your interview is now complete.';
        setConversationLog(prev => [...prev, { role: 'ai', text: closing }]);

        // Fetch final report
        try {
          const finishRes = await fetch(`${BACKEND}/api/interview/finish`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }),
          });
          if (finishRes.ok) {
            const { report } = await finishRes.json();
            setResults({
              overallScore:        report.overallScore,
              technicalScore:      report.technicalScore,
              communicationScore:  report.communicationScore,
              confidenceScore:     report.confidenceScore,
              problemSolvingScore: report.problemSolvingScore,
              summary:             report.summary,
              learningPath:        report.learningPath || [],
              strengths:           report.strengths    || [],
              improvements:        report.improvements || [],
              questionFeedback:    report.questionFeedback || [],
            });
          }
        } catch (e) {
          console.warn('[VoiceInterview] Finish report error:', e.message);
        }

        speakWithVoice(closing, {
          onEnd: () => setTimeout(() => router.push('/interview/results'), 1200),
        });

        isSubmittingRef.current = false;
        return;
      }

      // ── Next question ─────────────────────────────────────────────────────
      if (data.nextQuestion) {
        const nq = data.nextQuestion;
        setCurrentQuestion(nq);
        setQuestionNumber(prev => prev + 1);
        setTotalQuestions(prev => Math.max(prev, nq.total || prev));

        setConversationLog(prev => [...prev, { role: 'ai', text: nq.question }]);

        // Speak next question → then auto-listen
        setTimeout(() => speakAndListen(nq.question), 500);
      }

    } catch (err) {
      console.error('[VoiceInterview] Submit error:', err);
      setNetworkError(`Network error: ${err.message}`);
      setVoiceState(VS.IDLE);
    } finally {
      isSubmittingRef.current = false;
    }
  }, [sessionId, transcript, currentQuestion, abortMic, stopDetecting, stopSpeaking,
      resetTranscript, speakAndListen, speakWithVoice, router, setResults]);

  // Wire submitAnswer ref for silence callback
  useEffect(() => {
    submitAnswerRef.current = handleSubmitAnswer;
  }, [handleSubmitAnswer]);

  // ── END INTERVIEW ──────────────────────────────────────────────────────────
  const handleEndInterview = async () => {
    if (!sessionId || isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    abortMic(); stopDetecting(); stopSpeaking();
    setVoiceState(VS.PROCESSING);
    setNetworkError(null);
    setShowEndDialog(false);

    try {
      const finishRes = await fetch(`${BACKEND}/api/interview/finish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      if (!finishRes.ok) throw new Error('Failed to finish interview');
      
      const { report } = await finishRes.json();
      setResults({
        overallScore:        report.overallScore,
        technicalScore:      report.technicalScore,
        communicationScore:  report.communicationScore,
        confidenceScore:     report.confidenceScore,
        problemSolvingScore: report.problemSolvingScore,
        summary:             report.summary,
        learningPath:        report.learningPath || [],
        strengths:           report.strengths    || [],
        improvements:        report.improvements || [],
        questionFeedback:    report.questionFeedback || [],
      });
      
      setVoiceState(VS.INTERVIEW_COMPLETE);
      const closing = 'Interview ended. Generating your results...';
      setConversationLog(prev => [...prev, { role: 'ai', text: closing }]);
      
      speakWithVoice(closing, {
        onEnd: () => setTimeout(() => router.push('/interview/results'), 1200),
      });

    } catch (e) {
      console.error('[VoiceInterview] Manual End error:', e);
      setNetworkError('Failed to generate final report.');
      setVoiceState(VS.IDLE);
      isSubmittingRef.current = false;
    }
  };

  // ── Manual mic toggle (fallback) ───────────────────────────────────────────
  const handleManualMicToggle = useCallback(() => {
    if (voiceState === VS.USER_LISTENING) {
      // Manual stop → submit
      stopListening();
      stopDetecting();
      setVoiceState(VS.SILENCE_DETECTED);
      setTimeout(() => handleSubmitAnswer(), 300);
    } else if (voiceState === VS.READY) {
      // User gesture gate — this click is the gesture Chrome needs
      speakAndListen(currentQuestion?.question || currentQuestion);
    } else if (voiceState === VS.THINKING) {
      // Skip thinking time — go straight to mic
      startListeningPhase();
    } else if (voiceState === VS.IDLE || voiceState === VS.AI_SPEAKING) {
      stopSpeaking();
      startListeningPhase();
    }
  }, [voiceState, stopListening, stopDetecting, stopSpeaking, startListeningPhase, handleSubmitAnswer, speakAndListen, currentQuestion]);

  // ─── Loading states ────────────────────────────────────────────────────────
  if (!isMounted || !role) return null;

  if (initStatus === 'loading') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-8 p-8">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center">
            <BrainCircuit className="w-11 h-11 text-primary" />
          </div>
          <div className="absolute inset-0 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <div className="absolute inset-[-6px] rounded-full border border-primary/30 border-t-transparent animate-spin [animation-duration:2s] [animation-direction:reverse]" />
        </div>
        <div className="text-center space-y-3 max-w-sm">
          <h2 className="text-2xl font-bold">Preparing Your Interview</h2>
          <div className="space-y-1">
            {['Analyzing resume', 'Generating questions', 'Setting up session'].map((s, i) => (
              <p key={s} className="text-sm text-muted-foreground animate-pulse" style={{ animationDelay: `${i * 200}ms` }}>
                {s}...
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (initStatus === 'failed') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 p-8 text-center">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>
        <h2 className="text-2xl font-bold">Failed to Start Session</h2>
        <p className="text-muted-foreground max-w-md text-sm">{initError}</p>
        <div className="flex gap-3 flex-wrap justify-center">
          <Button
            className="gap-2"
            onClick={() => { setInitStatus('idle'); setInitError(null); hasStarted.current = false; }}
          >
            <RotateCcw className="w-4 h-4" /> Retry
          </Button>
          <Link href="/interview/setup"><Button variant="outline">Back to Setup</Button></Link>
        </div>
      </div>
    );
  }

  // ─── Main Layout ───────────────────────────────────────────────────────────
  const meta    = VOICE_META[voiceState] || VOICE_META[VS.IDLE];
  const MetaIcon = meta.icon;

  const isAISpeaking    = voiceState === VS.AI_SPEAKING;
  const isThinkTime     = voiceState === VS.THINKING;
  const isUserListening = voiceState === VS.USER_LISTENING;
  const isProcessing    = voiceState === VS.PROCESSING || voiceState === VS.SILENCE_DETECTED;
  const isDone          = voiceState === VS.INTERVIEW_COMPLETE;

  const progressPct = totalQuestions > 0 ? Math.min(100, (questionNumber / totalQuestions) * 100) : 0;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <header className="border-b bg-background/95 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2 shrink-0">
            <BrainCircuit className="w-5 h-5 text-primary" />
            <span className="font-bold hidden sm:inline text-sm">Voice Interview</span>
          </div>

          {/* Progress bar */}
          <div className="flex-1 mx-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span className="hidden sm:inline">{role}</span>
              <span className="tabular-nums">{questionNumber}/{totalQuestions} questions</span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-700"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Timer + voice selector */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 text-muted-foreground text-sm">
              <Clock className="w-3.5 h-3.5" />
              {sessionStartTime && <ElapsedTimer startTime={sessionStartTime} />}
            </div>
            <VoiceSelector
              voices={voices}
              selectedVoiceName={selectedVoiceName}
              onSelect={handleVoiceSelect}
            />

            {/* Danger End Interview Button */}
            {!isDone && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setShowEndDialog(true)}
                className="gap-1.5 px-3 ml-2 text-xs h-9"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                End
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* ── End Interview Dialog Overlay ────────────────────────────────────── */}
      {showEndDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4 animate-in fade-in">
          <Card className="max-w-md w-full shadow-2xl border-border">
            <CardContent className="pt-8 pb-6 px-6 flex flex-col items-center text-center gap-5">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-destructive" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">End Interview?</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Your current interview will be completed and evaluated based on the answers provided so far.
                </p>
              </div>
              <div className="flex gap-3 w-full mt-2">
                <Button variant="outline" className="flex-1" onClick={() => setShowEndDialog(false)}>
                  Continue Interview
                </Button>
                <Button variant="destructive" className="flex-1" onClick={handleEndInterview} disabled={isSubmittingRef.current}>
                  {isSubmittingRef.current ? <Loader2 className="w-4 h-4 animate-spin" /> : 'End Interview'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Main ───────────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6 grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* ── LEFT: Conversation History ─────────────────────────────── */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Conversation</h3>
            <Badge variant="secondary" className="text-xs">{conversationLog.length} turns</Badge>
          </div>

          <div className="flex flex-col gap-3 overflow-y-auto max-h-[calc(100vh-220px)] pr-1 pb-2">
            {conversationLog.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-10 opacity-60">
                Interview will appear here...
              </div>
            ) : (
              conversationLog.map((entry, i) => (
                <ConvBubble key={i} entry={entry} />
              ))
            )}
          </div>

          {/* Candidate summary pill */}
          {candidateSummary && (
            <div className="mt-auto p-3 rounded-xl border bg-muted/20 text-xs text-muted-foreground leading-relaxed">
              <span className="font-semibold text-foreground block mb-1">Your Profile</span>
              <p className="line-clamp-3">{candidateSummary}</p>
            </div>
          )}
        </div>

        {/* ── RIGHT: Voice Interaction Hub ───────────────────────────── */}
        <div className="lg:col-span-3 flex flex-col gap-5">

          {/* Errors */}
          {networkError && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 flex items-start gap-2 text-sm animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <div className="flex-1">{networkError}</div>
              <button onClick={() => setNetworkError(null)} className="text-muted-foreground hover:text-foreground shrink-0 text-xs">✕</button>
            </div>
          )}

          {!isMicSupported && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/5 p-3 flex items-start gap-2 text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs">Chrome or Edge required for voice. Use the text input below.</p>
            </div>
          )}

          {/* AI Orb + Status Card */}
          <Card className="overflow-hidden">
            <CardContent className="py-8 flex flex-col items-center gap-5">

              <AIOrb state={voiceState} />

              {/* Status row */}
              <div className={`flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all duration-500 ${meta.bg} w-full max-w-xs justify-center`}>
                <div className={`relative`}>
                  <MetaIcon className={`w-5 h-5 ${meta.color} ${isProcessing ? 'animate-spin' : ''}`} />
                  <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-background ${meta.dot} ${isUserListening || isAISpeaking ? 'animate-pulse' : ''}`} />
                </div>
                <span className={`text-sm font-bold ${meta.color}`}>{meta.label}</span>
                {(isUserListening || isAISpeaking) && (
                  <div className="flex gap-0.5">
                    {[0, 1, 2].map(i => (
                      <span key={i} className={`w-1 h-1 rounded-full ${meta.dot} animate-bounce`}
                        style={{ animationDelay: `${i * 100}ms` }} />
                    ))}
                  </div>
                )}
              </div>

              {/* Audio level bars / Thinking Timer */}
              <div className="flex flex-col items-center gap-1">
                {isAISpeaking ? (
                  <>
                    <AudioBars level={40 + Math.random() * 30} active color="bg-violet-500" />
                    <p className="text-xs text-violet-500 font-medium">AI Interviewer Speaking</p>
                  </>
                ) : isThinkTime ? (
                  <ThinkingTimer
                    seconds={thinkingSeconds}
                    totalSeconds={THINKING_DURATION}
                    onSkip={startListeningPhase}
                  />
                ) : isUserListening ? (
                  <>
                    <AudioBars level={audioLevel} active color="bg-red-400" />
                    <div className="flex items-center gap-3">
                      <p className="text-xs text-red-500 font-medium">Recording Your Answer</p>
                      <SilenceCountdown ms={silenceCountdown} totalMs={SILENCE_THRESHOLD} />
                    </div>
                  </>
                ) : isProcessing ? (
                  <p className="text-xs text-sky-500 animate-pulse font-medium">AI is evaluating &amp; generating next question...</p>
                ) : (
                  <AudioBars level={0} active={false} color="bg-muted-foreground/30" />
                )}
              </div>

              {/* Manual controls row */}
              <div className="flex items-center gap-3 flex-wrap justify-center mt-1">

                {/* ── BEGIN INTERVIEW button (READY state — provides user gesture for Chrome TTS) */}
                {voiceState === VS.READY && (
                  <Button
                    size="lg"
                    className="gap-2.5 px-8 py-5 text-base font-bold shadow-lg bg-primary hover:bg-primary/90 animate-pulse"
                    onClick={() => speakAndListen(currentQuestion?.question || currentQuestion)}
                  >
                    <Play className="w-5 h-5 fill-current" />
                    Begin Interview
                  </Button>
                )}

                {/* Primary mic button (shown in all states except READY and THINKING) */}
                {voiceState !== VS.READY && !isThinkTime && (
                  <div className="flex items-center gap-3">
                    <button
                      onClick={handleManualMicToggle}
                      disabled={isProcessing || isDone}
                      className={`
                        w-14 h-14 rounded-full border-2 flex items-center justify-center
                        transition-all duration-300 shadow-md
                        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                        disabled:opacity-40 disabled:cursor-not-allowed
                        ${isUserListening
                          ? 'bg-red-500 border-red-400 text-white hover:bg-red-600'
                          : 'bg-background border-border hover:bg-primary hover:text-primary-foreground hover:border-primary'}
                      `}
                      aria-label={isUserListening ? 'Stop and submit' : 'Start speaking'}
                    >
                      {isUserListening
                        ? <Square className="w-5 h-5 fill-current" />
                        : <Mic className="w-5 h-5" />
                      }
                    </button>
                    {isUserListening && (
                      <Button onClick={handleManualMicToggle} variant="default" size="default" className="shadow-md h-12">
                        Submit Answer
                      </Button>
                    )}
                  </div>
                )}

                {/* Skip AI speech — goes to thinking phase first */}
                {isAISpeaking && (
                  <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => { stopSpeaking(); startThinkingPhase(); }}>
                    <Play className="w-3.5 h-3.5" /> Skip to Think
                  </Button>
                )}

                {/* Repeat current question */}
                {currentQuestion && !isAISpeaking && !isThinkTime && !isProcessing && !isDone && voiceState !== VS.READY && (
                  <Button size="sm" variant="ghost" className="gap-1.5 text-xs text-muted-foreground"
                    onClick={() => speakAndListen(currentQuestion.question || currentQuestion)}>
                    <Volume2 className="w-3.5 h-3.5" /> Repeat Q
                  </Button>
                )}

                {/* Pause / resume TTS */}
                {isAISpeaking && (
                  <Button size="icon" variant="ghost" className="h-9 w-9"
                    onClick={isPaused ? resumeSpeaking : pauseSpeaking}>
                    {isPaused ? <Play className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                  </Button>
                )}

              </div>
            </CardContent>
          </Card>

          {/* Live Transcript Card */}
          <Card>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Live Transcript</span>
                {isUserListening && (
                  <Badge variant="destructive" className="text-xs gap-1 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" /> REC
                  </Badge>
                )}
              </div>
              <div className={`min-h-[80px] rounded-xl border p-3 text-sm transition-all duration-300
                ${isUserListening ? 'border-red-300 bg-red-50/40 dark:border-red-800 dark:bg-red-900/10' : 'border-border bg-muted/20'}`}
              >
                {(transcript || interimTranscript) ? (
                  <span>
                    {transcript && <span className="text-foreground">{transcript}</span>}
                    {interimTranscript && <span className="text-muted-foreground italic"> {interimTranscript}</span>}
                  </span>
                ) : (
                  <span className="text-muted-foreground/60 italic text-xs">
                    {isUserListening ? 'Start speaking... your words will appear here.' : 'Waiting for your response...'}
                  </span>
                )}
              </div>
              {transcript && (
                <p className="text-xs text-muted-foreground text-right">
                  {transcript.split(' ').filter(Boolean).length} words · will auto-submit after {SILENCE_THRESHOLD / 1000}s of silence
                </p>
              )}
            </CardContent>
          </Card>

          {/* Text input fallback */}
          {!isMicSupported && (
            <Card>
              <CardContent className="p-4 space-y-3">
                <p className="text-xs font-medium text-muted-foreground">Type your answer (mic unavailable):</p>
                <textarea
                  className="w-full min-h-[90px] rounded-xl border bg-muted/30 p-3 text-sm resize-none outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Type your answer..."
                  id="text-fallback-answer"
                />
                <Button className="w-full gap-2" onClick={() => {
                  const el = document.getElementById('text-fallback-answer');
                  handleSubmitAnswer(el?.value || '');
                }}>
                  Submit Answer <ArrowRight className="w-4 h-4" />
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
