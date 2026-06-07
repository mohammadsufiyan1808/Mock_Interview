import { cn } from "@/lib/utils";

export default function TypingIndicator({ className }) {
  return (
    <div className={cn("flex items-center space-x-1 p-3 bg-muted/50 rounded-2xl w-fit", className)}>
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
    </div>
  );
}
