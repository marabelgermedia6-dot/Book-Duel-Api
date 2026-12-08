# Book Duel API

Backend API for **Book Duel**, a literary tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Marabel Ginga Germedia (andrewford2), BSCS 3-1
- Group and game concept: Team C3 (3-1)

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/andrewford2/Book-Duel-api.git
cd Book-Duel-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD` and a strong JWT secret.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | book_duel | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (your own) | Secret for signing JWT tokens. Min 32 chars. |

## Endpoints (Hub Contract v1.2)

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| POST | /auth/register | Register a new account (always PLAYER) | 201 |
| POST | /auth/login | Log in, get JWT | 200 |
| GET | /auth/me | Get current account | 200 |
| GET | /users | List all accounts (Admin) | 200 |
| PATCH | /users/{id} | Change account role (Admin) | 200 |
| GET | /question-sets | List question sets (paged, filtered, sorted) | 200 |
| POST | /question-sets | Create a question set (Host) | 201 |
| GET | /question-sets/{id} | Read one set | 200 |
| GET | /question-sets/{id}?include=questions | Read one set with questions and choices | 200 |
| PATCH | /question-sets/{id} | Edit a set | 200 |
| DELETE | /question-sets/{id} | Delete a set | 200 |
| PUT | /question-sets/{id}/cover | Upload cover image (Host) | 200 |
| GET | /question-sets/{setId}/questions | List questions in a set (paged, filtered, sorted) | 200 |
| POST | /question-sets/{setId}/questions | Create a question with choices (Host) | 201 |
| PATCH | /question-sets/{setId}/questions/{questionId} | Edit a question | 200 |
| DELETE | /question-sets/{setId}/questions/{questionId} | Delete a question | 204 |
| GET | /question-sets/{setId}/questions/{questionId}/choices | List choices for a question | 200 |
| PATCH | /question-sets/{setId}/questions/{questionId}/choices/{choiceId} | Edit a choice | 200 |
| DELETE | /question-sets/{setId}/questions/{questionId}/choices/{choiceId} | Delete a choice | 204 |
| POST | /sessions | Create a session and get join code (Host) | 201 |
| GET | /sessions/{code} | Host reviews session results | 200 |
| PATCH | /sessions/{code} | Host ends session | 200 |
| POST | /sessions/{code}/players | Player joins with nickname | 201 |
| POST | /sessions/{code}/rounds | Host starts next round | 201 |
| GET | /sessions/{code}/rounds/current | Current question or latest result | 200 |
| POST | /sessions/{code}/answers | Submit an answer | 201 |
| GET | /sessions/{code}/leaderboard | HP and score ranking | 200 |

## What "completed" means in my game

A player completed the game when they answered all questions in the tournament (the session ended), regardless of whether they were eliminated or won.

## Tables

1. users
2. hosts
3. question_sets
4. questions
5. choices
6. sessions
7. session_players
8. rounds
9. answers

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |

## How to run the tests

| Command | What it does |
|---|---|
| npm test | Runs all Jest unit and HTTP tests |
| npm run test:coverage | Runs tests with coverage report |

Tests use a `_test` database (separate from your development database) that is created and migrated automatically before the test suite runs. The seed data is loaded so seeded accounts (e.g. `HOST001` / `demo123`) can be used in tests.
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Live API

[![CS 313 check](https://github.com/marabelgermedia6-dot/Book-Duel-Api/actions/workflows/check.yml/badge.svg)](https://github.com/marabelgermedia6-dot/Book-Duel-Api/actions/workflows/check.yml)

Live API: https://book-duel-marabelgermedia6-dot.onrender.com/api/v1

API documentation (Swagger UI): `https://book-duel-marabelgermedia6-dot.onrender.com/api/v1/docs/`

## Deploying to Render

1. Sign in to [render.com](https://render.com) with your GitHub account.
2. Click **New > Blueprint** and select this repository.
3. Render reads `render.yaml`. Set the four `sync: false` values in the dashboard:
   - `HUB_API_KEY` — a long random string (48+ hex chars)
   - `CORS_ORIGINS` — e.g. `http://localhost:5173`
   - `ADMIN_SCHOOL_ID` — your school ID
   - `ADMIN_PASSWORD` — at least 12 characters
4. Click **Apply**. Render creates the web service and PostgreSQL database, runs migrations on start, and creates the first admin from the env vars.
5. Wake the service by opening `/api/v1/health` (first call may take ~1 minute on the free tier).