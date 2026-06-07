# AI Mock Interview Feature

## Feature Overview
The AI Mock Interview feature is a comprehensive, voice-enabled interview simulation module. It analyzes candidate resumes, generates tailored technical and behavioral questions using Groq AI, and conducts a fully interactive voice interview. The system provides real-time speech recognition, thinking time pauses, and post-interview detailed feedback.

## Key Capabilities
- **Resume Parsing & Analysis:** Upload and extract information from PDF resumes.
- **Dynamic Question Generation:** Custom questions based on the candidate's resume, selected role, and experience level.
- **Voice Interaction:** Web Speech API integration for realistic text-to-speech AI interviewing and speech-to-text candidate answers.
- **Thinking Time:** Built-in 10-second countdown to allow candidates to formulate their answers before recording begins.
- **Real-time Evaluation:** Answers are evaluated instantly by AI to provide scores and adaptive feedback.
- **Comprehensive Results:** Detailed summary report including overall score, technical and communication scores, strengths, and actionable learning paths.

## Tech Stack
**Frontend:** Next.js (React), Tailwind CSS, Zustand (State Management), Web Speech API, Lucide React (Icons), `shadcn/ui` components.
**Backend:** Node.js, Express, Multer (File Uploads), `pdf-parse` (PDF Extraction), Groq SDK (LLM integration).

## Folder Structure
```text
/backend
  ├── src/
  │    ├── routes/      # Express API routes
  │    ├── services/    # Business logic (Groq API, state orchestrators)
  │    ├── utils/       # Helpers (PDF parsing)
  │    └── server.js    # Entry point
/frontend
  ├── src/
  │    ├── app/         # Next.js App Router pages (interview flow)
  │    ├── components/  # Reusable UI components
  │    ├── hooks/       # Custom React hooks (speech, silence detection)
  │    ├── store/       # Zustand state management
  │    └── lib/         # Utility functions
/docs                 # Documentation files
```

## Setup Instructions
Please refer to [ENVIRONMENT_SETUP.md](./docs/ENVIRONMENT_SETUP.md) for detailed instructions on required environment variables and dependencies.

## Run Instructions
**Backend:**
```bash
cd backend
npm install
npm start
```
*Runs on port 5001 by default.*

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```
*Runs on port 3000 by default.*

## Known Limitations
- **Browser Compatibility:** Voice features (Speech Recognition) are fully supported only on Chrome and Edge. A text fallback is provided for unsupported browsers.
- **Rate Limits:** Heavily depends on Groq API limits. Fallback mechanisms are in place, but concurrent heavy usage may trigger rate limits.
- **Ephemeral State:** Currently uses in-memory session storage. A database integration is required for production persistence.

## Future Improvements
- Integrate MongoDB to persist interview sessions and user history.
- Add WebSockets for lower-latency AI streaming responses.
- Implement more robust speech-to-text solutions (e.g., Whisper) as fallbacks.
- Support multiple languages for international candidates.
