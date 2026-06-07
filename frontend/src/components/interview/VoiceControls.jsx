'use client';

import { Mic, MicOff, Square, Send, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// ─── Animated Mic Ring ────────────────────────────────────────────────────────
function MicRing({ isListening, isSpeaking, isProcessing }) {
  const ringColor = isListening
    ? 'bg-red-500'
    : isSpeaking
    ? 'bg-violet-500'
    : isProcessing
    ? 'bg-amber-500'
    : 'bg-primary';

  return (
    <div className="relative flex items-center justify-center">
      {/* Outer pulse rings — visible only when active */}
      {(isListening || isSpeaking) && (
        <>
          <div className={cn('absolute w-40 h-40 rounded-full opacity-10 animate-ping', ringColor)} />
          <div className={cn('absolute w-32 h-32 rounded-full opacity-20 animate-ping [animation-delay:150ms]', ringColor)} />
        </>
      )}

      {/* Static glow ring */}
      <div className={cn(
        'absolute w-28 h-28 rounded-full opacity-20 transition-all duration-700',
        isListening ? 'bg-red-400 scale-110' :
        isSpeaking  ? 'bg-violet-400 scale-105' :
        isProcessing ? 'bg-amber-400 scale-100' :
        'bg-primary scale-90'
      )} />

      {/* Core mic button */}
      <button
        disabled={isSpeaking || isProcessing}
        className={cn(
          'relative z-10 w-24 h-24 rounded-full flex items-center justify-center',
          'border-4 shadow-2xl transition-all duration-300 select-none',
          'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring',
          isListening
            ? 'bg-red-500 border-red-400 hover:bg-red-600 text-white scale-105 cursor-pointer'
            : isSpeaking
            ? 'bg-violet-600 border-violet-400 text-white cursor-not-allowed opacity-80'
            : isProcessing
            ? 'bg-amber-500 border-amber-400 text-white cursor-wait animate-pulse'
            : 'bg-background border-border hover:bg-primary hover:text-primary-foreground hover:border-primary cursor-pointer'
        )}
      >
        {isListening
          ? <Mic className="w-10 h-10 text-white animate-pulse" />
          : isSpeaking
          ? <Volume2 className="w-10 h-10 text-white" />
          : isProcessing
          ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          : <Mic className="w-10 h-10" />
        }
      </button>
    </div>
  );
}

// ─── Waveform Bars (decorative) ───────────────────────────────────────────────
function WaveformBars({ active, color = 'bg-primary' }) {
  const bars = [3, 6, 9, 12, 8, 5, 11, 7, 4, 10, 6, 3];
  return (
    <div className="flex items-end gap-[3px] h-10">
      {bars.map((h, i) => (
        <div
          key={i}
          className={cn(
            'w-1.5 rounded-full transition-all',
            color,
            active ? 'opacity-90' : 'opacity-20'
          )}
          style={{
            height: active ? `${h * 3}px` : '6px',
            animationDelay: `${i * 80}ms`,
            transition: active ? `height ${0.2 + (i % 4) * 0.05}s ease-in-out` : 'height 0.3s ease-out',
          }}
        />
      ))}
    </div>
  );
}

// ─── Main VoiceControls Component ─────────────────────────────────────────────
export default function VoiceControls({
  voiceState,         // 'idle' | 'listening' | 'processing' | 'speaking'
  transcript,
  hasTranscript,
  isSpeechSupported,
  onStartListening,
  onStopListening,
  onSubmitAnswer,
  onStopSpeaking,
  onPauseSpeaking,
  onResumeSpeaking,
  isPaused,
  disabled = false,
}) {
  const isIdle       = voiceState === 'idle';
  const isListening  = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';
  const isSpeaking   = voiceState === 'speaking';

  const handleMicClick = () => {
    if (disabled || isProcessing || isSpeaking) return;
    if (isListening) {
      onStopListening();
    } else {
      onStartListening();
    }
  };

  return (
    <div className="flex flex-col items-center gap-8">

      {/* Waveform — AI speaking */}
      <div className="flex flex-col items-center gap-2">
        <WaveformBars active={isSpeaking} color="bg-violet-500" />
        {isSpeaking && (
          <span className="text-xs text-violet-500 font-medium animate-pulse">AI is speaking...</span>
        )}
      </div>

      {/* Central mic button with rings */}
      <button
        onClick={handleMicClick}
        disabled={disabled || isProcessing || isSpeaking}
        className="outline-none"
        aria-label={isListening ? 'Stop recording' : 'Start recording'}
      >
        <MicRing isListening={isListening} isSpeaking={isSpeaking} isProcessing={isProcessing} />
      </button>

      {/* Waveform — candidate speaking */}
      <div className="flex flex-col items-center gap-2">
        <WaveformBars active={isListening} color="bg-red-400" />
        {isListening && (
          <span className="text-xs text-red-500 font-medium animate-pulse">Recording your answer...</span>
        )}
      </div>

      {/* Action Buttons Row */}
      <div className="flex items-center gap-3 flex-wrap justify-center">
        {/* Stop listening & submit */}
        {isListening && (
          <Button
            variant="destructive"
            size="sm"
            className="gap-2"
            onClick={onStopListening}
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            Stop Recording
          </Button>
        )}

        {/* Submit transcript */}
        {hasTranscript && !isListening && !isProcessing && !isSpeaking && (
          <Button
            size="sm"
            className="gap-2 bg-green-600 hover:bg-green-700 text-white"
            onClick={onSubmitAnswer}
          >
            <Send className="w-3.5 h-3.5" />
            Submit Answer
          </Button>
        )}

        {/* AI speaking controls */}
        {isSpeaking && (
          <>
            <Button size="sm" variant="outline" className="gap-2" onClick={isPaused ? onResumeSpeaking : onPauseSpeaking}>
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              {isPaused ? 'Resume' : 'Pause'}
            </Button>
            <Button size="sm" variant="ghost" className="gap-2 text-muted-foreground" onClick={onStopSpeaking}>
              <VolumeX className="w-3.5 h-3.5" />
              Skip
            </Button>
          </>
        )}

        {/* Unsupported browser warning */}
        {!isSpeechSupported && (
          <Badge variant="destructive" className="text-xs">
            Speech recognition not supported — use Chrome or Edge
          </Badge>
        )}
      </div>
    </div>
  );
}
