# Development journey: Book Duel API

Student: Marabel Ginga Germedia · Section: 3-1 · Group: Team C3 (3-1)

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens

- Dates worked: Dec 5–6, 2026 · Time spent: [hours]
- Goal: Install the Weeks 12-18 kit and configure the auth infrastructure (JWT, bcrypt, error handling, CORS) on the Book Duel API.
- What I built: kit files copied into the repo; `.env` / `.env.example` with `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`; `src/config/env.js` exposes `env.jwt`, `env.bcryptRounds`, `env.corsOrigins`; `sequelize-cli` moved to `dependencies`; `src/errors/app-error.js`, `src/errors/constraint-map.js`, `src/middlewares/require-user.js`, `src/middlewares/validate.js`; `src/models/user.js` registered in `src/models/index.js`; `src/security/password.js`, `src/security/token.js`; `src/validators/auth.validator.js`; `src/services/auth.service.js`, `src/services/user.service.js`; `src/controllers/auth.controller.js`, `src/controllers/user.controller.js`; `src/routes/auth.routes.js`, `src/routes/user.routes.js`; migration `change-user-role-to-string` (ENUM→VARCHAR(20) for PLAYER/HOST/ADMIN roles); seeder `demo-passwords` (promotes HOST001 to ADMIN); updated Week 11 controllers/routes to use `req.user` via `current-user.js` middleware; Postman collection with 31 requests.
- Evidence: pull request link: [pending] · commit hashes: [pending]
- Problem I hit: [the error or wrong behaviour]
- How I solved it: [what you tried, what worked, where you found the answer]
- Decision I made and why: [a rule, a limit or a name, and its cost]
- Changes to my design set: role column changed from ENUM('player','host') to VARCHAR(20); HOST001 promoted to ADMIN via demo-passwords seeder.
- What I would explain to a classmate: [one idea, in your own words]

## M2 · The question bank

- Dates worked: Dec 6, 2026 · Time spent: [hours]
- Goal: Add question bank with paging, allow-listed sort, search, nested questions/choices under question sets, transactions, and cover image upload.
- What I built: `src/repositories/question.repository.js`, `src/repositories/choice.repository.js` (findAndCountAll with Op.iLike search, allow-listed sort); `src/services/question.service.js`, `src/services/choice.service.js` (owner-only 403, exactly one correct choice 400, frozen set 409, server-assigned positions, transaction for create question+choices); `src/controllers/question.controller.js`, `src/controllers/choice.controller.js`; `src/controllers/uploadCover.controller.js`; `src/validators/question.validator.js`; `src/routes/question.routes.js`; updated `src/repositories/questionSet.repository.js` (paging, sort, search, isQuestionSetUsedByGame), `src/services/questionSet.service.js`, `src/controllers/questionSet.controller.js`, `src/routes/questionSet.routes.js` (nested questions, cover upload); migration `add-picture-to-question-sets` (nullable picture column); `src/middlewares/upload-cover.js` (PNG/JPEG, ≤1MB, server-generated filename); `src/app.js` (serve /uploads static); updated Postman collection with Question Bank folder (41 requests total).
- Evidence: pull request link: [pending] · commit hashes: [pending]
- Problem I hit: [the error or wrong behaviour]
- How I solved it: [what you tried, what worked, where you found the answer]
- Decision I made and why: [a rule, a limit or a name, and its cost]
- Changes to my design set: added `picture` column to question_sets; question set is frozen (no question/choice changes) once used by a game session.
- What I would explain to a classmate: [one idea, in your own words]

## M3 · Gameplay

- Dates worked: Dec 6-7, 2026 · Time spent: [hours]
- Goal: Implement server-timed scoring gameplay: next-question-only, one answer per question (409), shared-rank leaderboard, /results reporting.
- What I built: `src/services/session.service.js` rewritten with `pointsFor()` pure function (server-timed scoring: base × (1 - elapsed/(2×limit))), `advancePosition()` (only current_position+1 allowed, closes previous round, creates new round), `startRound()` (starts game from waiting or creates next round), `submitAnswer()` (RUNNING check → seated check → current question check → choice check → transaction: insert answer + increment score + mark completed), `getLeaderboard()` (shared ranks: 1,2,2,4); migration `add-question-started-at-to-sessions` (nullable question_started_at), migration `add-current-position-to-sessions` (default 0), migration `add-base-points-to-questions` (default 1000) + `explanation` column; updated `src/models/session.js` (current_position, question_started_at fields), `src/models/question.js` (base_points, explanation fields), `src/models/answer.js` (round_id nullable); `src/controllers/session.controller.js` rewritten (PATCH /:code handles status=playing/ended and current_position, GET /:code/question never leaks is_correct, submitAnswer returns points/elapsed_ms); `src/routes/session.routes.js` (GET /:code/question, PATCH /:code with sessionStatusRules); `src/validators/session.validator.js` (codeParamRule, sessionStatusRules); `src/errors/constraint-map.js` (uq_one_answer → ANSWER_ALREADY_RECORDED); Postman collection: M3 gameplay tests (start game, current question no is_correct, advance position, answer submission, duplicate answer 409, wrong question 409, invalid choice 400).
- Evidence: pull request link: [pending] · commit hashes: [pending]
- Problem I hit: [the error or wrong behaviour]
- How I solved it: [what you tried, what worked, where you found the answer]
- Decision I made and why: [a rule, a limit or a name, and its cost]
- Changes to my design set: added question_started_at and current_position to sessions; added base_points and explanation to questions; gameplay uses position-based progression (not round-based random).
- What I would explain to a classmate: [one idea, in your own words]

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
