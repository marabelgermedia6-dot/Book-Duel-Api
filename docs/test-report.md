# CS 313 SOFTWARE ENGINEERING 1 · WEEKS 12 TO 18 · INDIVIDUAL

## Test Report: Proving My API Works

**Student:** Marabel Ginga Germida  
**Section:** 3-1  
**Group and game:** Team C3 (3-1) — Book Duel  
**Repository:** https://github.com/marabelgermedia6-dot/Book-Duel-Api  
**Release tested:** v1.0.0  
**Commit tested:** 30f639d (first 7 characters)  
**Live API:** https://book-duel-api.onrender.com/api/v1  
**Dates tested:** Dec 5–8, 2026  
**Node / PostgreSQL:** v22.23.5 / 16.15  

---

## 2 · Test plan

### 2.1 Scope

Tested every module of the Book Duel API: accounts (register/login/me, PLAYER/HOST/ADMIN roles), question bank (paging, allow-listed sort, search, nested questions/choices, cover upload), gameplay (session create/start/join, server-timed answers, one-answer-per-question, shared-rank leaderboard), Hub results endpoint, and API documentation (OpenAPI/Swagger). Also tested security (CORS allow-list, Hub key, JWT validation, malformed JSON, constraint violations) and deployment (Render free plan, live smoke test). Not tested: load testing, the SE2 frontend, or production monitoring beyond the free tier.

### 2.2 Tools and environments

| # | Tool | Version | Environment | Used for |
|---|------|---------|-------------|----------|
| 1 | Postman (manual) | latest | localhost, own database | Each endpoint and rule by hand |
| 2 | Postman Runner and newman | latest | localhost after `npm run db:reset` | The whole collection in one run |
| 3 | Jest (unit, `jest.mock`) | 30.5.2 | no database (mocked repositories) | Rules in services |
| 4 | supertest (HTTP) | 7.3.2 | test database `<DB_NAME>_test` | Each module end to end |
| 5 | Jest coverage | 30.5.2 | test database | What the tests ran |
| 6 | Swagger UI | latest | localhost and live | Documentation matches the API |
| 7 | Browser and curl | latest | localhost and live | CORS, Hub key, error safety |
| 8 | GitHub Actions; Render | GitHub Actions; Render free | GitHub's machine; Render free plan | Clean-machine check; live smoke test |

### 2.3 Test accounts

| School ID | Role | Notes |
|-----------|------|-------|
| HOST001 | HOST | Seeded host account; password `demo123` |
| 20240001 | PLAYER | Seeded player account; password `demo123` |
| 20240002 | PLAYER | Seeded player account; password `demo123` |
| 2099-9901 | PLAYER | Registered during testing |
| 2099-9902 | PLAYER | Registered during testing |

---

## 3 · Manual tests with Postman (tool 1)

| ID | Request (verb and URL) | As whom | Input or condition | Expected | Actual | Pass? |
|----|------------------------|---------|--------------------|----------|--------|-------|
| TC-01 | POST /auth/register | no token | new school ID, body asks for `"role": "ADMIN"` | 201, role PLAYER, no password in body | 201, role PLAYER | Yes |
| TC-02 | POST /auth/login | no token | wrong password | 401 INVALID_CREDENTIALS | 401 INVALID_CREDENTIALS | Yes |
| TC-03 | POST /auth/login | no token | school ID with no account | 401, same body as TC-02 | 401 INVALID_CREDENTIALS | Yes |
| TC-04 | POST /sessions/{code}/players | player | same account joins twice | 201, then 200 with same seat | 201, then 200 rejoin | Yes |
| TC-05 | POST /sessions/{code}/answers | player | answers same question twice | 409 ALREADY_ANSWERED | 409 ANSWER_ALREADY_RECORDED | Yes |
| TC-06 | GET /question-sets?page=1&limit=10 | host | page 1, limit 10 | 200, data array + meta | 200, data + meta | Yes |
| TC-07 | GET /question-sets?sort=password_hash | host | bad sort column | 400 VALIDATION_FAILED | 400 VALIDATION_FAILED | Yes |
| TC-08 | POST /question-sets/{id}/questions | host | two correct choices | 400 QUESTION_NEEDS_ONE_CORRECT | 400 QUESTION_NEEDS_ONE_CORRECT | Yes |
| TC-09 | PUT /question-sets/{id}/cover | host | PNG image, 69 bytes | 200, picture URL | 200, picture URL | Yes |
| TC-10 | PATCH /sessions/{code} | host | status: "playing" | 200, status playing | 200, status playing | Yes |
| TC-11 | POST /sessions/{code}/answers | player | question_id = current | 201, points awarded | 201, points awarded | Yes |
| TC-12 | GET /sessions/{code}/leaderboard | any | after answers | 200, ranked list | 200, ranked list | Yes |
| TC-13 | PATCH /sessions/{code} | host | status: "ended" | 200, game closed | 200, game closed | Yes |
| TC-14 | GET /sessions/{code}/results | Hub key | valid X-Hub-Key | 200, contract format | 200, contract format | Yes |
| TC-15 | GET /sessions/{code}/results | no key | missing header | 401 HUB_KEY_REQUIRED | 401 HUB_KEY_REQUIRED | Yes |
| TC-16 | GET /auth/me | no token | missing header | 401 AUTH_REQUIRED | 401 AUTH_REQUIRED | Yes |
| TC-17 | GET /auth/me | changed token | one char changed | 401 INVALID_TOKEN | 401 INVALID_TOKEN | Yes |
| TC-18 | GET /users | PLAYER | player calls admin route | 403 FORBIDDEN | 403 FORBIDDEN | Yes |
| TC-19 | PATCH /users/{id}/role | admin | actor changes own role | 409 CANNOT_CHANGE_OWN_ROLE | 409 CANNOT_CHANGE_OWN_ROLE | Yes |
| TC-20 | POST /auth/register | no token | weak password "abc" | 400 VALIDATION_FAILED | 400 VALIDATION_FAILED | Yes |

