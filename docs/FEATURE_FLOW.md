# Feature Flow

## Question Order
The backend strictly enforces a 15-question interview flow to ensure consistency.

1. **Question 1:** Self Introduction (e.g., "Tell me about yourself.") - *Mandatory / Hardcoded logic*
2. **Question 2:** Behavioral (e.g., "Tell me about a challenge you faced and how you solved it.") - *Mandatory / Hardcoded logic*
3. **Questions 3–15:** AI Generated based heavily on the parsed resume, projects, and declared skills.

## Voice Flow
The interaction loop handles text-to-speech (TTS) and speech-to-text (STT) seamlessly with built-in pauses.

1. **Question Asked:** AI speaks the question text via Web Speech Synthesis.
2. **Thinking Time:** A 10-second visual countdown starts immediately after the AI finishes speaking, giving the candidate time to gather their thoughts.
3. **Answer Initiation:**
   - *Option A:* Candidate clicks "Answer Now" to skip the timer.
   - *Option B:* The 10-second timer hits zero and auto-starts the microphone.
4. **Speech Recognition:** Web Speech Recognition listens continuously.
5. **Silence Detection:** If 3 seconds of absolute silence occurs *after* speech is detected, the answer is auto-submitted.
6. **Evaluation & Next Question:** The backend evaluates the transcript, returns the score, and dispenses the next question.

## Results Flow
After the final question (or if the user clicks "End Interview" early), a comprehensive report is generated.

1. **User Answer** is passed to the LLM.
2. The LLM generates an **Ideal Answer** internally for comparison.
3. **Feedback** is produced specifically detailing what the user missed compared to the ideal answer.
4. All data is rolled up into an overall score and displayed dynamically on the `/interview/results` page.
