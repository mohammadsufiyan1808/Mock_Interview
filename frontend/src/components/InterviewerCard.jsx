import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Brain, Code, Layers } from "lucide-react";
import TypingIndicator from "./TypingIndicator";

export default function InterviewerCard({ status }) {
  return (
    <Card className="shadow-sm border overflow-hidden">
      <div className="bg-primary/5 p-6 flex flex-col items-center justify-center text-center border-b">
        <div className="relative mb-4">
          <Avatar className="w-24 h-24 border-4 border-background shadow-sm">
            <AvatarImage src="/ai-avatar.png" />
            <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">AI</AvatarFallback>
          </Avatar>
          <span className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 border-2 border-background rounded-full"></span>
        </div>
        <h2 className="text-lg font-bold">AI Technical Interviewer</h2>
        <p className="text-sm text-muted-foreground">Senior Software Engineer</p>
      </div>
      <CardContent className="p-4 space-y-4">
        
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
          <span className="text-sm font-medium">Status</span>
          <div className="flex items-center gap-2">
            {status === "Thinking" && <TypingIndicator className="p-1 bg-transparent" />}
            <Badge variant="secondary" className="text-xs">{status}</Badge>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Focus Areas</span>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="text-xs gap-1"><Code className="w-3 h-3" /> Backend</Badge>
            <Badge variant="outline" className="text-xs gap-1"><Layers className="w-3 h-3" /> System Design</Badge>
            <Badge variant="outline" className="text-xs gap-1"><Brain className="w-3 h-3" /> Projects</Badge>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
