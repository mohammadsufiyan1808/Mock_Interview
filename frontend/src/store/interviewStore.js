import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Initial state for the entire interview flow
const initialStoreState = {
  setupData: {
    role: '',
    interviewType: '',
    experienceLevel: ''
  },
  resumeData: {
    file: null, // Note: File objects are not serializable, handled in partialize
    fileName: '',
    fileSize: 0
  },
  analysisData: {
    rawText: '',
    skills: [],
    projects: [],
    education: '',
    experience: '',
    certifications: [],
    candidateProfile: null  // Full Groq analysis object — used for question generation
  },
  interviewData: {
    questions: [],
    currentQuestionIndex: 0,
    answers: {},
    questionFeedback: [],   // Per-question: { question, answer, evaluation }
    startTime: null,
    endTime: null
  },
  resultsData: {
    overallScore: null,
    technicalScore: null,
    communicationScore: null,
    confidenceScore: null,
    problemSolvingScore: null,
    strengths: [],
    improvements: [],
    questionFeedback: []
  }
};

export const useInterviewStore = create(
  persist(
    (set, get) => ({
      ...initialStoreState,

      // --- Setup Actions ---
      setRole: (role) => set((state) => ({ 
        setupData: { ...state.setupData, role } 
      })),
      setInterviewType: (interviewType) => set((state) => ({ 
        setupData: { ...state.setupData, interviewType } 
      })),
      setExperienceLevel: (experienceLevel) => set((state) => ({ 
        setupData: { ...state.setupData, experienceLevel } 
      })),

      // --- Resume Actions ---
      setResume: (file) => set((state) => ({
        resumeData: {
          file,
          fileName: file.name,
          fileSize: file.size
        }
      })),
      removeResume: () => set((state) => ({
        resumeData: {
          file: null,
          fileName: '',
          fileSize: 0
        }
      })),

      // --- Analysis Actions ---
      setAnalysisData: (data) => set((state) => ({
        analysisData: { ...state.analysisData, ...data }
      })),
      clearAnalysisData: () => set((state) => ({
        analysisData: initialStoreState.analysisData
      })),

      // --- Interview Actions ---
      loadQuestions: (questions) => set((state) => ({
        interviewData: { ...state.interviewData, questions }
      })),
      getCurrentQuestion: () => {
        const { questions, currentQuestionIndex } = get().interviewData;
        return questions[currentQuestionIndex] || null;
      },
      nextQuestion: () => set((state) => {
        const nextIndex = state.interviewData.currentQuestionIndex + 1;
        if (nextIndex < state.interviewData.questions.length) {
          return {
            interviewData: { ...state.interviewData, currentQuestionIndex: nextIndex }
          };
        }
        return state;
      }),
      appendQuestion: (newQuestion) => set((state) => ({
        interviewData: {
          ...state.interviewData,
          questions: [...state.interviewData.questions, newQuestion]
        }
      })),
      previousQuestion: () => set((state) => {
        const prevIndex = state.interviewData.currentQuestionIndex - 1;
        if (prevIndex >= 0) {
          return {
            interviewData: { ...state.interviewData, currentQuestionIndex: prevIndex }
          };
        }
        return state;
      }),
      submitAnswer: (questionId, answer) => set((state) => ({
        interviewData: {
          ...state.interviewData,
          answers: { ...state.interviewData.answers, [questionId]: answer }
        }
      })),
      storeEvaluation: (questionIndex, record) => set((state) => {
        const updated = [...(state.interviewData.questionFeedback || [])];
        updated[questionIndex] = record; // { question, answer, evaluation }
        return { interviewData: { ...state.interviewData, questionFeedback: updated } };
      }),
      startInterview: () => set((state) => ({
        interviewData: { ...state.interviewData, startTime: new Date().toISOString() }
      })),
      endInterview: () => set((state) => ({
        interviewData: { ...state.interviewData, endTime: new Date().toISOString() }
      })),

      // --- Results Actions ---
      setResults: (results) => set((state) => ({
        resultsData: { ...state.resultsData, ...results }
      })),
      clearResults: () => set((state) => ({
        resultsData: initialStoreState.resultsData
      })),

      // --- Global Actions ---
      resetInterview: () => set(() => ({
        ...initialStoreState
      }))
    }),
    {
      name: 'interview-storage', // Unique name for the item in localStorage
      partialize: (state) => {
        // Exclude the non-serializable File object from local storage persistence
        const { resumeData, ...rest } = state;
        return {
          ...rest,
          resumeData: {
            ...resumeData,
            file: null // The file object will need to be re-uploaded or ignored on reload
          }
        };
      }
    }
  )
);
