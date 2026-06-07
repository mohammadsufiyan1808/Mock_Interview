import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Activity } from "lucide-react";

export default function InterviewMetrics() {
  const metrics = [
    { label: "Communication", value: 85 },
    { label: "Technical", value: 70 },
    { label: "Confidence", value: 90 },
    { label: "Problem Solving", value: 65 }
  ];

  return (
    <Card className="shadow-sm border">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" /> Live Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {metrics.map(m => (
          <div key={m.label} className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{m.label}</span>
              <span className="font-medium">{m.value}%</span>
            </div>
            <Progress value={m.value} className="h-1.5" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
