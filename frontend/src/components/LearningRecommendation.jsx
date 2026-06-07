import { Card, CardContent } from "@/components/ui/card";
import { BookOpen, Clock } from "lucide-react";

export default function LearningRecommendation({ topic, reason, time }) {
  return (
    <Card className="hover:shadow-lg transition-all duration-300 group cursor-pointer border-primary/10 hover:border-primary/40 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-150" />
      <CardContent className="p-6 space-y-4 relative z-10">
        <div className="p-2.5 w-fit rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
          <BookOpen className="w-5 h-5" />
        </div>
        <h4 className="font-bold text-sm line-clamp-1">{topic}</h4>
        <p className="text-xs font-medium text-muted-foreground line-clamp-2 leading-relaxed">{reason}</p>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest pt-3 border-t">
          <Clock className="w-3 h-3 text-primary" /> {time}
        </div>
      </CardContent>
    </Card>
  );
}
