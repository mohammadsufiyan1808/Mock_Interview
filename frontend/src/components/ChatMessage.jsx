import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function ChatMessage({ message }) {
  const isAI = message.role === "ai";

  return (
    <div className={cn("flex w-full gap-4", isAI ? "justify-start" : "justify-end")}>
      {isAI && (
        <Avatar className="w-8 h-8 shrink-0 mt-1">
          <AvatarFallback className="bg-primary text-primary-foreground text-xs">AI</AvatarFallback>
        </Avatar>
      )}
      
      <div className={cn(
        "flex flex-col max-w-[80%] gap-1",
        isAI ? "items-start" : "items-end"
      )}>
        <div className={cn(
          "px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap shadow-sm",
          isAI 
            ? "bg-card border text-card-foreground rounded-tl-sm" 
            : "bg-primary text-primary-foreground rounded-tr-sm"
        )}>
          {message.content}
        </div>
        <span className="text-[10px] text-muted-foreground px-1">{message.timestamp}</span>
      </div>

      {!isAI && (
        <Avatar className="w-8 h-8 shrink-0 mt-1">
          <AvatarFallback className="bg-secondary text-secondary-foreground text-xs">ME</AvatarFallback>
        </Avatar>
      )}
    </div>
  );
}
