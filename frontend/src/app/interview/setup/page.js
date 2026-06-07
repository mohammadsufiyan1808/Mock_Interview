"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { UploadCloud, FileText, X, CheckCircle, Briefcase, Clock, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { useInterviewStore } from "@/store/interviewStore";

const roles = [
  "Software Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Java Developer",
  "Python Developer",
  "Data Analyst",
  "Data Scientist",
  "DevOps Engineer"
];

const interviewTypes = [
  { id: "technical", label: "Technical Round", desc: "Focus on coding and problem solving." },
  { id: "hr", label: "HR Round", desc: "Focus on behavioral and cultural fit." },
  { id: "mixed", label: "Mixed Round", desc: "A mix of technical and behavioral questions." }
];

const experienceLevels = [
  "Fresher",
  "0–2 Years",
  "2–5 Years",
  "5+ Years"
];

export default function SetupPage() {
  const router = useRouter();
  
  // Zustand State
  const role = useInterviewStore(state => state.setupData.role);
  const interviewType = useInterviewStore(state => state.setupData.interviewType);
  const experience = useInterviewStore(state => state.setupData.experienceLevel);
  const resumeData = useInterviewStore(state => state.resumeData);
  
  // Zustand Actions
  const setRole = useInterviewStore(state => state.setRole);
  const setInterviewType = useInterviewStore(state => state.setInterviewType);
  const setExperience = useInterviewStore(state => state.setExperienceLevel);
  const setResume = useInterviewStore(state => state.setResume);
  const removeResume = useInterviewStore(state => state.removeResume);

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setResume(acceptedFiles[0]);
    }
  }, [setResume]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
    },
    maxFiles: 1
  });

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleRemoveFile = (e) => {
    e.stopPropagation();
    removeResume();
  };

  const isFormValid = (resumeData.file || resumeData.fileName) && role && interviewType && experience;

  const handleAnalyze = () => {
    if (isFormValid) {
      router.push("/interview/analyze");
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground py-12 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Page Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Prepare Your Interview</h1>
          <p className="text-lg text-muted-foreground">Upload your resume and configure your interview settings.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Main Configuration */}
          <div className="md:col-span-2 space-y-8">
            
            {/* Resume Upload Section */}
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">1. Upload Resume</h2>
              <div 
                {...getRootProps()} 
                className={cn(
                  "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
                  isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50",
                  (resumeData.file || resumeData.fileName) ? "bg-muted/30" : ""
                )}
              >
                <input {...getInputProps()} />
                {!(resumeData.file || resumeData.fileName) ? (
                  <div className="flex flex-col items-center gap-3">
                    <UploadCloud className="w-10 h-10 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Click to upload or drag and drop</p>
                      <p className="text-xs text-muted-foreground">PDF or DOCX (max 5MB)</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-background border rounded-lg p-4 shadow-sm">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <FileText className="w-8 h-8 text-primary shrink-0" />
                      <div className="text-left overflow-hidden">
                        <p className="text-sm font-medium truncate">{resumeData.fileName}</p>
                        <p className="text-xs text-muted-foreground">{formatFileSize(resumeData.fileSize)}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={handleRemoveFile} className="shrink-0 text-muted-foreground hover:text-destructive">
                      <X className="w-5 h-5" />
                    </Button>
                  </div>
                )}
              </div>
            </section>

            {/* Target Role Section */}
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">2. Target Role</h2>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger className="w-full text-base py-6">
                  <SelectValue placeholder="Select a role..." />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((r) => (
                    <SelectItem key={r} value={r} className="text-base">{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </section>

            {/* Interview Type Section */}
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">3. Interview Type</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {interviewTypes.map((type) => (
                  <Card 
                    key={type.id} 
                    className={cn(
                      "cursor-pointer transition-all border-2",
                      interviewType === type.label ? "border-primary bg-primary/5 shadow-sm" : "border-transparent hover:border-border"
                    )}
                    onClick={() => setInterviewType(type.label)}
                  >
                    <CardHeader className="p-4">
                      <CardTitle className="text-lg flex items-center justify-between">
                        {type.label}
                        {interviewType === type.label && <CheckCircle className="w-5 h-5 text-primary" />}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">{type.desc}</CardDescription>
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </section>

            {/* Experience Level Section */}
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">4. Experience Level</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {experienceLevels.map((level) => (
                  <div 
                    key={level}
                    className={cn(
                      "border rounded-lg p-3 text-center cursor-pointer transition-colors text-sm font-medium",
                      experience === level ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-accent hover:text-accent-foreground"
                    )}
                    onClick={() => setExperience(level)}
                  >
                    {level}
                  </div>
                ))}
              </div>
            </section>

          </div>

          {/* Sidebar Summary */}
          <div className="md:col-span-1">
            <div className="sticky top-8 space-y-6">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle>Interview Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <FileText className="w-4 h-4" />
                      <span className="text-xs font-semibold uppercase tracking-wider">Resume</span>
                    </div>
                    <p className="text-sm font-medium break-words">
                      {resumeData.fileName ? resumeData.fileName : <span className="text-muted-foreground italic">Not uploaded</span>}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Briefcase className="w-4 h-4" />
                      <span className="text-xs font-semibold uppercase tracking-wider">Role</span>
                    </div>
                    <p className="text-sm font-medium">
                      {role || <span className="text-muted-foreground italic">Not selected</span>}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <Clock className="w-4 h-4" />
                      <span className="text-xs font-semibold uppercase tracking-wider">Type</span>
                    </div>
                    <p className="text-sm font-medium">
                      {interviewType || <span className="text-muted-foreground italic">Not selected</span>}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <CalendarDays className="w-4 h-4" />
                      <span className="text-xs font-semibold uppercase tracking-wider">Experience</span>
                    </div>
                    <p className="text-sm font-medium">
                      {experience || <span className="text-muted-foreground italic">Not selected</span>}
                    </p>
                  </div>

                </CardContent>
              </Card>

              <Button 
                size="lg" 
                className="w-full text-base font-semibold py-6"
                disabled={!isFormValid}
                onClick={handleAnalyze}
              >
                Analyze Resume
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