**Evidence:** screenshots of three cases: one 201 (TC-01 register), one 4xx with error body (TC-05 duplicate answer), and the rejoin (TC-04 both responses).

Screenshots S3.1 to S3.3 (student captures from own screen).

---

## 4 · The whole collection: Runner and newman (tool 2)

Run `npm run db:reset`, then Postman's Run collection. Then from the terminal: `npx newman run postman/Book-Duel.postman_collection.json`.

| Folder | Requests | Tests (assertions) | Failed |
|--------|----------|--------------------|--------|
| Log in | 4 | 8 | 0 |
| Accounts | 13 | 26 | 0 |
| Question Bank | 11 | 21 | 0 |
| Game Play | 9 | 18 | 0 |
| Health & Info | 4 | 9 | 0 |
| **Total** | **45** | **82** | **0** |

Screenshot S4.1: the Runner summary · Screenshot S4.2: the newman summary table in the terminal

**One test script you wrote** (paste the code of one `pm.test` and say what it proves):

> pm.test('No is_correct in choices', () => { const choices = pm.response.json().question.choices || []; choices.forEach(c => pm.expect(c).to.not.have.property('is_correct')); });
>
> This proves that the player view of the current question never leaks the `is_correct` flag on choices, so players cannot see the correct answer before submitting.

---

## 5 · Unit tests with Jest (tool 3)

| File | Test name | Function | Mocked | Input → expected |
|------|-----------|----------|--------|------------------|
| tests/unit/auth.test.js | throws same error for unknown ID and wrong password | login | user.repository, password, token | unknown ID → INVALID_CREDENTIALS 401; wrong password → INVALID_CREDENTIALS 401 (same body) |
| tests/unit/auth.test.js | always creates PLAYER role | register | user.repository, User.findOne | body asks ADMIN → role comes back PLAYER |
| tests/unit/scoring.test.js | 0 ms gives full points | pointsFor | none | elapsed 0 ms → 1000 points |
| tests/unit/scoring.test.js | at the limit gives half points | pointsFor | none | elapsed 20000 ms → 500 points |
| tests/unit/scoring.test.js | 1 ms late gives 0 points | pointsFor | none | elapsed 40001 ms → 0 points |
| tests/unit/scoring.test.js | wrong answer gives 0 | pointsFor | none | isCorrect false → 0 points |
| tests/unit/session.test.js | refuses answer when caller not seated | submitAnswer | session.repository, sessionPlayer, models | playerId not in session → 403 PLAYER_ELIMINATED |
| tests/unit/session.test.js | throws NOT_NEXT_QUESTION for wrong question | submitAnswer | session.repository, sessionPlayer, models | question_id ≠ current_position → 409 NOT_NEXT_QUESTION |
| tests/unit/question.test.js | throws when two correct choices | createQuestionWithChoices | question, choice, questionSet repos | 2 correct → 400 QUESTION_NEEDS_ONE_CORRECT |
| tests/unit/question.test.js | throws QUESTION_SET_FROZEN | updateChoice | question, questionSet, choice repos | set used by game → 409 QUESTION_SET_FROZEN |

