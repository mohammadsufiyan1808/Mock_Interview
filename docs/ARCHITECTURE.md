# Architecture Documentation

## Frontend Architecture
The frontend is built on **Next.js (App Router)** and relies heavily on custom React hooks and Zustand for global state management.
- **App Router:** Manages the logical flow (`/setup` -> `/analyze` -> `/voice` -> `/results`).
- **Zustand Store (`useInterviewStore`):** Centralizes setup data, extracted resume text, session IDs, and final evaluation results to persist across page navigations.
- **Custom Hooks:** 
  - `useSpeechRecognition`: Manages the Web Speech API `SpeechRecognition` object, capturing transcripts and handling errors/resets.
  - `useSpeechSynthesis`: Manages the Web Speech API `speechSynthesis` object for the AI interviewer's voice.
  - `useSilenceDetection`: Monitors microphone input levels using the Web Audio API to auto-submit answers after 3 seconds of silence.

## Backend Architecture
The backend is an **Express.js API** providing a RESTful interface.
- **Controllers/Routes:** Handle HTTP requests and input validation.
- **Services:** Decoupled business logic. 
  - `resumeAnalysis.service.js`: Extracts and structures data from parsed PDF text.
  - `questionGeneration.service.js`: Calls the Groq API to generate an initial pool of tailored questions.
  - `interviewOrchestrator.service.js`: Manages the in-memory state of active interviews, dispensing questions, and accumulating answer evaluations.
  - `evaluation.service.js`: Evaluates candidate answers and generates final comprehensive reports.
- **Session Store:** An in-memory Map tying an active interview session to its generated questions and logs.

## AI Workflow
The system utilizes the **Groq API** (Llama 3 models) for high-speed inference.
1. **Resume Analysis:** Groq extracts skills, experience, and projects from messy PDF text.
2. **Question Generation:** Based on the role and resume, Groq generates a JSON array of 13 targeted questions (plus 2 hardcoded intro questions).
3. **Answer Evaluation:** Groq evaluates transcripts against the question, providing a score out of 10 and constructive feedback.
4. **Final Summary:** Groq summarizes the entire conversation, computing overall scores and identifying strengths and learning paths.

## Voice Workflow
The voice workflow uses a distinct state machine to manage the interaction loop smoothly.

```mermaid
stateDiagram-v2
    [*] --> READY: Load Session
    READY --> AI_SPEAKING: User Clicks Begin
    AI_SPEAKING --> THINKING: AI Finishes Speaking
    THINKING --> USER_LISTENING: 10s Timer Ends / Answer Now Clicked
    USER_LISTENING --> PROCESSING: 3s Silence / Submit Clicked
    PROCESSING --> AI_SPEAKING: Next Question Ready
    PROCESSING --> INTERVIEW_COMPLETE: Max Questions Reached
```

## State Management
- **Frontend State:** `voiceState` tracks the UI phases (`IDLE`, `READY`, `AI_SPEAKING`, `THINKING`, `USER_LISTENING`, `PROCESSING`, `INTERVIEW_COMPLETE`).
- **Backend State:** The `SessionStore` tracks `sessionId`, `candidateProfile`, `questions` (array), `currentQuestionIndex`, and `conversationLog`.

## Interview Lifecycle

```mermaid
flowchart TD
    A[Resume Upload] --> B[Resume Analysis]
    B --> C[Question Generation]
    C --> D[Voice Interview Loop]
    D --> E[Real-time Evaluation]
    E --> F{More Questions?}
    F -- Yes --> D
    F -- No --> G[Generate Final Report]
    G --> H[Results Page]
```
