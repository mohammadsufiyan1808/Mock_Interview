import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Clock, PlayCircle } from "lucide-react";

export default function InterviewHeader({ currentQuestion, totalQuestions, timeRemaining }) {
  // If totalQuestions is 0 or undefined, default progress to 0 to prevent NaN
  const progress = totalQuestions ? Math.round((currentQuestion / totalQuestions) * 100) : 0;
  const remaining = totalQuestions ? totalQuestions - currentQuestion : 0;

  return (
    <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-6">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-sm font-medium">
            <span>Question {currentQuestion} of {totalQuestions}</span>
            <span className="text-muted-foreground ml-4">{progress}%</span>
          </div>
          <Progress value={progress} className="w-48 h-2" />
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <Badge variant="outline" className="text-xs bg-primary/5 text-primary border-primary/20 flex items-center gap-1">
            <PlayCircle className="w-3 h-3" /> Live
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {remaining} Remaining
          </Badge>
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm font-medium">
        <Clock className="w-4 h-4 text-muted-foreground" />
        <span className="tabular-nums">{timeRemaining}</span> Remaining
      </div>
    </header>
  );
}
