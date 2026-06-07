import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HelpCircle, Target } from "lucide-react";

export default function CurrentQuestion({ question }) {
  if (!question) return null;

  // The question could either be a structured object or a raw string if fallback
  const isStructured = typeof question === "object" && question !== null;
  const text = isStructured ? question.question : question;
  const category = isStructured ? question.category : null;
  const difficulty = isStructured ? question.difficulty : null;
  const expectedFocus = isStructured ? question.expectedFocus : null;

  return (
    <Card className="border-primary/20 bg-primary/5 shadow-sm">
      <CardContent className="p-4 flex flex-col gap-3">
        <div className="flex gap-4 items-start">
          <HelpCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-wider text-primary/80">Current Question</div>
              {isStructured && (
                <div className="flex gap-2">
                  {category && <Badge variant="outline" className="bg-background">{category}</Badge>}
                  {difficulty && (
                    <Badge variant={difficulty === "Hard" ? "destructive" : difficulty === "Medium" ? "secondary" : "outline"}>
                      {difficulty}
                    </Badge>
                  )}
                </div>
              )}
            </div>
            <p className="text-sm font-medium leading-relaxed">{text}</p>
          </div>
        </div>
        
        {expectedFocus && (
          <div className="pl-9">
            <div className="flex items-start gap-2 bg-background/60 p-2 rounded-md border border-primary/10">
              <Target className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground mr-1">Focus Area:</span>
                {expectedFocus}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
