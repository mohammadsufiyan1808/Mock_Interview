import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function QuestionBreakdown({ questions }) {
  return (
    <div className="space-y-5">
      {questions.map((q, idx) => (
        <Card key={idx} className="overflow-hidden shadow-sm hover:shadow-md transition-all border-muted">
          <div className="bg-muted/30 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b">
            <div className="font-semibold text-sm leading-relaxed">
              <span className="text-primary mr-2">Q{idx + 1}:</span>
              {q.question}
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <Badge variant="secondary" className="font-semibold tracking-wide">{q.difficulty}</Badge>
              <div className="font-black text-lg text-primary">{q.score}/10</div>
            </div>
          </div>
          <CardContent className="p-6 bg-card text-sm leading-relaxed font-medium space-y-4">
            {q.userAnswer && (
              <div className="text-foreground">
                <span className="font-bold text-foreground mr-2 bg-secondary text-secondary-foreground px-2 py-0.5 rounded">Your Answer:</span>
                {q.userAnswer}
              </div>
            )}
            <div className="text-muted-foreground">
              <span className="font-bold text-foreground mr-2 bg-primary/10 text-primary px-2 py-0.5 rounded">AI Feedback:</span>
              {q.feedback}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
