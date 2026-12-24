# NOTQ Backend

Backend REST API for the NOTQ Arabic pronunciation-learning application for children, built with Node.js, Express.js v5, Prisma ORM v6, and PostgreSQL.

## Tech Stack

- **Runtime:** Node.js (ESM)
- **Framework:** Express.js v5
- **ORM:** Prisma v6 (with Prisma Migrate)
- **Database:** PostgreSQL
- **Auth:** JWT (`jsonwebtoken`) + `bcryptjs`
- **Validation:** Zod
- **File Uploads:** Multer (in-memory audio uploads)
- **Security:** Helmet, CORS

## Prerequisites

- [Node.js](https://nodejs.org/) LTS
- npm (bundled with Node.js)
- Git
- A PostgreSQL database (local PostgreSQL or [Neon](https://neon.tech))

## Getting Started

### 1. Clone and install dependencies

```bash
git clone https://github.com/NOTQ-Graduation-Project/NOTQ-Backend
cd NOTQ-Backend
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your local values. **Never commit `.env` or secrets to Git.**

### 3. Initialize database, apply migrations, and generate Prisma Client

```bash
npx prisma migrate deploy
npx prisma generate
```

### 4. Seed curriculum data

```bash
npm run db:seed
```

> Note: `prisma/seed.js` creates the initial `LearningPath`, 7 `Planet`s, 7 `Level`s, 28 `Letter`s, and 84 `Activity` rows with `is_published: false` by default (preserving existing `is_published` and `content_ref` values on re-runs). Target words (`TargetWord`) and publication flags must be populated/published before pronunciation endpoints treat those activities as live.

### 5. Start the server

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

## Available Scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `nodemon src/server.js` | Start server with hot reload |
| `npm start` | `node src/server.js` | Start production server |
| `npm run build` | `prisma generate` | Generate Prisma Client |
| `npm run db:migrate:deploy` | `prisma migrate deploy` | Apply committed Prisma migrations |
| `npm run db:seed` | `node prisma/seed.js` | Seed planets, letters, levels, and activities |
| `npm test` | `node --test tests/*.test.js` | Run unit & HTTP endpoint test suite (offline, mocked DB/AI) |
| `npm run test:db` | `node --test scripts/db-integration.mjs` | Run integration & concurrency tests against PostgreSQL |
| `npm run test:watch` | `node --test --watch` | Watch mode for tests |

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | HTTP port |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `DATABASE_URL` | **Yes** | — | PostgreSQL connection string |
| `DIRECT_URL` | **Yes** | — | Direct PostgreSQL connection string for Prisma migrations |
| `CORS_ORIGIN` | No | allow all | Comma-separated allowed CORS origins |
| `JWT_SECRET` | **Yes** | — | Secret key used to sign and verify parent JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration |
| `AI_SERVICE_URL` | Pronunciation only | — | Base URL of the external AI pronunciation evaluation service |
| `AI_EVALUATE_PATH` | No | `/model/evaluate` | Evaluation endpoint path on the AI service |
| `AI_REQUEST_TIMEOUT_MS` | No | `30000` | HTTP request & body-read timeout in milliseconds |
| `PRONUNCIATION_PASS_THRESHOLD` | No | `65` | Backend score threshold (`0..100`) to mark an attempt `CORRECT` |
| `MAX_AUDIO_SIZE_MB` | No | `10` | Maximum uploaded audio file size in MB |

## Main API Endpoints

All child-scoped endpoints require `Authorization: Bearer <parent-jwt>`.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Liveness check |
| `GET` | `/api/health/ready` | Database connectivity check |
| `POST` | `/api/auth/register` | Register a parent account |
| `POST` | `/api/auth/login` | Log in and receive a JWT |
| `GET` / `POST` | `/api/children` | List or create child profiles |
| `GET` | `/api/children/avatar-options` | List available child avatar paths |
| `GET` / `PATCH` / `DELETE` | `/api/children/:id` | Get, update, or delete an owned child |
| `GET` / `POST` | `/api/children/:childId/questionnaire` | Get or save questionnaire draft |
| `POST` | `/api/children/:childId/questionnaire/complete` | Mark questionnaire completed |
| `POST` | `/api/children/:childId/questionnaire/skip` | Skip questionnaire |
| `GET` | `/api/children/:childId/learning-paths` | List published learning paths |
| `GET` | `/api/children/:childId/learning-paths/:pathId` | Get a published learning path |
| `GET` | `/api/children/:childId/learning-paths/:pathId/levels` | List published levels in a path |
| `GET` | `/api/children/:childId/levels/:levelId/activities` | List published activities in a level |
| `GET` | `/api/children/:childId/planets` | Get planet unlock statuses (`Unlocked` / `Locked`) |
| `GET` | `/api/children/:childId/progress` | Get full child progress overview (overall, planets, letters, activities) |
| `GET` / `POST` | `/api/children/:childId/sessions` | List or start a learning session |
| `GET` | `/api/children/:childId/sessions/active` | Get current active `IN_PROGRESS` session |
| `GET` | `/api/children/:childId/sessions/:sessionId` | Get session details |
| `PATCH` | `/api/children/:childId/sessions/:sessionId/complete` | Complete an active session |
| `PATCH` | `/api/children/:childId/sessions/:sessionId/abandon` | Abandon an active session |
| `POST` | `/api/children/:childId/sessions/:sessionId/pronunciation-attempts` | Upload audio for AI evaluation, store counted attempt, and update progress |

### Example: `GET /api/children/:childId/progress`

Response (`200 OK`):

```json
{
  "success": true,
  "data": {
    "childId": "33333333-3333-4333-8333-333333333333",
    "overall": {
      "totalPlanets": 1,
      "completedPlanets": 0,
      "totalLetters": 2,
      "completedLetters": 1,
      "totalActivities": 4,
      "completedActivities": 3,
      "completionPercentage": 75
    },
    "planets": [
      {
        "planetId": "aaaa0000-0000-4000-8000-000000000001",
        "planetNo": 1,
        "name": "كوكب الألف",
        "totalLetters": 2,
        "completedLetters": 1,
        "totalActivities": 4,
        "completedActivities": 3,
        "completionPercentage": 75,
        "isCompleted": false,
        "letters": [
          {
            "letterId": "bbbb0000-0000-4000-8000-000000000001",
            "character": "ا",
            "phoneme": null,
            "letterOrder": 1,
            "totalActivities": 3,
            "completedActivities": 3,
            "completionPercentage": 100,
            "isCompleted": true,
            "starAwardedAt": "2026-12-24T12:00:00.000Z",
            "activities": [
              {
                "activityId": "cccc0000-0000-4000-8000-000000000001",
                "title": "التعرف على الحرف - ا",
                "activityType": "LETTER_RECOGNITION",
                "skillType": "RECOGNITION",
                "sequenceNo": 1,
                "isCompleted": true,
                "completedAt": "2026-12-24T11:50:00.000Z"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### Example: `POST /api/children/:childId/sessions/:sessionId/pronunciation-attempts`

Multipart form-data fields: `activityId` (UUID), `wordId` (UUID), `audio` (`.wav`, `.mp3`, `.m4a`, or `.webm` file).

Response (`201 Created`):

```json
{
  "success": true,
  "status": "success",
  "outcome": "CORRECT",
  "attemptId": "99999999-9999-4999-8999-999999999999",
  "score": 88,
  "attemptNo": 1,
  "progress": {
    "activityId": "cccc0000-0000-4000-8000-000000000002",
    "activityCompleted": true,
    "newlyCompleted": true,
    "completedAt": "2026-12-24T12:00:00.000Z",
    "letter": {
      "letterId": "bbbb0000-0000-4000-8000-000000000001",
      "character": "ا",
      "completedActivities": 1,
      "totalActivities": 3,
      "completionPercentage": 33.33,
      "isCompleted": false,
      "starAwardedAt": null
    },
    "planet": {
      "planetId": "aaaa0000-0000-4000-8000-000000000001",
      "planetNo": 1,
      "completedLetters": 0,
      "totalLetters": 4,
      "completedActivities": 1,
      "totalActivities": 12,
      "completionPercentage": 8.33,
      "isCompleted": false
    },
    "overall": {
      "totalPlanets": 7,
      "completedPlanets": 0,
      "totalLetters": 28,
      "completedLetters": 0,
      "totalActivities": 84,
      "completedActivities": 1,
      "completionPercentage": 1.19
    }
  }
}
```

See [QUESTIONNAIRE_API.md](file:///home/badoora/Documents/Coding/NOTQ-Backend/QUESTIONNAIRE_API.md) for questionnaire contracts and [PROJECT_HANDOFF.md](file:///home/badoora/Documents/Coding/NOTQ-Backend/PROJECT_HANDOFF.md) for detailed architecture and continuation notes.
