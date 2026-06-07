import { CheckCircle2 } from "lucide-react";

export default function InterviewTimeline() {
  const steps = [
    "Resume Uploaded",
    "Analysis Completed",
    "Interview Started",
    "Interview Completed",
    "Report Generated"
  ];

  return (
    <div className="py-6 px-2 overflow-x-auto no-scrollbar">
      <div className="relative flex justify-between min-w-[600px]">
        <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-primary/20 -translate-y-1/2 z-0" />
        {steps.map((step, idx) => (
          <div key={idx} className="relative z-10 flex flex-col items-center gap-3 bg-background px-4">
            <div className="bg-background rounded-full p-1 border-2 border-background">
              <CheckCircle2 className="w-6 h-6 text-primary" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground text-center max-w-[80px] leading-tight">
              {step}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
