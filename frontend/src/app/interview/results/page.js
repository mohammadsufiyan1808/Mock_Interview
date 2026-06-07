"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

import ResultsHero from "@/components/ResultsHero";
import QuestionBreakdown from "@/components/QuestionBreakdown";

import { Download, RefreshCw, LayoutDashboard, BrainCircuit, Loader2 } from "lucide-react";

import { useInterviewStore } from "@/store/interviewStore";

// ─── Per-question Score Row ────────────────────────────────────────────────────
function QuestionScoreRow({ record, index }) {
  const [expanded, setExpanded] = useState(false);
  const e = record.evaluation;
  const score = e?.overallScore ?? null;

  const scoreColor = score === null ? "bg-muted text-muted-foreground"
    : score >= 8 ? "bg-green-500/10 text-green-600 border-green-200"
    : score >= 5 ? "bg-amber-500/10 text-amber-600 border-amber-200"
    : "bg-red-500/10 text-red-600 border-red-200";

  return (
    <div className="border rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-start gap-4 p-4 text-left hover:bg-muted/30 transition-colors"
      >
        <div className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border ${scoreColor}`}>
          {score !== null ? score : "—"}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">{record.category || "Technical"}</Badge>
            <Badge variant={record.difficulty === "Hard" ? "destructive" : "secondary"} className="text-xs">{record.difficulty || "Medium"}</Badge>
            {score === null && <Badge variant="outline" className="text-xs text-muted-foreground">No Score</Badge>}
          </div>
          <p className="text-sm font-medium line-clamp-2">{record.question}</p>
        </div>
        <span className="text-muted-foreground text-xs shrink-0">{expanded ? "▲" : "▼"}</span>
      </button>

      {expanded && (
        <div className="border-t bg-muted/10 p-4 space-y-4 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">Your Answer</p>
            <p className="text-foreground/80 leading-relaxed">{record.answer || "No answer recorded."}</p>
          </div>

          {e?.idealAnswer && (
            <div className="p-3 bg-primary/5 rounded-lg border border-primary/10">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">Ideal Answer</p>
              <p className="text-foreground/80 leading-relaxed">{e.idealAnswer}</p>
            </div>
          )}

          {e?.feedback && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">AI Feedback</p>
              <p className="text-foreground/80 leading-relaxed italic">&ldquo;{e.feedback}&rdquo;</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Results Page ─────────────────────────────────────────────────────────
export default function ResultsPage() {
  const router = useRouter();

  const { endTime }    = useInterviewStore(state => state.interviewData);
  const setupData      = useInterviewStore(state => state.setupData);
  const resultsData    = useInterviewStore(state => state.resultsData);
  const resetInterview = useInterviewStore(state => state.resetInterview);

  useEffect(() => {
    if (!endTime && !resultsData) {
      router.push("/interview/setup");
    }
  }, [endTime, resultsData, router]);

  const handleRetake = (e) => {
    e.preventDefault();
    resetInterview();
    router.push("/interview/setup");
  };

  // ── Loading State ──────────────────────────────────────────────────────────
  if (!resultsData) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-foreground items-center justify-center space-y-6 p-8">
        <div className="w-20 h-20 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">Finalizing Your Results</h2>
          <p className="text-muted-foreground max-w-md animate-pulse">
            Our AI is still analyzing your answers. This may take a few seconds...
          </p>
        </div>
      </div>
    );
  }

  const scores = resultsData;
  const feedbackRows = (scores?.questionFeedback || []).filter(Boolean);

  return (
    <div className="min-h-screen bg-background text-foreground pb-24">

      {/* Top Nav */}
      <div className="border-b bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-bold text-xl flex items-center gap-2">
            <BrainCircuit className="w-6 h-6 text-primary" /> AI Interviewer
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="gap-2" onClick={handleRetake}>
              <RefreshCw className="w-4 h-4" /> Retake
            </Button>
            <Link href="/"><Button size="sm" className="gap-2"><LayoutDashboard className="w-4 h-4" /> Home</Button></Link>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 space-y-16">

        {/* Hero — overall score */}
        <section>
          <ResultsHero 
            score={scores.overallScore} 
            role={setupData?.role || "Candidate"} 
            date={new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            duration="Interview"
            grade={scores.overallScore >= 8 ? "Strong Candidate" : scores.overallScore >= 5 ? "Average Candidate" : "Needs Practice"}
          />
        </section>

        {/* AI Summary */}
        {scores.summary && (
          <section className="bg-primary/5 rounded-2xl p-6 sm:p-8 border border-primary/10">
            <h2 className="text-xl font-bold tracking-tight mb-3 text-primary flex items-center gap-2">
              <BrainCircuit className="w-5 h-5" /> Executive Summary
            </h2>
            <p className="text-foreground/80 leading-relaxed text-lg">
              {scores.summary}
            </p>
          </section>
        )}

        {/* Question Breakdown — real per-question scoring */}
        <section className="space-y-6 bg-muted/20 p-8 rounded-3xl border border-muted">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-bold tracking-tight">Question Breakdown</h2>
            <Badge variant="secondary">{feedbackRows.length} Questions</Badge>
          </div>
          {feedbackRows.length > 0 ? (
            <div className="space-y-3">
              {feedbackRows.map((record, i) => (
                <QuestionScoreRow key={i} record={record} index={i} />
              ))}
            </div>
          ) : (
            // Legacy fallback — use the old QuestionBreakdown component with mock feedback
            <QuestionBreakdown questions={scores.questionFeedback || []} />
          )}
        </section>

      </main>
    </div>
  );
}
