# Environment Setup

## Required Environment Variables

### Backend Variables
Create a `.env` file in the `backend/` directory:

```env
# Server Port
PORT=5001

# Groq API Key (Required for AI generation and evaluation)
# Get this from: https://console.groq.com
GROQ_API_KEY=your_groq_api_key_here
```

### Frontend Variables
Create a `.env.local` file in the `frontend/` directory (if you need to override backend URLs in the future):

```env
# Optional: Point to a specific backend if not using localhost:5001
NEXT_PUBLIC_API_URL=http://localhost:5001
```

## Installation Steps

1. **Clone the repository.**
2. **Setup Backend:**
   ```bash
   cd backend
   npm install
   ```
3. **Setup Frontend:**
   ```bash
   cd frontend
   npm install
   ```
4. **Run both services concurrently (or separately):**
   - Backend: `npm start` inside `/backend`
   - Frontend: `npm run dev` inside `/frontend`
