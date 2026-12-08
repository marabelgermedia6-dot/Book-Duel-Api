# Changelog

All notable changes, newest first.

## [1.0.0] (Weeks 12 to 18): SE1 final build
- Full API: accounts (JWT, bcrypt), question bank (paging, sort, search, transactions, cover upload), gameplay (server-timed scoring, next-question-only, one answer per question, shared-rank leaderboard, /results)
- Postman collection: 45 requests, 82 assertions, all passing on fresh database
- Jest tests: 64 tests passing, 66%+ line coverage
- OpenAPI 3 documentation with Swagger UI at /docs/
- Deployed to Render via render.yaml

## [0.3.0] (Week 14): Server preparation
- CORS allow-list, helmet, trust proxy, morgan logging
- DATABASE_URL support for Render deployment
- scripts/create-admin.js for first admin from env vars
- start:render script (migrate + create-admin + server)

## [0.2.0] (Week 13): Gameplay and question bank
- Server-timed scoring with points = base * (1 - elapsed / (2 * limit))
- Next question only, one answer per question (409), shared-rank leaderboard
- Question sets with paging, allow-listed sort, search, nested questions/choices
- Cover image upload (PNG/JPEG, ≤1 MB, server-generated filename)
- Freeze question sets used by games

## [0.1.0] (Week 12): Accounts, passwords and tokens
- Register (always PLAYER), login (JWT), GET /auth/me
- Admin user management (PATCH /users/:id/role, cannot change own role)
- bcrypt password hashing, JWT tokens, INVALID_CREDENTIALS for both failure cases
- Error handler: constraint→409, invalid JSON→400, AppError→own status

## [0.0.1] (Weeks 10 to 11): foundation
- User accounts, hosts, question sets, questions, choices
- Sessions, session players, rounds, answers
- Join flow with eight-question order, rejoin behaviour
