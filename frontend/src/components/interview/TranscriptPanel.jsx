'use client';

import { useState } from 'react';
import { Edit3, Check, X, Trash2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export default function TranscriptPanel({
  transcript,         // final transcript text
  interimText,        // live interim text while speaking
  isListening,
  onTranscriptChange, // callback when user edits transcript
  onReset,
  className,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState('');

  const displayText = transcript || '';
  const hasContent  = displayText.trim().length > 0 || (interimText?.trim().length > 0);

  const startEdit = () => {
    setEditValue(displayText);
    setIsEditing(true);
  };

  const saveEdit = () => {
    onTranscriptChange?.(editValue.trim());
    setIsEditing(false);
  };

  const cancelEdit = () => {
    setEditValue('');
    setIsEditing(false);
  };

  return (
    <div className={cn('flex flex-col h-full', className)}>

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">Your Answer</span>
          {isListening && (
            <Badge variant="destructive" className="text-xs gap-1 animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
              Live
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          {displayText && !isEditing && (
            <>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={startEdit} title="Edit transcript">
                <Edit3 className="w-3.5 h-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={onReset} title="Clear transcript">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
          {isEditing && (
            <>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600 hover:text-green-700" onClick={saveEdit} title="Save edit">
                <Check className="w-3.5 h-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={cancelEdit} title="Cancel edit">
                <X className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Transcript Body */}
      <div className={cn(
        'flex-1 min-h-[120px] rounded-xl border p-4 transition-all duration-300',
        isListening
          ? 'border-red-300 bg-red-50/50 dark:bg-red-900/10 dark:border-red-800'
          : 'border-border bg-muted/30'
      )}>
        {isEditing ? (
          <textarea
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            className="w-full h-full min-h-[100px] bg-transparent text-sm resize-none outline-none"
            placeholder="Edit your answer..."
            autoFocus
          />
        ) : hasContent ? (
          <div className="text-sm leading-relaxed">
            {/* Final transcript */}
            {displayText && (
              <span className="text-foreground">{displayText}</span>
            )}
            {/* Live interim text in muted style */}
            {interimText && (
              <span className="text-muted-foreground italic"> {interimText}</span>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center py-4">
            {isListening ? (
              <>
                <div className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <span
                      key={i}
                      className="w-2 h-2 rounded-full bg-red-400 animate-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">Listening... start speaking</p>
              </>
            ) : (
              <>
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                  <Edit3 className="w-4 h-4 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground">Your answer will appear here</p>
                <p className="text-xs text-muted-foreground/70">Click the microphone to start speaking</p>
              </>
            )}
          </div>
        )}
      </div>

      {/* Character count */}
      {displayText && (
        <div className="flex justify-end mt-1">
          <span className="text-xs text-muted-foreground">{displayText.split(' ').filter(Boolean).length} words</span>
        </div>
      )}
    </div>
  );
}
