# NOTQ Backend — Project Handoff

**Date:** December 24, 2026  
**Branch:** `feat/progress`  
**Purpose:** Continuation guide for resuming NOTQ Backend development smoothly after a multi-week pause.

---

## 1. Backend Architecture Overview

NOTQ Backend is a modular Node.js (ESM) + Express v5 REST API backed by PostgreSQL and Prisma ORM v6.

- **Entry point:** `src/server.js` loads environment variables (`src/config/env.js`) and starts the HTTP server on `0.0.0.0:PORT`.
- **Express app:** `src/app.js` configures request logging, `helmet`, `cors`, `10kb` JSON/urlencoded body parsers, static avatar assets (`/assets` -> `public/`), `/api` router (`src/routes/index.js`), 404 handler (`src/middleware/not-found.js`), and centralized error handler (`src/middleware/error-handler.js`).
- **Authentication & Authorization:** Parent accounts authenticate with JWT (`req.user.sub`). Children do not have login accounts; every child-scoped route verifies that `childId` exists and belongs to the authenticated parent (`parent_id === req.user.sub`).
- **Module layering:** Feature modules follow `routes -> validation -> controller -> service -> repository/domain -> db/prisma.js`, keeping Express HTTP concerns separate from business rules and Prisma queries.
- **External AI integration:** `src/integrations/AI/` communicates over HTTP multipart `POST` with the separately deployed Arabic pronunciation evaluation service and validates all AI responses with Zod.

---

## 2. Main Modules & Responsibilities

