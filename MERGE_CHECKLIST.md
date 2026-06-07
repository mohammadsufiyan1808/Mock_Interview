# Merge Checklist

Use this checklist when integrating the AI Mock Interview feature into the main startup repository.

- [ ] **Add Environment Variables**
  - Add `GROQ_API_KEY` to the main backend `.env` file.
  - Ensure the backend port aligns with the existing architecture.

- [ ] **Install Dependencies**
  - Backend: `npm install groq-sdk multer pdf-parse`
  - Frontend: Add Lucide icons, `shadcn/ui` components (if not already present), and any custom hooks used in the feature.

- [ ] **Connect MongoDB Storage**
  - Replace the in-memory `SessionStore` (`Map`) in `interviewOrchestrator.service.js` with proper Mongoose models.
  - Save transcripts and scores to the database after each question.

- [ ] **Connect User Authentication**
  - Wrap the new Express routes (`/api/interview/*`) with your existing authentication middleware.
  - Pass the authenticated `userId` from the frontend to the backend when starting the interview.

- [ ] **Connect Interview History**
  - Link the final interview report generated in `/api/interview/finish` to the user's dashboard in the parent app.
  - Display past scores and feedback in the user's profile.

- [ ] **Test Voice Permissions**
  - Verify that the browser microphone permission prompts appear correctly.
  - Test the flow on Chrome and Edge (Web Speech API behaves slightly differently across browsers).

- [ ] **Verify Groq Integration**
  - Test rate limiting behavior. Ensure the fallback mechanisms trigger properly if the API is overwhelmed.
  - Check that the generated questions accurately reflect the candidate's uploaded resume and selected role.
