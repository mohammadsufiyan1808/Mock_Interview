'use client';

import { cn } from '@/lib/utils';
import { Mic, Volume2, Loader2, CheckCircle2, BrainCircuit } from 'lucide-react';

const STATUS_CONFIG = {
  idle: {
    icon:        Mic,
    label:       'Ready',
    sublabel:    'Tap the mic to answer',
    color:       'text-muted-foreground',
    bgColor:     'bg-muted',
    dotColor:    'bg-muted-foreground',
    animate:     false,
  },
  listening: {
    icon:        Mic,
    label:       'Recording',
    sublabel:    'Speak your answer clearly',
    color:       'text-red-500',
    bgColor:     'bg-red-500/10',
    dotColor:    'bg-red-500',
    animate:     true,
  },
  processing: {
    icon:        BrainCircuit,
    label:       'Processing',
    sublabel:    'AI is thinking...',
    color:       'text-amber-500',
    bgColor:     'bg-amber-500/10',
    dotColor:    'bg-amber-500',
    animate:     true,
  },
  speaking: {
    icon:        Volume2,
    label:       'Speaking',
    sublabel:    'AI is asking a question',
    color:       'text-violet-500',
    bgColor:     'bg-violet-500/10',
    dotColor:    'bg-violet-500',
    animate:     true,
  },
  complete: {
    icon:        CheckCircle2,
    label:       'Complete',
    sublabel:    'Interview finished',
    color:       'text-green-500',
    bgColor:     'bg-green-500/10',
    dotColor:    'bg-green-500',
    animate:     false,
  },
};

export default function VoiceStatusIndicator({
  status = 'idle',   // 'idle' | 'listening' | 'processing' | 'speaking' | 'complete'
  questionNumber,
  totalQuestions,
  className,
}) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.idle;
  const Icon   = config.icon;

  return (
    <div className={cn('flex items-center gap-4 p-4 rounded-2xl border transition-all duration-500', config.bgColor, className)}>

      {/* Animated Status Dot */}
      <div className="relative shrink-0">
        <div className={cn(
          'w-10 h-10 rounded-full flex items-center justify-center',
          config.bgColor,
        )}>
          {status === 'processing'
            ? <Loader2 className={cn('w-5 h-5 animate-spin', config.color)} />
            : <Icon className={cn('w-5 h-5', config.color)} />
          }
        </div>
        {/* Live dot indicator */}
        <span className={cn(
          'absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background',
          config.dotColor,
          config.animate ? 'animate-pulse' : ''
        )} />
      </div>

      {/* Labels */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={cn('text-sm font-bold', config.color)}>{config.label}</span>
          {config.animate && (
            <span className="flex gap-0.5">
              {[0, 1, 2].map(i => (
                <span
                  key={i}
                  className={cn('w-1 h-1 rounded-full', config.dotColor, 'animate-bounce')}
                  style={{ animationDelay: `${i * 100}ms` }}
                />
              ))}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground truncate">{config.sublabel}</p>
      </div>

      {/* Question counter */}
      {questionNumber !== undefined && totalQuestions !== undefined && (
        <div className="shrink-0 text-right">
          <div className="text-xs text-muted-foreground">Question</div>
          <div className="text-sm font-bold tabular-nums">{questionNumber} / {totalQuestions}</div>
          {/* Progress bar */}
          <div className="w-16 h-1 bg-muted rounded-full mt-1 overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-700"
              style={{ width: `${(questionNumber / totalQuestions) * 100}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
