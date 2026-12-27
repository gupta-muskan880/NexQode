# NexQode — Deployment & Operations Guide

> **Status:** Production-ready code, Docker, and Linux CI included. No production deployment has been performed without explicit user approval.

## Required Environment Variables (`backend/.env`)

- `NODE_ENV=production`
- `PORT=5000`
- `MONGO_URI` — MongoDB Atlas or replica-set URI (**required** in production; JSON fallback disabled)
- `JWT_SECRET` — random secret, **minimum 32 characters** (server fails fast in production if missing or weak)
- `ACCESS_TOKEN_TTL` — access token lifetime, default `15m`
- `ALLOWED_ORIGINS` — comma-separated HTTPS frontend origins (no trailing slashes)
- `PISTON_URL` — Self-hosted Piston endpoint (recommended: `http://127.0.0.1:2000` or internal service URL). *Public `emkc.org` Piston became whitelist-only on Feb 15, 2026.*
- `PISTON_API_KEY` — optional token if using a whitelisted remote Piston host
- `JUDGE0_API_KEY` / `JUDGE0_URL` — optional Judge0 fallback provider
- `HIDDEN_TESTS_PATH` — optional absolute path outside Git repo for restricted production hidden tests
- Optional tuning: `JUDGE_CONCURRENCY` (default `4`), `JUDGE_MAX_QUEUE` (default `50`), `JUDGE_LOCK_TTL_MS` (default `120000`), `JUDGE_STALE_RUNNING_MS` (default `180000`), `AI_USER_HOURLY_QUOTA` (default `60`)
- Optional AI: `GEMINI_API_KEY`, `GROQ_API_KEY`
- Optional Email/OAuth: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `BACKEND_URL`

## Local / Staging Setup with Docker Compose

```bash
# Start MongoDB + backend + frontend
docker compose up --build

# Include self-hosted isolated Piston code execution sandbox
docker compose --profile judge up --build
```

## Database Setup, Non-Destructive Seeding & Admin Bootstrap

```bash
# 1. Seed the 100 original verified DSA problems (idempotent, never deletes legacy data or user progress)
node backend/scripts/seedVerifiedDsaBank.js

# 2. Bootstrap an admin account (no default passwords exist)
BOOTSTRAP_ADMIN_EMAIL=admin@yourdomain.com \
BOOTSTRAP_ADMIN_USERNAME=SiteAdmin \
BOOTSTRAP_ADMIN_PASSWORD='StrongRandomPassword123!' \
node backend/scripts/bootstrapAdmin.js
```

Note: Mongoose auto-creates indexes on startup (`Problem` `{ difficulty, tags }`, `{ source }`, `{ slug }`, sparse `{ canonicalProblemId }`; `Submission` `{ userId, createdAt }`, `{ userId, problemId, createdAt }`, unique partial `uniq_active_running_submission`; `SubmissionLock` TTL on `expiresAt`).

## Health, Monitoring & Operations

- `GET /health` — liveness probe
- `GET /ready` — readiness probe (`503` in production if MongoDB is unreachable)
- `GET /execute/providers?live=true` — live judge provider reachability (never exposes API keys)
- `GET /execute/queue` — bounded queue & distributed lock telemetry
- `POST /execute/reap-stale` (admin-only) — recovers stuck `Running` submissions older than `JUDGE_STALE_RUNNING_MS`
- `GET /api/admin/overview` & `GET /api/admin/health` (admin-only) — full platform telemetry

## Backup, Recovery & Rollback

- **MongoDB backup**: schedule daily `mongodump --uri="$MONGO_URI" --archive=nexqode-$(date -u +%F).gz --gzip` to encrypted object storage (keep 30-day retention).
- **Restore**: `mongorestore --uri="$MONGO_URI" --archive=<file>.gz --gzip --nsInclude='nexqode.*'`.
- **Rollback**:
  1. Deploy previous container/commit tag (`git checkout <prev-sha>` or redeploy prior image).
  2. Migrations/seeders are additive and non-destructive — no schema drops required on rollback.
  3. Re-verify `GET /ready`, `GET /execute/providers?live=true`, and login/submit smoke test.
