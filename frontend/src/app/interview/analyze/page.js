"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Code, FileBadge, CheckCircle2, Loader2, AlertCircle } from "lucide-react";

import SkillBadge from "@/components/SkillBadge";
import ProjectCard from "@/components/ProjectCard";
import InterviewSummary from "@/components/InterviewSummary";

import { useInterviewStore } from "@/store/interviewStore";
import { mockAnalysis } from "@/data/mockAnalysis";
import { mockQuestions } from "@/data/mockQuestions";

// ─── Pipeline Steps ────────────────────────────────────────────────────────────
const PIPELINE_STEPS = [
  { id: "upload",    label: "Reading Resume",               desc: "Extracting text from your document" },
  { id: "analyze",   label: "Analyzing Candidate Profile",  desc: "AI is identifying your skills & experience" },
  { id: "questions", label: "Generating Interview Questions", desc: "Building your personalized question set" },
  { id: "prepare",   label: "Preparing Interview Session",  desc: "Setting up your AI interview environment" },
];

// ─── Step Indicator ────────────────────────────────────────────────────────────
function StepIndicator({ steps, currentStepIndex, error }) {
  return (
    <div className="space-y-3">
      {steps.map((step, idx) => {
        const isDone    = idx < currentStepIndex;
        const isActive  = idx === currentStepIndex;
        const isPending = idx > currentStepIndex;

        return (
          <div key={step.id} className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0">
              {isDone ? (
                <CheckCircle2 className="w-5 h-5 text-green-500" />
              ) : isActive && error ? (
                <AlertCircle className="w-5 h-5 text-destructive" />
              ) : isActive ? (
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              ) : (
                <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${isPending ? "text-muted-foreground" : isActive && error ? "text-destructive" : "text-foreground"}`}>
                {step.label}
              </p>
              {isActive && (
                <p className={`text-xs mt-0.5 ${error ? "text-destructive/80" : "text-muted-foreground"}`}>
                  {error || step.desc}
                </p>
              )}
            </div>
            {isDone && (
              <span className="text-xs text-green-500 font-medium shrink-0">Done</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function AnalyzePage() {
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [pipelineError, setPipelineError] = useState(null);
  const hasRun = useRef(false);

  // Zustand State
  const role          = useInterviewStore(state => state.setupData.role);
  const interviewType = useInterviewStore(state => state.setupData.interviewType);
  const expLevel      = useInterviewStore(state => state.setupData.experienceLevel);
  const resumeData    = useInterviewStore(state => state.resumeData);
  const analysisData  = useInterviewStore(state => state.analysisData);
  const isSetupValid  = useInterviewStore(state => state.setupData.role !== "");

  // Zustand Actions
  const setAnalysisData = useInterviewStore(state => state.setAnalysisData);
  const loadQuestions   = useInterviewStore(state => state.loadQuestions);

  useEffect(() => { setIsMounted(true); }, []);

  // Navigation Guard
  useEffect(() => {
    if (isMounted && !isSetupValid) router.push("/interview/setup");
  }, [isMounted, isSetupValid, router]);

  // ─── Full Pipeline ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isMounted || !isSetupValid || hasRun.current) return;
    hasRun.current = true;

    const BACKEND = "http://localhost:5001";

    const runPipeline = async () => {
      setPipelineError(null);

      // ── STEP 0: Upload & Parse Resume ──────────────────────────────────────
      setCurrentStep(0);
      let resumeText = null;

      if (resumeData.file) {
        try {
          const formData = new FormData();
          formData.append("resume", resumeData.file);
          const res = await fetch(`${BACKEND}/api/resume/upload`, { method: "POST", body: formData });
          if (res.ok) {
            const data = await res.json();
            resumeText = data.text || null;
          } else {
            console.warn("[Pipeline] Upload failed, will use mock data.");
          }
        } catch (err) {
          console.warn("[Pipeline] Upload error:", err.message);
        }
      }

      // ── STEP 1: Groq Resume Analysis ──────────────────────────────────────
      setCurrentStep(1);
      let candidateProfile = null;

      if (resumeText) {
        try {
          const res = await fetch(`${BACKEND}/api/resume/analyze`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ resumeText, targetRole: role }),
          });
          if (res.ok) {
            const data = await res.json();
            candidateProfile = data.analysis;
          } else {
            console.warn("[Pipeline] Analysis failed.");
          }
        } catch (err) {
          console.warn("[Pipeline] Analysis error:", err.message);
        }
      }

      // Map candidateProfile → analysisData shape (or fallback to mock)
      if (candidateProfile) {
        setAnalysisData({
          rawText: resumeText || "",
          skills: candidateProfile.skills || [],
          projects: (candidateProfile.projects || []).map(p => ({ title: p.name, description: p.description })),
          education: (candidateProfile.education || []).join(", "),
          experience: candidateProfile.experienceLevel || expLevel,
          certifications: [],
          candidateProfile,
        });
      } else {
        setAnalysisData({ ...mockAnalysis, candidateProfile: null });
      }

      // ── STEP 2: Generate Questions ────────────────────────────────────────
      setCurrentStep(2);
      let generatedQuestions = null;

      const profileForQGen = candidateProfile || {
        candidateSummary: `${expLevel} ${role}`,
        skills: mockAnalysis.skills,
        technologies: mockAnalysis.skills,
        projects: mockAnalysis.projects.map(p => ({ name: p.title, description: p.description, technologies: [] })),
        experienceLevel: expLevel,
        strengths: [],
        potentialWeaknesses: [],
        recommendedInterviewFocus: [role],
      };

      try {
        const res = await fetch(`${BACKEND}/api/interview/generate-questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role,
            interviewType: interviewType || "Technical",
            experienceLevel: expLevel || "Fresher",
            candidateProfile: profileForQGen,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.questions && data.questions.length >= 5) {
            generatedQuestions = data.questions;
          }
        } else {
          const err = await res.json();
          console.warn("[Pipeline] Question generation failed:", err?.error?.message);
        }
      } catch (err) {
        console.warn("[Pipeline] Question generation error:", err.message);
      }

      // Fallback to mock questions
      loadQuestions(generatedQuestions || mockQuestions);

      // ── STEP 3: Prepare ────────────────────────────────────────────────────
      setCurrentStep(3);
      await new Promise(r => setTimeout(r, 800)); // Brief moment for UX

      setCurrentStep(PIPELINE_STEPS.length); // signal completion
      setIsComplete(true);
    };

    runPipeline().catch(err => {
      console.error("[Pipeline] Fatal error:", err);
      setPipelineError(err.message || "An unexpected error occurred.");
      // Fallback so user isn't stuck
      setAnalysisData(mockAnalysis);
      loadQuestions(mockQuestions);
      setCurrentStep(PIPELINE_STEPS.length);
      setIsComplete(true);
    });
  }, [isMounted, isSetupValid]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isMounted || !isSetupValid) return null;

  const displayStep = Math.min(currentStep, PIPELINE_STEPS.length - 1);

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6 flex flex-col items-center">

      {/* Header */}
      <div className="text-center space-y-2 mb-10 mt-8">
        <h1 className="text-4xl font-bold tracking-tight">Analyzing Your Resume</h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto">
          Our AI is extracting skills, projects, and experience to create a personalized interview.
        </p>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8">

        {/* Left/Main Column */}
        <div className="md:col-span-2 space-y-8">

          {/* Pipeline Progress */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle>
                {isComplete
                  ? <span className="flex items-center gap-2 text-green-600"><CheckCircle2 className="w-5 h-5" /> Analysis Complete</span>
                  : "AI Processing Pipeline"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StepIndicator
                steps={PIPELINE_STEPS}
                currentStepIndex={isComplete ? PIPELINE_STEPS.length : displayStep}
                error={pipelineError && !isComplete ? PIPELINE_STEPS[displayStep]?.label + " failed — using fallback data." : null}
              />
              {!isComplete && (
                <div className="mt-4 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-700 ease-in-out"
                    style={{ width: `${(currentStep / PIPELINE_STEPS.length) * 100}%` }}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Resume Insights */}
          <Card className="shadow-sm min-h-[300px]">
            <CardHeader>
              <CardTitle>Resume Insights</CardTitle>
            </CardHeader>
            <CardContent>
              {!isComplete ? (
                <div className="space-y-6 animate-pulse">
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-1/4" />
                    <div className="flex gap-2">
                      <div className="h-8 bg-muted rounded w-16" />
                      <div className="h-8 bg-muted rounded w-20" />
                      <div className="h-8 bg-muted rounded w-16" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-1/4" />
                    <div className="h-20 bg-muted rounded w-full" />
                    <div className="h-20 bg-muted rounded w-full" />
                  </div>
                </div>
              ) : (
                <div className="space-y-8 animate-in fade-in duration-500">

                  {/* AI Summary */}
                  {analysisData.candidateProfile?.candidateSummary && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">AI Summary</h3>
                      <p className="text-sm leading-relaxed text-foreground/90 bg-muted/40 p-3 rounded-lg border border-muted">
                        {analysisData.candidateProfile.candidateSummary}
                      </p>
                    </div>
                  )}

                  {/* Skills */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Code className="w-4 h-4" /> Skills Detected
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {analysisData.skills.length > 0
                        ? analysisData.skills.map(skill => <SkillBadge key={skill} skill={skill} />)
                        : <span className="text-sm text-muted-foreground">No explicit skills extracted.</span>}
                    </div>
                  </div>

                  {/* Projects */}
                  {analysisData.projects.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <Code className="w-4 h-4" /> Projects Detected
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {analysisData.projects.map((p, idx) => (
                          <ProjectCard key={idx} title={p.title} description={p.description} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Certifications */}
                  {analysisData.certifications?.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <FileBadge className="w-4 h-4" /> Certifications
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {analysisData.certifications.map(cert => <SkillBadge key={cert} skill={cert} />)}
                      </div>
                    </div>
                  )}

                  {/* Education & Experience */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <GraduationCap className="w-4 h-4" /> Education
                      </h3>
                      <p className="text-sm whitespace-pre-wrap line-clamp-4">{analysisData.education || "Not specified"}</p>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <Code className="w-4 h-4" /> Experience Level
                      </h3>
                      <p className="text-sm">{analysisData.experience || expLevel || "Not specified"}</p>
                    </div>
                  </div>

                  {/* AI Strengths */}
                  {analysisData.candidateProfile?.strengths?.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Strengths Identified</h3>
                      <ul className="space-y-1">
                        {analysisData.candidateProfile.strengths.map((s, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                </div>
              )}
            </CardContent>
          </Card>

        </div>

        {/* Right Column / Summary */}
        <div className="md:col-span-1 space-y-6">
          <div className="sticky top-8 space-y-6">
            {!isComplete ? (
              <Card className="border-2 border-muted shadow-sm">
                <CardHeader>
                  <CardTitle className="text-muted-foreground flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {PIPELINE_STEPS[displayStep]?.label || "Preparing..."}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 animate-pulse">
                  <div className="h-4 bg-muted rounded w-1/2" />
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-2/3" />
                  <div className="h-20 bg-muted rounded w-full mt-4" />
                </CardContent>
              </Card>
            ) : (
              <div className="animate-in slide-in-from-right-4 fade-in duration-500 space-y-6">
                <InterviewSummary
                  role={role}
                  questionsCount={15}
                  duration="30 Minutes"
                  difficulty={expLevel === "Senior" || expLevel === "Mid-Level" ? "Hard" : "Medium"}
                  focusAreas={
                    analysisData.candidateProfile?.recommendedInterviewFocus?.slice(0, 4) ||
                    [role, "System Design", "Soft Skills", "Projects Discussion"]
                  }
                />
                <div className="flex flex-col gap-3">
                  <Button
                    size="lg"
                    className="w-full text-lg font-semibold py-6"
                    onClick={() => router.push("/interview/voice")}
                  >
                    Start Interview
                  </Button>
                  <Link href="/interview/setup" className="w-full">
                    <Button variant="outline" size="lg" className="w-full text-lg font-semibold py-6">
                      Back to Setup
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