| Module | Location | Responsibility |
|---|---|---|
| **Config & DB** | `src/config/env.js`, `src/db/prisma.js` | Loads `.env`, enforces required startup env vars (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`), exposes Prisma Client singleton |
| **Middleware** | `src/middleware/` | `auth.js` (JWT verification & non-empty `sub` enforcement), `not-found.js`, `error-handler.js` (sanitizes 5xx outside development) |
| **Auth** | `src/auth/` | Parent registration & login, bcrypt password hashing (cost 12), constant-time dummy comparison, JWT issuance, `P2002` conflict handling |
| **Children** | `src/children/` | CRUD for child profiles under a parent, avatar options (`/assets/avatars/boy.png`, `girl.png`), `speaks_arabic` sync with questionnaire |
| **Questionnaire** | `src/questionnaire/` | Child speech/language assessment draft saving, retrieval, completion validation, and skip workflow |
| **Learning Paths** | `src/learning-paths/` | Read endpoints for published `LearningPath` -> `Level` -> `Activity` catalog |
| **Planets** | `src/planets/` | Sequential planet unlock status (`Unlocked` / `Locked`) derived from `ChildLetterProgress.star_awarded_at` |
| **Sessions** | `src/sessions/` | Lifecycle management for `LearningSession` (`IN_PROGRESS`, `COMPLETED`, `ABANDONED`), enforcing one active session per child |
| **Pronunciation Attempts** | `src/pronunciation-attempts/` | Multipart audio upload validation, target word lookup, AI evaluation call, score-based outcome decision, atomic attempt persistence |
| **Progress** | `src/progress/` | Progress calculation from published curriculum records, `GET /api/children/:childId/progress` overview, transactional completion & star updates |
| **AI Integration** | `src/integrations/AI/` | Multipart client (`ai.client.js`) and Zod contract (`ai-response.schema.js`) for external AI pronunciation scoring |

---

## 3. Learning Content Hierarchy

The domain hierarchy is:

```text
Planet (planet_no 1..7)
  └── Letter (4 per planet in seed data; unique planet_id + character, planet_id + letter_order)
        └── Activity (LETTER_RECOGNITION, WORD_PRONUNCIATION, INTERACTIVE_STORY; unique letter_id + sequence_no)
              ├── TargetWord (1:1 optional via unique activity_id; stores word_text & trusted lexicon_key)
              ├── PronunciationAttempt (scoped to LearningSession + Activity + TargetWord; unique session_id + activity_id + attempt_no)
              └── ChildActivityCompletion (unique child_id + activity_id)
```

`LearningPath` and `Level` exist alongside `Planet` and `Letter`:
- `prisma/seed.js` links one `LearningPath` -> 7 `Level`s (one per `Planet`, 12 activities per `Level`).
- `Activity.level_id` is nullable, and `LearningPath`, `Level`, and `Activity` each carry `is_published`.
- An activity is treated as published if `activity.is_published === true` AND (either `activity.level_id === null` OR both `activity.level.is_published === true` and `activity.level.learning_path.is_published === true`).

---

## 4. Complete Pronunciation Evaluation Flow

Endpoint: `POST /api/children/:childId/sessions/:sessionId/pronunciation-attempts`

1. **Auth & Route Validation:** `authenticate` verifies the Bearer JWT and sets `req.user.sub`. `validatePronunciationParams` validates `childId` and `sessionId` UUIDs before buffering audio.
2. **Audio Upload (`uploadAudio`):** Multer memory storage validates:
   - MIME base type (strips `;codecs=...` parameters, so `audio/webm;codecs=opus` works) in `{audio/wav, audio/x-wav, audio/wave, audio/mpeg, audio/mp3, audio/mp4, audio/x-m4a, audio/webm}`.
   - File extension in `{.wav, .mp3, .m4a, .webm}`.
   - File size `<= MAX_AUDIO_SIZE_MB` (default `10` MB).
   - Malformed multipart requests return `400 MALFORMED_MULTIPART_REQUEST` instead of `500`.
3. **Request Body Validation:** `validatePronunciationRequest` checks `activityId` (UUID), `wordId` (UUID), presence of `req.file`, and non-empty audio buffer (`400 AUDIO_EMPTY` for 0-byte uploads).
4. **Domain & Ownership Validation:**
   - Child belongs to authenticated parent (`404 CHILD_NOT_FOUND` otherwise).
   - Session belongs to child (`404 SESSION_NOT_FOUND`) and is `IN_PROGRESS` (`409 SESSION_NOT_ACTIVE`).
   - Activity exists and is published (`404 ACTIVITY_OR_WORD_NOT_FOUND`).
   - Activity has `activity_type === 'WORD_PRONUNCIATION'` (`400 INVALID_ACTIVITY_TYPE`).
   - Activity has a `TargetWord` matching `wordId` (`404 ACTIVITY_OR_WORD_NOT_FOUND` / `400 INVALID_TARGET_WORD`) and a non-empty `lexicon_key` (`500 LEXICON_KEY_NOT_CONFIGURED`).
5. **AI Service Call (`evaluateWithModel`):**
   - Sends `audio` and DB-derived `lexicon_key` only — **never** trusts client `lexicon_key` and **never** sends `pass_threshold`.
   - Applies `AI_REQUEST_TIMEOUT_MS` across both headers and `response.text()` reading (`504 AI_SERVICE_TIMEOUT` on timeout).
   - Distinguishes HTTP error pages/unstructured 4xx/5xx responses (`502 AI_HTTP_ERROR`) from 200 invalid JSON/schema (`502 INVALID_AI_RESPONSE`) and forwards structured `{ status: "error" }` responses (`502`).
   - Accepts valid `null` values on optional AI fields via Zod `.nullish()`.
6. **Outcome & Persistence:**
   - `status: "unclear_audio"` (`count_attempt: false`): returns `200`, creates **no** `PronunciationAttempt`, updates **no** progress.
   - `status: "error"`: returns `502`, creates **no** attempt or progress.
   - `status: "success"` (`count_attempt: true`):
     - Backend computes `outcome = aiResult.overall_score >= passThreshold ? 'CORRECT' : 'INCORRECT'` (ignoring AI `is_passed`).
     - Inside a PostgreSQL transaction (`createAttemptAndRecordProgress`, retried at the transaction boundary on `P2002`):
       1. Locks the `LearningSession` row with `updateMany` where `status = 'IN_PROGRESS'`. If the session was completed or abandoned while AI was evaluating, throws `409 SESSION_NOT_ACTIVE` and rolls back.
       2. Computes `attempt_no = max(attempt_no) + 1` and inserts `PronunciationAttempt` with `pass_threshold`.
       3. Calls `recordPronunciationProgressInTx` to update progress when `outcome === 'CORRECT'`.
7. **Error Sanitization:** Outside `NODE_ENV=development`, internal `500` errors (e.g., missing `AI_SERVICE_URL`, invalid threshold config, missing `lexicon_key`) log server-side and return `500 { success: false, errorCode: "INTERNAL_SERVER_ERROR", message: "Internal Server Error" }`.

---

## 5. How Progress Is Calculated and Updated

### Calculation Rules (`src/progress/progress.domain.js`)
- Totals (`totalPlanets`, `totalLetters`, `totalActivities`) are derived dynamically from **actual published database records** (`publishedActivityWhere`), never hardcoded to `7 / 4 / 3`.
- Letters with zero published activities are excluded; planets with zero published letters are excluded.
- **Activity:** Completed if a `ChildActivityCompletion` row exists for `(child_id, activity_id)`.
- **Letter:** `isCompleted = totalActivities > 0 && completedActivities === totalActivities`. `starAwardedAt` is exposed only when `isCompleted` is true.
- **Planet:** `isCompleted = totalLetters > 0 && completedLetters === totalLetters`.
- **Overall:** Aggregates across all published planets/letters/activities; `completionPercentage` uses `Math.round((completed / total) * 10000) / 100` (returns `0` when `total === 0`).

### Update Rules (`src/progress/progress.repository.js` & `progress.service.js`)
- Triggered inside the same DB transaction as `PronunciationAttempt` creation:
  - When `outcome === 'CORRECT'`:
    1. Inserts into `ChildActivityCompletion` using `createMany({ skipDuplicates: true })` (`ON CONFLICT DO NOTHING` — concurrency-safe, idempotent, preserves original `completed_at`).
    2. Queries all published activities for `letterId` with the child's completions in one query to compute exact `completedPublished` vs `totalPublished`.
    3. Upserts `ChildLetterProgress` (`activities_completed = completedPublished`, sets `star_awarded_at` when all published activities of that letter are completed while preserving any existing `star_awarded_at`).
  - When `outcome === 'INCORRECT'`: does **not** write `ChildActivityCompletion` or `ChildLetterProgress`; returns the current progress snapshot with `newlyCompleted: false`.
- Setting `ChildLetterProgress.star_awarded_at` automatically feeds `GET /api/children/:childId/planets` unlock logic (`src/planets/planets.service.js`).
- `LearningSession` is **not** automatically completed when an activity finishes; sessions remain controlled explicitly via `/sessions/:sessionId/complete` and `/abandon`.

---

## 6. Important API Endpoints & Examples

### `GET /api/children/:childId/progress`
Requires `Authorization: Bearer <parent-jwt>`. Returns `422` for invalid `childId`, `404` if missing, `403` if owned by another parent.

```json
{
  "success": true,
  "data": {
    "childId": "33333333-3333-4333-8333-333333333333",
    "overall": {
      "totalPlanets": 2,
      "completedPlanets": 1,
      "totalLetters": 3,
      "completedLetters": 2,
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
        "completedLetters": 2,
        "totalActivities": 3,
        "completedActivities": 3,
        "completionPercentage": 100,
        "isCompleted": true,
        "letters": [
          {
            "letterId": "bbbb0000-0000-4000-8000-000000000001",
            "character": "ا",
            "phoneme": null,
            "letterOrder": 1,
            "totalActivities": 2,
            "completedActivities": 2,
            "completionPercentage": 100,
            "isCompleted": true,
            "starAwardedAt": "2026-12-24T10:05:00.000Z",
            "activities": [
              {
                "activityId": "cccc0000-0000-4000-8000-000000000001",
                "title": "التعرف - ا",
                "activityType": "LETTER_RECOGNITION",
                "skillType": "RECOGNITION",
                "sequenceNo": 1,
                "isCompleted": true,
                "completedAt": "2026-12-24T10:00:00.000Z"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### `POST /api/children/:childId/sessions/:sessionId/pronunciation-attempts`
Multipart fields: `activityId`, `wordId`, `audio`.

- **Passing attempt (`201 Created`):**
```json
{
  "success": true,
  "status": "success",
  "outcome": "CORRECT",
  "attemptId": "99999999-9999-4999-8999-999999999999",
  "score": 88,
  "attemptNo": 2,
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
- **Unclear audio (`200 OK`):**
```json
{
  "success": true,
  "status": "unclear_audio",
  "reason": "SILENCE",
  "message": "The audio could not be evaluated. Please record it again."
}
```

---

## 7. Database Changes & Migration Status

- **Audit discovery:** Commit `d21ac4b` added `lexicon_key String` to `TargetWord` in `prisma/schema.prisma` without creating a migration or regenerating Prisma Client, leaving `target_word.lexicon_key` missing from PostgreSQL. The unused `QualityStatus` enum also remained in `schema.prisma`.
- **Changes made:**
  - Added forward migration `prisma/migrations/20261224173000_add_lexicon_key_to_target_word/migration.sql`:
    - `ALTER TABLE "target_word" ADD COLUMN "lexicon_key" TEXT NOT NULL;`
    - `DROP TYPE IF EXISTS "QualityStatus";`
  - Removed unused `enum QualityStatus` from `prisma/schema.prisma`.
- **Status on local PostgreSQL (`notq`):**
  - All **11** migrations in `prisma/migrations` are applied (`npx prisma migrate status` -> `Database schema is up to date!`).
  - `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script` reports zero drift (`-- This is an empty migration.`).
  - Seeded counts verified intact in `notq`: `planet: 7`, `letter: 28`, `learning_path: 1`, `level: 7`, `activity: 84`, `target_word: 0`, `parent: 1`.
- **Remote / Production DB reminder:** Run `npx prisma migrate deploy` against Neon/Render before deploying code so `20261224173000_add_lexicon_key_to_target_word` is applied there too.

---

## 8. Configuration & Running

1. Install dependencies: `npm install`
2. Configure `.env` from `.env.example` (ensure `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` are set; set `AI_SERVICE_URL` when testing live AI pronunciation).
3. Generate client & deploy migrations:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
4. Start dev or production server:
   ```bash
   npm run dev
   # or
   npm start
   ```

---

## 9. How to Run Tests

- **Offline unit & endpoint suite (mocked Prisma & mocked AI `fetch`):**
  ```bash
  npm test
  ```
- **Real PostgreSQL integration & concurrency suite (requires running PostgreSQL configured in `.env`, uses mocked AI `fetch`):**
  ```bash
  npm run test:db
  ```

---

## 10. Actual Test Results (Verified)

- `npx prisma validate`: Valid.
- `npx prisma generate`: Generated Prisma Client v6.19.3.
- `npx prisma migrate status`: 11 migrations found, `Database schema is up to date!`.
- `npm test` (`node --test tests/*.test.js`): **111 / 111 passing** across 19 suites (0 failed, 0 skipped):
  - `tests/auth.test.js`: 8/8
  - `tests/children.test.js`: 10/10
  - `tests/health.test.js`: 4/4
  - `tests/learning-journey-data.test.js`: 2/2
  - `tests/learning-paths.test.js`: 9/9
  - `tests/middleware.test.js`: 8/8
  - `tests/planets.test.js`: 7/7
  - `tests/progress.test.js`: 12/12
  - `tests/pronunciation-attempts.test.js`: 19/19
  - `tests/questionnaire.test.js`: 9/9
  - `tests/schemas.test.js`: 12/12
  - `tests/sessions-api.test.js`: 5/5
  - `tests/sessions.test.js`: 6/6
- `npm run test:db` (`node --test scripts/db-integration.mjs`): **1 / 1 passing** against local PostgreSQL (verifies concurrent session start 201/409, unclear audio no-op, failed attempt no-completion, concurrent passing attempts with distinct `attempt_no`, single `ChildActivityCompletion`, `ChildLetterProgress` star award, `GET /progress` + BOLA 403, and mid-AI session closure 409 rollback).
- **Lint/Formatting note:** `eslint` (`10.13.0`) and `prettier` (`3.9.10`) are in `devDependencies`, but the repo has no `eslint.config.*`, `.prettierrc`, or lint/format npm scripts. Syntax checks (`node --check`) passed on all `.js`/`.mjs` files under `src/`, `prisma/`, `tests/`, and `scripts/`.

---

## 11. Remaining Known Issues & Deferred Improvements

1. **`TargetWord` seeding & activity completion for non-pronunciation activities:**
   - `prisma/seed.js` does not populate `TargetWord` rows (`target_word` table currently has `0` rows in dev DB). Pronunciation attempts cannot be exercised against real seeded activities until `TargetWord` records (`lexicon_key`, `word_text`) are populated.
   - `LETTER_RECOGNITION` and `INTERACTIVE_STORY` activities have no completion endpoint yet. Therefore, completing `WORD_PRONUNCIATION` marks that activity `1/3` complete on the letter without prematurely awarding the letter's star (`star_awarded_at` stays `null` until all 3 published activities of a letter are completed).
2. **`src/planets/planets.service.js` check:**
   - `hasEarnedAllStars` checks `planet.letters.length === 4` (existing behavior tested by `tests/planets.test.js`). Left untouched to avoid breaking existing planet unlock assumptions; consider making this dynamic if planet letter counts ever vary from 4.
3. **Deferred URL/environment config cleanup:**
   - Per prior project decision, `AI_SERVICE_URL`, `AI_EVALUATE_PATH`, `AI_REQUEST_TIMEOUT_MS`, `PRONUNCIATION_PASS_THRESHOLD`, and `MAX_AUDIO_SIZE_MB` are read via `process.env` in `ai.client.js`, `pronunciation-attempts.domain.js`, and `pronunciation-attempts.upload.js` rather than centralized in `src/config/env.js`. Empty-string edge cases were fixed without refactoring `env.js`.
4. **Tooling & deprecated Prisma config warning:**
   - `package.json#prisma` triggers a Prisma deprecation warning about Prisma 7 (`prisma.config.ts`). Safe on Prisma v6.
   - `eslint.config.mjs`, `.prettierrc`, and `lint`/`format` scripts are not configured yet.
5. **Uncommitted pre-existing `.gitignore` edit:**
   - `.gitignore` already had a local uncommitted modification (`.githubل` on the last line) before this work and was intentionally preserved untouched.
6. **Legacy Postman collection (`NOTQ - Learning Modules API Tests`):**
   - References removed `/learning-modules` endpoints from before the `learning-paths` refactor.

---

## 12. Decisions & Assumptions

- **Single Progress endpoint:** `GET /api/children/:childId/progress` provides the full hierarchy (overall, planets, letters, activities) in one query, avoiding extra endpoints or client waterfalls.
- **Authorization status codes:** Child-scoped `GET /progress` follows `children`, `questionnaire`, `learning-paths`, and `planets` (`422` invalid UUID, `404` missing child, `403` unowned child), while `sessions` and `pronunciation-attempts` preserve their existing `400`/`404` conventions.
- **Backend owns pass/fail:** `getOutcome` always evaluates `overall_score >= passThreshold` and ignores AI `is_passed`. `pass_threshold` is stored in `PronunciationAttempt` and never sent to the AI service.
- **No automatic session completion:** Completing activities or letters does not auto-complete `LearningSession`.

---

## 13. Next Recommended Steps When Resuming

1. **Populate `TargetWord` rows (with real AI `lexicon_key` values) and verify `AI_SERVICE_URL` end-to-end** against a running instance of the AI pronunciation evaluation service.
2. **Implement completion endpoints for `LETTER_RECOGNITION` and `INTERACTIVE_STORY` activities** reusing `recordActivityCompletionInTx` from `src/progress/progress.repository.js` so children can complete all 3 activities per letter, earn letter stars, and unlock Planets 2–7.
3. **Run `npx prisma migrate deploy` on the production/Neon database** before merging `feat/progress` (and add an `eslint.config.mjs` + CI test/lint workflow if desired, plus clean up the stray `.githubل` character in `.gitignore`).
