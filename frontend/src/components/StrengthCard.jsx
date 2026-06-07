import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle } from "lucide-react";

export function StrengthCard({ title, description }) {
  return (
    <Card className="border-green-500/20 bg-green-500/5 shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-5 flex gap-4 items-start">
        <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold text-green-700 dark:text-green-400 text-sm mb-1.5">{title}</h4>
          <p className="text-xs font-medium text-green-600/80 dark:text-green-300/80 leading-relaxed">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function ImprovementCard({ title, description, focusArea }) {
  return (
    <Card className="border-amber-500/20 bg-amber-500/5 shadow-sm hover:shadow-md transition-all">
      <CardContent className="p-5 flex gap-4 items-start">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="space-y-3 w-full">
          <div>
            <h4 className="font-bold text-amber-700 dark:text-amber-400 text-sm mb-1.5">{title}</h4>
            <p className="text-xs font-medium text-amber-600/80 dark:text-amber-300/80 leading-relaxed">{description}</p>
          </div>
          <div className="inline-flex text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-full">
            Focus: {focusArea}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
