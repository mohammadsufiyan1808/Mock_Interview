# Integration Guide

This guide explains how to plug the AI Mock Interview feature into the main startup application.

## Overview
The feature currently runs as a standalone Next.js frontend and Express backend. To integrate it, you will need to merge the frontend routes into your main app, and mount the Express routes on your main backend API (or keep them as a microservice).

## Data Required from Parent Application
When a user launches a mock interview, the parent application should provide:
- `userId`: To link the interview to a specific user.
- `role`: The target role (e.g., "Software Engineer").
- `experienceLevel`: (e.g., "Junior", "Mid", "Senior").

## User Integration Points
Instead of starting at `/interview/setup` and manually filling out a form, you can auto-fill this data from the user's profile in the parent app.
- Inject `userId` into the Zustand store or send it directly in the `/api/interview/start` payload.

## Authentication Integration Points
- **Backend:** Wrap the `/api/interview/*` and `/api/resume/*` routes with your existing JWT or session middleware.
  ```javascript
  // Example
  router.post('/interview/start', requireAuth, startInterviewController);
  ```
- **Frontend:** Ensure the Next.js pages are protected under your existing authentication boundary.

## MongoDB Integration Points
Currently, `interviewOrchestrator.service.js` uses an in-memory `Map`. 
**Action Required:** Replace this Map with MongoDB Models.
1. Create an `InterviewSession` Mongoose schema.
2. In `/api/interview/start`, create a new document in MongoDB.
3. In `/api/interview/answer`, append the answer/evaluation to the document.
4. In `/api/interview/finish`, mark the document as completed and store the final report.

## Recommended Flow
1. **Parent App User** clicks "Start Mock Interview".
2. **Parent App** fetches user's saved resume and profile details.
3. **Start Interview** API is called silently.
4. **AI Interview Module** takes over the screen (Voice interface).
5. **Results** are shown to the user upon completion.
6. **Save To MongoDB** happens automatically on finish, appending the score to the user's dashboard in the parent app.
