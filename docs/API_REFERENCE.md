# API Reference

## `POST /api/resume/upload`
Uploads and parses a PDF resume.
- **Request Body:** `multipart/form-data` with a `pdf` file field.
- **Response Example:**
  ```json
  {
    "text": "Extracted text from PDF...",
    "pages": 1
  }
  ```
- **Error Responses:** `400 Bad Request` (No file uploaded), `500 Internal Server Error` (Parsing failed).

## `POST /api/resume/analyze`
Analyzes extracted text and extracts structured profile data.
- **Request Body:**
  ```json
  {
    "text": "Extracted resume text...",
    "role": "Frontend Developer",
    "experienceLevel": "Mid"
  }
  ```
- **Response Example:**
  ```json
  {
    "skills": ["React", "Next.js", "Tailwind"],
    "experience": "3 years",
    "projects": ["E-commerce platform"]
  }
  ```

## `POST /api/interview/start`
Initializes a new interview session and generates the question pool.
- **Request Body:**
  ```json
  {
    "resumeText": "...",
    "role": "Frontend Developer",
    "interviewType": "Technical",
    "experienceLevel": "Mid"
  }
  ```
- **Response Example:**
  ```json
  {
    "sessionId": "abc-123",
    "nextQuestion": {
      "id": 1,
      "question": "Tell me about yourself.",
      "category": "Introduction",
      "total": 15
    }
  }
  ```

## `POST /api/interview/answer`
Submits a candidate's answer, evaluates it, and returns the next question.
- **Request Body:**
  ```json
  {
    "sessionId": "abc-123",
    "answer": "I have been working as a developer for 3 years..."
  }
  ```
- **Response Example:**
  ```json
  {
    "evaluation": {
      "overallScore": 8,
      "feedback": "Good introduction."
    },
    "nextQuestion": {
      "id": 2,
      "question": "Tell me about a challenge you faced...",
      "category": "Behavioral",
      "total": 15
    }
  }
  ```

## `POST /api/interview/finish`
Ends the interview prematurely or completes it, returning the final comprehensive report.
- **Request Body:**
  ```json
  {
    "sessionId": "abc-123"
  }
  ```
- **Response Example:**
  ```json
  {
    "report": {
      "overallScore": 8.5,
      "technicalScore": 8,
      "communicationScore": 9,
      "confidenceScore": 8,
      "problemSolvingScore": 8,
      "summary": "Strong candidate with good communication.",
      "strengths": ["Clear communication", "React knowledge"],
      "improvements": ["Deep dive into system design"],
      "learningPath": ["System Design Primer"],
      "questionFeedback": [
        {
          "question": "Tell me about yourself.",
          "answer": "...",
          "feedback": "...",
          "score": 8,
          "idealAnswer": "..."
        }
      ]
    }
  }
  ```
