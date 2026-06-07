import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, Clock, HelpCircle, Target } from "lucide-react";

export default function InterviewSummary({ role, questionsCount, duration, difficulty, focusAreas }) {
  return (
    <Card className="border-2 border-primary/20 shadow-md bg-card">
      <CardHeader className="bg-primary/5 border-b pb-4">
        <CardTitle className="flex items-center gap-2 text-xl">
          <Brain className="w-6 h-6 text-primary" />
          AI Interview Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-6 space-y-6">
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Target className="w-3 h-3" /> Target Role
            </div>
            <div className="font-semibold">{role}</div>
          </div>
          
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <HelpCircle className="w-3 h-3" /> Questions
            </div>
            <div className="font-semibold">{questionsCount}</div>
          </div>
          
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Clock className="w-3 h-3" /> Duration
            </div>
            <div className="font-semibold">{duration}</div>
          </div>
          
          <div className="space-y-1">
            <div className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Brain className="w-3 h-3" /> Difficulty
            </div>
            <div className="font-semibold">{difficulty}</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Interview Focus</div>
          <ul className="list-disc list-inside text-sm space-y-1">
            {focusAreas.map((area, idx) => (
              <li key={idx} className="text-foreground">{area}</li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
