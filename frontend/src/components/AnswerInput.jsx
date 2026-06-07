import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Mic, Send, Trash2 } from "lucide-react";

export default function AnswerInput({ onSubmit, disabled }) {
  const [answer, setAnswer] = useState("");
  const [isRecording, setIsRecording] = useState(false);

  const handleSubmit = () => {
    if (answer.trim()) {
      onSubmit(answer);
      setAnswer("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex flex-col gap-3 bg-card p-4 border-t">
      <div className="relative flex items-end gap-2">
        <div className="relative flex-1">
          <Textarea 
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your answer here..."
            className="min-h-[80px] resize-none pr-12 text-sm pb-8"
            disabled={disabled || isRecording}
          />
          <div className="absolute bottom-2 left-3 text-[10px] text-muted-foreground">
            {answer.length} characters
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="absolute bottom-1 right-1 text-muted-foreground hover:text-destructive h-8 w-8"
            onClick={() => setAnswer("")}
            disabled={!answer || disabled || isRecording}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex flex-col gap-2 shrink-0">
          <Button 
            variant={isRecording ? "destructive" : "outline"}
            size="icon"
            className="h-10 w-10 shrink-0 rounded-full transition-all"
            onClick={() => setIsRecording(!isRecording)}
            disabled={disabled}
            title={isRecording ? "Stop Recording" : "Use Voice"}
          >
            <Mic className={`w-4 h-4 ${isRecording ? "animate-pulse" : ""}`} />
          </Button>
          <Button 
            size="icon"
            className="h-10 w-10 shrink-0 rounded-full shadow-md transition-all"
            onClick={handleSubmit}
            disabled={!answer.trim() || disabled || isRecording}
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      {isRecording && (
        <div className="text-xs flex items-center justify-center gap-2 text-destructive animate-pulse font-medium">
          <div className="w-2 h-2 rounded-full bg-destructive"></div> Recording Voice...
        </div>
      )}
    </div>
  );
}