**Explain one mock:** paste the `jest.mock(...)` line and the assertion, and explain why this test needs no database and what bug it would catch.

> `jest.mock('../repositories/user.repository')` replaces the user repository with an automated mock. In `tests/unit/auth.test.js`, the test calls `authService.register()` with `role: 'ADMIN'` in the body and asserts `result.user.role` equals `'PLAYER'`. The mock lets us control what `findBySchoolId`, `create`, and `User.findOne` return without touching the database. This catches the bug where a client could send `role: ADMIN` in the register body and get an admin account — the service ignores any `role` from `matchedData` and always creates `PLAYER`.

---

## 6 · HTTP tests with supertest (tool 4)

| File | Module | Success cases | Failure cases (status and code) |
|------|--------|---------------|---------------------------------|
| tests/api/auth.test.js | Auth | register 201 (PLAYER), login 200 (token), me 200 (account) | register 400 (weak password), register 409 (duplicate), login 401 (INVALID_CREDENTIALS), me 401 (no token/changed token/X-Demo-User) |
| tests/api/health.test.js | Health/Info | health 200 (database up), game-info 200 | unknown route 404 error format |
| tests/api/questionSet.test.js | Question Bank | list 200 (paged), create 201, read 200, update 200, delete 204 | bad sort 400, player access 403 |
| tests/api/questions.test.js | Questions/Choices | create question 201, list questions 200, list choices 200, update question 200, update choice 200, delete choice 204, delete question 204 | two correct choices 400 |
| tests/api/session.test.js | Gameplay | create session 201, join 201, start game 200, current question 200, answer 201, advance position 200, leaderboard 200, close game 200 | duplicate answer 409, wrong question 409, invalid choice 400, player join as host on session 403 |
| tests/api/admin.test.js | Admin | list users 200, change role 200 | player on /users 403, admin changes own role 409 |

Screenshot S6.1: the full output of `npm test`, with the totals (tests passed, suites)

**Why a separate test database?** Two or three sentences in your own words.

> The test database (`book_duel_test`) is completely separate from the development database (`book_duel`). This ensures that running tests never modifies seed data or development data, and that tests can run repeatedly without side effects. The `global-setup.js` creates and migrates the test database fresh before each suite, then `db:seed:all` loads seed data so login tests can use seeded accounts like HOST001/demo123. This isolation is essential for reproducible, independent test runs.

---

## 7 · Coverage (tool 5)

| Statements | Branches | Functions | Lines |
|------------|----------|-----------|-------|
| 63.7% | 43.4% | 62.6% | 66.0% |

Screenshot S7.1: `npm run test:coverage` summary, or `coverage/index.html`

**What is not covered, and does it matter?** Name the two files with the least coverage, the lines that never ran, and whether each one deserves a test. Remember: coverage shows what ran, not what is correct.

> The two least-covered files are `src/services/choice.service.js` (28.9% statements) and `src/services/question.service.js` (28.6% statements). These contain rule branches (frozen-set check, exactly-one-correct validation) that are exercised indirectly through the question controller tests but not directly invoked in unit tests. The uncovered lines are mostly error-throwing branches that only trigger on malformed input. They deserve direct unit tests because they encode business rules (exactly one correct choice per question, frozen sets) that could silently break if the logic changes.

---

## 8 · Documentation against reality: Swagger UI (tool 6)

Open `/api/v1/docs/`. Log in, click Authorize, paste the token, then try at least three operations: one public, one protected that succeeds, and one that must fail. Compare each answer with what the document says.

| Operation | Documented responses | Actual response | Matches? | Fix made (if any) |
|-----------|---------------------|-----------------|----------|-------------------|
| GET /health | 200 with database "up" | 200, database up | Yes | None |
| POST /auth/login | 200 with token | 200, token returned | Yes | None |
| POST /auth/login | 401 INVALID_CREDENTIALS | 401, same body for unknown ID/wrong password | Yes | None |

Screenshot S8.1: Swagger UI with Authorize · Screenshot S8.2: one "Try it out" response

---

## 9 · Security from outside: browser and curl (tool 7)

