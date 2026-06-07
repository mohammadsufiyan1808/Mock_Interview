import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Activity } from "lucide-react";
import NumberTicker from "./magicui/NumberTicker";

export default function MetricCard({ title, score, summary }) {
  return (
    <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-500 border-primary/10">
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000 pointer-events-none" />
      
      <CardContent className="p-6 relative z-10 space-y-5">
        <div className="flex justify-between items-start">
          <h3 className="font-semibold text-muted-foreground">{title}</h3>
          <div className="p-2 bg-primary/10 rounded-lg text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-500">
            <Activity className="w-4 h-4" />
          </div>
        </div>
        
        <div className="flex items-end gap-1">
          <NumberTicker value={score} className="text-4xl font-black text-foreground tabular-nums tracking-tighter" />
          <span className="text-2xl font-bold text-foreground mb-1">%</span>
          <TrendingUp className="w-5 h-5 text-green-500 mb-2 ml-auto" />
        </div>
        
        <Progress value={score} className="h-2 bg-muted/50" />
        
        <p className="text-xs text-muted-foreground font-medium">{summary}</p>
      </CardContent>
    </Card>
  );
}
