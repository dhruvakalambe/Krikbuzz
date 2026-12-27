# Krikbuzz Live

Krikbuzz Live is a real-time cricket platform where fans can follow live matches, make over-based predictions, interact through live chat, and use AI-powered match features.

## Live Application

https://krikbuzz-frontend-sebl.onrender.com

## Tech Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Node.js, Express.js, TypeScript
- Database: PostgreSQL (Neon)
- ORM: Prisma
- Real-time communication: WebSocket and Socket.IO
- AI: Google Gemini API
- Deployment: Render

## Features

- Live cricket scoreboard with automatic score updates.
- Ball-by-ball match data stored in PostgreSQL.
- User registration and login with JWT authentication.
- Fan and admin roles with server-side authorization.
- Over-based predictions with automatic scoring.
- Live prediction leaderboard.
- Match chat with rate limiting and message moderation.
- AI-powered ball commentary for important deliveries.
- Ask Match feature that answers using stored match information.
- Admin-only match simulation.

## Project Structure

```text
krikbuzz-live/
├── backend/
│   ├── prisma/
│   └── src/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       └── server.ts
├── src/
│   ├── app/
│   └── components/
├── public/
├── README.md
└── ARCHITECTURE.md
```

## Running Locally

### Frontend

```bash
npm install
npm run dev
```

### Backend

```bash
cd backend
npm install
npx prisma generate
npm run dev
```

## Environment Variables

Create the required environment files before running the application.

Frontend `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Backend `backend/.env`:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
CLIENT_URL=http://localhost:3000
GEMINI_API_KEY=your_gemini_api_key
```

Never commit real credentials or API keys.

## Testing

The following checks were performed during development:

- Backend health endpoint.
- Match listing and match data retrieval.
- Ball recording and scoreboard updates.
- Database connectivity with Neon PostgreSQL.
- Frontend and backend deployment on Render.
- Authentication and prediction workflows.
- Live match interface and automatic score updates.

## AI Usage

Google Gemini API is integrated for:

- Generating commentary for important deliveries.
- Moderating chat messages.
- Answering match-related questions using stored match data.

AI responses are handled asynchronously where appropriate. Fallback handling is implemented for API failures and quota limitations.

## Deployment

- Frontend: Render
- Backend: Render
- Database: Neon PostgreSQL

## Future Improvements

- Redis-based scaling for real-time events.
- Improved AI commentary coverage.
- Push notifications for important match events.
- Expanded match analytics.

Built as a full-stack development project.