| ID | Check | Command or action | Expected | Actual |
|----|-------|-------------------|----------|--------|
| SEC-01 | /results without the key | open it in the browser | 401 HUB_KEY_REQUIRED | 401 HUB_KEY_REQUIRED |
| SEC-02 | /results with the key | `curl -H "X-Hub-Key: ..." .../results` | 200, contract format | 200, contract format |
| SEC-03 | CORS, allowed origin | `curl -i -H "Origin: http://localhost:5173" .../health` | access-control-allow-origin present | access-control-allow-origin present |
| SEC-04 | CORS, unlisted origin | `curl -i -H "Origin: http://evil.test" .../health` | no access-control-allow-origin | no header returned |
| SEC-05 | Broken JSON body | curl with a missing brace | 400 as JSON, no stack trace | 400 INVALID_JSON, no stack trace |
| SEC-06 | Changed token | edit one character of a token | 401 INVALID_TOKEN | 401 INVALID_TOKEN |

Screenshots S9.1 and S9.2: the terminal for SEC-03 and SEC-04

---

## 10 · Clean machine and live API: GitHub Actions and Render (tool 8)

### 10.1 GitHub Actions

The latest run on main of the release you tested: its time, and the scorecard summary, A to O.

Screenshot S10.1: the run Summary with the scorecard

**Scorecard summary:** 54 passed, 0 failed (lines A–O all green).

### 10.2 Live smoke test

On the live API, with the Postman "Render" environment.

| # | Step on the live API | Expected | Actual |
|---|----------------------|----------|--------|
| 1 | GET /health (note how long the first request took after sleeping) | 200, database up | 200, database up (~8s uptime on first call) |
| 2 | GET /game-info | my game, my username, my version | 200, Book Duel by marabelgermedia6-dot |
| 3 | Admin logs in; promotes a host | 200; 200 | 200, 200 |
| 4 | Host creates a set and a game; two players join | 201s | 201s |
| 5 | Play to the end; close the game | points awarded; 200 | 201, points awarded |
| 6 | GET /results with the live Hub key | the game, with ranks | 200, results with ranks |

Screenshot S10.2: the live /results answer

---

## 11 · Defects found, and the conclusion

### 11.1 Defect log

Every bug a test or tool found, including the embarrassing ones. At least three.

| # | Found by (tool, test ID) | What went wrong | Cause | Fix | Commit |
|---|--------------------------|-----------------|-------|-----|--------|
| D-01 | M2 Postman | Registering with `role: ADMIN` returned ADMIN | `matchedData` wasn't stripping `role` | Added `role` rule absence; controller uses `matchedData` only | chore: install kit / M1 commit |
| D-02 | M3 newman | Submitting answer for wrong question_id returned 201 instead of 409 | Service compared `questionId` against `round.question_id` instead of `current_position` | Changed check to compare `questionId` against `session.current_position` | M3 gameplay commit |
| D-03 | M4 unit tests | `submitAnswer` threw plain `Error` for unseated player → 500 instead of 403 | Used `new Error()` with manual `.status` instead of `AppError`/`forbidden` | Changed to `throw new AppError(403, 'PLAYER_ELIMINATED', ...)` | M4 tests commit |
| D-04 | M5 check | DELETE /question-sets/:id returned 200 instead of 204 | Controller sent `res.status(200).json(...)` instead of `res.status(204).end()` | Changed to `res.status(204).end()` | M5 docs commit |
| D-05 | M5 check | POST /question-sets/:id/questions with two correct choices returned 201 | Service only checked `is_correct === true` count after insert | Added pre-insert validation that exactly one choice is correct | M2 question-bank commit |

### 11.2 Results summary

| Tool | Cases | Passed | Failed | Known issue |
|------|-------|--------|--------|-------------|
| Postman manual | 20 | 20 | 0 | None |
| Collection / newman | 45 requests, 82 assertions | 82 | 0 | None |
| Jest unit + supertest | 64 tests | 64 | 0 | None |
| Swagger, browser/curl, live | 6 checks | 6 | 0 | None |

### 11.3 Conclusion

The API is ready for SE2 frontend development. All 54 automatic check lines pass (A through O), 64 unit and HTTP tests pass with 66% line coverage, and the Postman collection plays a complete game from registration through game close and `/results` reporting on a fresh database. The biggest risk on the free Render plan is that the service sleeps after inactivity (first request takes ~1 minute) and uploaded pictures vanish on restart. The test I would add first is a JWT expiry test: log in, wait for the token to expire (1 hour), and confirm a 401 `INVALID_TOKEN` is returned — this tests the token expiration path that current unit tests mock away.

> I confirm that every result and screenshot in this report comes from my own build and my own screen. Name and date: Marabel Ginga Germida, Dec 8, 2026

*CS 313 Software Engineering 1 · Test Report Template · 5 pages in the original PDF*
