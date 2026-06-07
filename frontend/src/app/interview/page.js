import Link from "next/link";
import { Button } from "@/components/ui/button";
import FeatureCard from "@/components/FeatureCard";
import { FileText, Users, BrainCircuit, BarChart } from "lucide-react";

export default function InterviewLandingPage() {
  const features = [
    {
      title: "Resume-Based Questions",
      description: "Upload your resume and get tailored questions based on your experience and skills.",
      icon: <FileText className="w-10 h-10 text-primary mb-4" />,
    },
    {
      title: "Technical & HR Rounds",
      description: "Practice both technical problem-solving and behavioral HR interview scenarios.",
      icon: <Users className="w-10 h-10 text-primary mb-4" />,
    },
    {
      title: "AI Evaluation",
      description: "Receive instant, objective feedback from our advanced AI interviewer.",
      icon: <BrainCircuit className="w-10 h-10 text-primary mb-4" />,
    },
    {
      title: "Detailed Performance Reports",
      description: "Get comprehensive insights into your strengths and areas for improvement.",
      icon: <BarChart className="w-10 h-10 text-primary mb-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full max-w-5xl px-6 pt-24 pb-16 text-center flex flex-col items-center gap-6">
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight text-balance">
          AI Mock Interview
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl text-balance">
          Practice resume-based interviews with an AI interviewer and receive detailed feedback.
        </p>
        <Link href="/interview/setup" className="mt-4">
          <Button size="lg" className="text-lg px-8 py-6 rounded-full font-semibold shadow-lg hover:shadow-xl transition-all">
            Start Interview
          </Button>
        </Link>
      </section>

      {/* Features Section */}
      <section className="w-full max-w-6xl px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <FeatureCard 
              key={index} 
              title={feature.title} 
              description={feature.description} 
              icon={feature.icon} 
            />
          ))}
        </div>
      </section>
    </div>
  );
}
