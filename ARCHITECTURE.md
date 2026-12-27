# Krikbuzz Live - Architecture

## Overview

Krikbuzz Live follows a client-server architecture. The frontend communicates with the Express backend through REST APIs and real-time connections. PostgreSQL stores persistent application data.

## Architecture Diagram

```text
          Users / Cricket Fans
                   |
                   v
          Next.js Frontend
                   |
          REST API / WebSocket
                   |
                   v
          Node.js + Express
                   |
          +--------+---------+
          |        |         |
          v        v         v
       Auth     Scoring    Predictions
          |        |         |
          +--------+---------+
                   |
                   v
             Prisma ORM
                   |
                   v
            Neon PostgreSQL
                   |
                   v
             Stored Match Data

          Express Backend
                   |
                   v
             Gemini API
                   |
          AI Commentary
          Chat Moderation
          Ask Match
```

## Main Components

### 1. Frontend

Built using Next.js, React, TypeScript, and Tailwind CSS.

Responsibilities:
- Display live match information.
- Show ball-by-ball updates.
- Handle user authentication.
- Allow users to submit predictions.
- Display the leaderboard and chat.
- Provide AI match question functionality.

### 2. Backend

Built using Node.js, Express.js, and TypeScript.

Responsibilities:
- Handle REST API requests.
- Authenticate users using JWT.
- Enforce fan and admin permissions.
- Process ball-by-ball scoring.
- Manage predictions and leaderboard calculations.
- Handle chat and moderation.
- Integrate Gemini AI services.

### 3. Database

PostgreSQL is hosted on Neon and accessed through Prisma ORM.

Main data models:

| Model | Purpose |
|---|---|
| User | User accounts and roles |
| Match | Match information and status |
| Innings | Innings scores and statistics |
| Ball | Individual delivery records |
| Prediction | User predictions and points |
| ChatMessage | Stored chat messages |

Ball records use a unique sequence number to maintain delivery order and support reconnecting clients.

### 4. Real-time Communication

WebSocket connections deliver live match events to connected clients.

Clients can reconnect with their last received sequence number. The backend retrieves missed deliveries in order before continuing with live updates.

Socket.IO is also used for real-time chat events.

### 5. Scoring and Predictions

Every delivery is recorded in a database transaction.

The scoring service handles:
- Runs and extras.
- Wickets.
- Legal deliveries.
- Overs and run rate.
- Match score updates.

Predictions are associated with a user, match, innings, and over. They are locked once the over starts and scored when the over is completed.

### 6. AI Integration

Google Gemini API supports three features:

- Ball commentary for important deliveries.
- Chat message moderation.
- Match-related question answering.

For Ask Match, the backend retrieves stored match information and provides it as context to the AI. The feature is instructed not to invent unavailable match information.

Fallback handling is used when the AI provider is unavailable or its quota is exhausted.

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/signup` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/matches` | List matches |
| GET | `/api/matches/:id/balls` | Retrieve ball history |
| POST | `/api/matches/:id/predictions` | Submit prediction |
| GET | `/api/matches/:id/leaderboard` | Get leaderboard |
| POST | `/api/matches/:id/chat` | Send chat message |
| POST | `/api/matches/:id/ask` | Ask match question |
| POST | `/api/matches/:id/simulate` | Simulate match (admin only) |

## Design Decisions and Trade-offs

- PostgreSQL provides persistent relational storage for match and user data.
- Prisma simplifies database queries and transactions.
- Sequence-based ball records help maintain event ordering during reconnects.
- WebSockets reduce the need for repeated requests for live updates.
- JWT provides stateless authentication.
- Gemini API adds AI features without requiring a separately hosted AI model.
- Fallback handling helps the application remain usable when external AI services are unavailable.

## Deployment

The frontend and backend are deployed separately on Render. Neon PostgreSQL provides the hosted database.

Environment variables are configured through deployment settings and are not committed to the repository.