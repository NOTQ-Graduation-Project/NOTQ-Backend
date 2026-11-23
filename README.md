# NOTQ Backend

Backend REST API for the NOTQ mobile application, built with Node.js, Express.js, Prisma ORM, and PostgreSQL.

## Tech Stack

- **Runtime:** Node.js v23 (LTS recommended)
- **Framework:** Express.js v5
- **ORM:** Prisma v6 (with Prisma Migrate)
- **Database:** PostgreSQL (Neon cloud in production, local in development)
- **Auth:** JWT (jsonwebtoken) + bcrypt
- **Validation:** Zod
- **Security:** Helmet, CORS
- **Hosting:** Render (auto-deploy from GitHub `main`)

## Prerequisites

- [Node.js](https://nodejs.org/) LTS or current
- npm (bundled with Node.js)
- Git
- A local PostgreSQL instance **or** a [Neon](https://neon.tech) database for development

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/NOTQ-Graduation-Project/NOTQ-Backend
cd NOTQ-Backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in the required values. See `.env.example` for descriptions.
**Never commit your `.env` file or any secrets to Git.**

### 4. Run database migrations

```bash
npx prisma migrate deploy
```

### 5. Start the development server

```bash
npm run dev
```

### 6. Start the production server

```bash
npm start
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/auth/register` | Register a new parent account |
| POST | `/api/auth/login` | Log in and receive a JWT |

## Project Structure

```
prisma/
├── schema.prisma         # Prisma schema
└── migrations/           # Committed migration history

src/
├── app.js                # Express app setup (middleware, routes)
├── server.js             # HTTP server entry point
├── auth/
│   ├── auth.controller.js
│   ├── auth.routes.js
│   └── auth.schema.js    # Zod validation schemas
├── config/
│   └── env.js            # Environment variable loading & validation
├── db/
│   └── prisma.js         # Prisma Client singleton
├── middleware/
│   ├── error-handler.js  # Global error handler
│   └── not-found.js      # 404 handler
└── routes/
    └── index.js          # Root API router
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | HTTP port (default: 3000) |
| `NODE_ENV` | No | `development` or `production` |
| `DATABASE_URL` | **Yes** | PostgreSQL connection string (pooled on Neon) |
| `DIRECT_URL` | **Yes** | PostgreSQL direct connection string (required for Prisma migrations on Neon) |
| `CORS_ORIGIN` | No | Comma-separated allowed origins (e.g. `https://app.example.com`). Leave blank to allow all origins in development. |
| `JWT_SECRET` | **Yes** | Secret key for signing JWTs |
| `JWT_EXPIRES_IN` | No | JWT expiry (default: `7d`) |

## Deployment (Render)

The project is configured for [Render](https://render.com) via `render.yaml`.

| Setting | Value |
|---|---|
| **Build Command** | `npm ci && npm run build` |
| **Start Command** | `npm start` |
| **Build script** | `prisma generate && prisma migrate deploy` |

Add `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, and `CORS_ORIGIN` in the Render dashboard (never commit them).

## Development Guidelines

- Create a separate branch for each feature or task.
- Use meaningful commit messages.
- Open a Pull Request before merging into `main`.
- **Do not commit `.env`, credentials, or other sensitive data.**
- Keep this README updated as the project evolves.