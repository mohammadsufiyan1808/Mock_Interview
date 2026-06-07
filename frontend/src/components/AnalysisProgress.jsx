import { Progress } from "@/components/ui/progress";
import { CheckCircle, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AnalysisProgress({ steps, currentStepIndex }) {
  const progressPercentage = (currentStepIndex / steps.length) * 100;

  return (
    <div className="space-y-6 w-full max-w-xl mx-auto">
      <Progress value={progressPercentage} className="h-2" />
      <div className="space-y-4">
        {steps.map((step, index) => {
          const isCompleted = index < currentStepIndex;
          const isCurrent = index === currentStepIndex;

          return (
            <div 
              key={index} 
              className={cn(
                "flex items-center gap-4 p-3 rounded-lg transition-colors",
                isCurrent ? "bg-primary/5 border border-primary/20" : "",
                !isCompleted && !isCurrent ? "opacity-50" : ""
              )}
            >
              {isCompleted ? (
                <CheckCircle className="w-6 h-6 text-primary" />
              ) : isCurrent ? (
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              ) : (
                <Circle className="w-6 h-6 text-muted-foreground" />
              )}
              <span className={cn(
                "text-sm font-medium",
                isCurrent ? "text-primary" : isCompleted ? "text-foreground" : "text-muted-foreground"
              )}>
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
