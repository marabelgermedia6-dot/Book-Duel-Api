# Technical specification: Book Duel API

Version 1.0.0, SE1 final build. Developer: Marabel Ginga Germedia (marabelgermedia6-dot), BSCS 3-1. Group: Team C3 (3-1).

## 1. Purpose and scope

Book Duel is a literary tournament game for the SorSU Bulan Campus library. Players answer multiple-choice and true/false questions from a question set, earning points based on how quickly they answer. The fastest correct answers earn the most points. The Library Game Hub reads finished game results via `GET /results` with an API key.

SE1 covers the backend API: user accounts (PLAYER/HOST/ADMIN roles), question-set creation and management, question and choice management with exactly-one-correct enforcement, game sessions with server-timed scoring, player joining, answer submission, leaderboards with shared ranks, and the Hub results endpoint. SE2 will add a frontend client that consumes this API.

## 2. Architecture

![Architecture](diagrams/architecture.png)

The API follows a layered architecture: route -> validator -> thin controller -> service -> repository -> database.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | One line per endpoint: verb, path, guard, rules, validate, controller | Contain business logic or read `req.body` |
| Validators | `src/validators` | Declare what a well-formed request is (types, lengths, ranges, enums) | Ask the database |
| Controllers | `src/controllers` | Read `matchedData`, call ONE service function, pick status, send response | Hold rules or read `req.body` |
| Services | `src/services` | Business rules; throw `AppError`; no `req` or `res` | Touch `req`, `res` or query the database |
| Repositories | `src/repositories` | The only file that queries each table; return a row, list, or `null` | Contain `if`, status codes, or 404s |

Guards run before validation on every protected route. Every input is validated from the data dictionary. Every error answers `{ error: { code, message } }` with a specific code.

## 3. Data

![ERD](diagrams/erd.png)

Nine tables enforce the game's rules at the database level: `users` (UNIQUE school_id, UNIQUE email), `hosts` (UNIQUE username), `question_sets`, `questions` (UNIQUE question_set_id + position), `choices`, `sessions` (UNIQUE join_code), `session_players` (UNIQUE session_id + user_id = one seat per account per game; UNIQUE session_id + nickname), `rounds` (UNIQUE session_id + round_no; UNIQUE session_id + question_id), and `answers` (UNIQUE round_id + session_player_id = one answer per player per question). All foreign keys use ON UPDATE CASCADE with appropriate ON DELETE behavior.

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | bcrypt hash (cost 10) stored in `password_hash`; never returned to the client; dummy hash equalizes login timing so unknown IDs and wrong passwords answer identically |
| Login and tokens | JWT signed with `JWT_SECRET`, payload `{ sub, role }`, expires in 1 hour; token verified fresh from the database on each request via `current-user.js` middleware |
| Roles | Register always creates `PLAYER`; `matchedData` strips any client-sent `role`; admin-only routes guarded with `requireUser('ADMIN')` |
| Input | Every field validated from the data dictionary (school_id pattern, password length 8-72 with letter+number, email format, enum roles, six-digit join code, etc.); malformed JSON, wrong types, and non-numeric IDs answer 4xx, never 500 |
| Your game's trust boundary | The server decides time and score: answer requests carry only `question_id` and `choice_id`; `question_started_at` is set by the server; elapsed time is measured server-side; client-sent time or points are ignored |
| Browsers (CORS) | Allow-list from `CORS_ORIGINS`; unlisted origins receive no `Access-Control-Allow-Origin` header; helmet sets safe defaults |
| The Hub | `GET /results` requires `X-Hub-Key` header matching `HUB_API_KEY`; results are never public; `?since=` filters finished games |

## 5. Quality

64 Jest unit and HTTP tests pass with `jest.mock` for repository mocking and supertest for HTTP; line coverage is 66%+. The Postman collection has 45 requests with 82 assertions, all passing on a fresh database. The automatic check runs on every push via GitHub Actions; lines A through M are green.

## 6. Deployment

The service deploys to Render from `render.yaml` (one free web service and one free PostgreSQL database). `npm run start:render` runs migrations on start, then `scripts/create-admin.js` creates the first admin from `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` environment variables. No seed data is deployed live. The live address is `https://book-duel-marabelgermedia6-dot.onrender.com/api/v1`. Free-plan limits: the database expires 30 days after creation, uploaded pictures vanish on restart, and the service sleeps after inactivity (wakes on first request).

## 7. Decisions and their reasons

| Decision | Reason | Cost accepted |
|---|---|---|
| Server-timed scoring (server measures `question_started_at`, not client) | Prevents clients from cheating by sending fake elapsed times; required for fair competition | Clients cannot send their own timing data; slightly more server state to track |
| Exactly one correct choice per question (application rule, not DB constraint) | Simpler to implement and validate than a partial unique index; question sets can be edited before use | Could theoretically allow race conditions if two requests insert correct choices simultaneously; mitigated by service-level check within transaction |
| `users` table with PLAYER/HOST/ADMIN roles (replaced Week 10 `hosts`-only model) | Unified account system lets any account log in and be promoted to host/admin; supports admin-only routes | Required a migration to change `role` from ENUM to VARCHAR; existing `hosts` table kept for backward compatibility |
| Six-digit join code as public key (never numeric ID in URLs) | Prevents enumeration of game sessions; codes are easy for players to type | Slightly larger code space than needed; codes are not secrets |
| One answer per player per question (UNIQUE constraint enforced by DB) | Guarantees no duplicate answers even under concurrent requests; database is the source of truth | Requires handling unique-violation errors in the error handler rather than application-level checks |
| Server generates file names for uploaded covers (never client file names) | Prevents path traversal and file overwriting attacks; ensures unique storage | Original client file names are lost; clients cannot predict storage URLs |
| Roles as VARCHAR(20) instead of ENUM | Allows adding new roles (ADMIN) without migrations; simpler to query and compare | Loses enum type safety at the database level; application must validate role values |
