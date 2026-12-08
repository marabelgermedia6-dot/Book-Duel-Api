# API reference: Book Duel API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Is the API up, and can it reach the database? | nothing | 200, 503 |
| GET | `/game-info` | What the Hub shows about this game | nothing | 200 |
| GET | `/results` | Finished games, every player, and the podium (rule 7) | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Create a PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | School ID and password in, a token out | nothing | 200, 400, 401 |
| GET | `/auth/me` | The account of the token | login | 200, 401 |
| GET | `/users` | List all accounts (Admin only) | login | 200, 401, 403 |
| PATCH | `/users/{id}` | Change an account role (Admin only) | login | 200, 400, 401, 403, 404, 409 |

## Question Bank

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List question sets (paged, filtered, sorted) | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a question set (Host) | login | 201, 400, 401, 403 |
| GET | `/question-sets/{id}` | Read one question set (optionally with questions and choices) | login | 200, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Edit a question set (Host only, frozen sets return 409) | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}` | Delete a question set (Host only, frozen sets return 409) | login | 204, 401, 403, 404, 409 |
| PUT | `/question-sets/{id}/cover` | Upload a cover image (PNG or JPEG, at most 1 MB) | login | 200, 400, 401, 403, 404, 413 |
| GET | `/question-sets/{setId}/questions` | List questions in a set (paged, filtered, sorted) | login | 200, 400, 401, 403, 404 |
| POST | `/question-sets/{setId}/questions` | Create a question with its choices (in a transaction) | login | 201, 400, 401, 403, 404, 409 |
| GET | `/question-sets/{setId}/questions/{questionId}` | Read one question with its choices | login | 200, 401, 403, 404 |
| PATCH | `/question-sets/{setId}/questions/{questionId}` | Edit a question (frozen sets return 409) | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{setId}/questions/{questionId}` | Delete a question (frozen sets return 409) | login | 204, 401, 403, 404, 409 |
| GET | `/question-sets/{setId}/questions/{questionId}/choices` | List choices for a question | login | 200, 401, 403, 404 |
| PATCH | `/question-sets/{setId}/questions/{questionId}/choices/{choiceId}` | Edit a choice (frozen sets return 409) | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{setId}/questions/{questionId}/choices/{choiceId}` | Delete a choice (frozen sets return 409) | login | 204, 401, 403, 404, 409 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a session and get join code (Host) | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Host reviews session results | login | 200, 401, 403, 404 |
| PATCH | `/sessions/{code}` | Start the game (status: playing) or close it (status: ended) | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/players` | Player joins with nickname | nothing | 201, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/rounds` | Host starts next round (question) | login | 201, 401, 403, 404, 409 |
| GET | `/sessions/{code}/question` | Current question and choices (NEVER is_correct for players) | login | 200, 401, 403, 404, 409 |
| GET | `/sessions/{code}/rounds/current` | Current round (host view includes is_correct) | login | 200, 401, 403, 404 |
| POST | `/sessions/{code}/answers` | Submit an answer (server-timed scoring) | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | Score leaderboard with shared ranks | nothing | 200, 404 |

