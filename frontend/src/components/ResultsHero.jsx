import { Card, CardContent } from "@/components/ui/card";
import NumberTicker from "./magicui/NumberTicker";
import { Sparkles, Calendar, Clock, Briefcase } from "lucide-react";

export default function ResultsHero({ score = 0, role = "Candidate", date = "", duration = "", grade = "Complete" }) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/10 via-background to-primary/5 border-2 border-primary/20 shadow-xl p-8 sm:p-12">
      <div className="absolute inset-0 bg-grid-black/[0.02] dark:bg-grid-white/[0.02]" />
      <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
        
        <div className="space-y-4 flex-1 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-bold border border-primary/20">
            <Sparkles className="w-4 h-4" /> {grade}
          </div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/60 pb-2">
            Interview Complete
          </h1>
          
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-muted-foreground text-sm font-medium mt-4">
            <div className="flex items-center gap-2"><Briefcase className="w-4 h-4" /> {role}</div>
            {date && <div className="flex items-center gap-2"><Calendar className="w-4 h-4" /> {date}</div>}
            {duration && <div className="flex items-center gap-2"><Clock className="w-4 h-4" /> {duration}</div>}
          </div>
        </div>

        <div className="flex flex-col items-center justify-center w-56 h-56 rounded-full border-[12px] border-primary/20 bg-background shadow-2xl relative shrink-0">
          <div className="absolute inset-[-12px] rounded-full border-t-[12px] border-primary animate-spin" style={{ animationDuration: '4s' }} />
          <div className="flex items-baseline text-primary">
            <NumberTicker value={score * 10} className="text-7xl font-black tabular-nums tracking-tighter" />
            <span className="text-3xl font-bold text-muted-foreground/50">/100</span>
          </div>
          <span className="text-sm font-bold uppercase tracking-widest text-muted-foreground mt-1">Overall Score</span>
        </div>

      </div>
    </div>
  );
}
