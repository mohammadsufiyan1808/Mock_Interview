export const mockResults = {
  overallScore: 86,
  technicalScore: 91,
  communicationScore: 84,
  confidenceScore: 79,
  problemSolvingScore: 88,
  strengths: [
    { title: "Strong Backend Fundamentals", description: "Deep knowledge of Node.js event loop and asynchronous programming." },
    { title: "Good Database Understanding", description: "Solid grasp of indexing, relationships, and schema design." },
    { title: "Clear Communication", description: "Ability to explain complex technical decisions simply." }
  ],
  improvements: [
    { title: "API Security", description: "Missed common API specific vulnerabilities like IDOR and Rate Limiting.", focusArea: "Security" },
    { title: "Behavioral Storytelling", description: "Answers lack the structured STAR method approach.", focusArea: "Soft Skills" },
    { title: "Advanced Authentication", description: "Struggled with token revocation and refresh token rotation concepts.", focusArea: "System Design" }
  ],
  questionFeedback: [
    {
      question: "Explain JWT Authentication and how it differs from session cookies.",
      score: 8,
      difficulty: "Medium",
      feedback: "Strong understanding of the stateless nature of JWTs. You explained the header, payload, and signature well. Could improve by discussing token revocation strategies and short-lived access tokens with refresh tokens."
    },
    {
      question: "How did you design the database schema for the Wanderlust project?",
      score: 9,
      difficulty: "Hard",
      feedback: "Excellent breakdown of the relational entities. Your choice of indexing on the booking dates showed great foresight for read-heavy queries."
    },
    {
      question: "Describe a situation where you had to optimize a slow API.",
      score: 7,
      difficulty: "Medium",
      feedback: "Good practical example given. However, try to structure your behavioral answers using the STAR method (Situation, Task, Action, Result) for better clarity."
    },
    {
      question: "What are the common security vulnerabilities in REST APIs?",
      score: 6,
      difficulty: "Hard",
      feedback: "You mentioned SQL injection and XSS, which is good. But for APIs, you missed discussing Rate Limiting, CORS misconfigurations, and IDOR (Insecure Direct Object Reference)."
    },
    {
      question: "How do you handle background jobs and message queues in Node.js?",
      score: 8,
      difficulty: "Medium",
      feedback: "Solid knowledge of Redis and BullMQ. You correctly identified the need to offload heavy tasks from the main event loop."
    }
  ]
};
