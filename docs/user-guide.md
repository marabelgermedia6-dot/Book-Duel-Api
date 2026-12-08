# User guide: Book Duel API

How each kind of user works with the API. Base URL: `https://book-duel-marabelgermedia6-dot.onrender.com/api/v1`. Every endpoint can be tried in Swagger UI at `/api/v1/docs/`.

## Players

1. Create an account: `POST /auth/register` with `school_id`, `full_name`, `email`, and `password` (8-72 characters, at least one letter and one number). Register always creates a `PLAYER` account, even if you send `role: ADMIN`.
2. Log in and keep the token: `POST /auth/login` with your `school_id` and `password`. The response includes a `token` (JWT). Send it as `Authorization: Bearer <token>` on every request that needs a caller.
3. Join a game: `POST /sessions/{code}/players` with your `nickname` (2-20 characters). If you already have a seat in this session, you get it back with `rejoined: true`. You cannot be seated in two running games at once.
4. Play: `GET /sessions/{code}/question` shows the current question and choices (no `is_correct`). `POST /sessions/{code}/answers` with `question_id` and `choice_id` submits your answer. Points are computed by the server based on how quickly you answer; you cannot answer the same question twice.
5. Check progress: `GET /sessions/{code}/leaderboard` shows scores with shared ranks (1, 2, 2, 4).

A player completes the game when they answer every question in the set.

## Hosts

1. Prepare content: `POST /question-sets` with a `title`, optional `description`, `subject`, and `grade_level`. Then `POST /question-sets/{id}/questions` to add questions with their choices. Exactly one choice per question must be correct. You can upload a cover image with `PUT /question-sets/{id}/cover` (PNG or JPEG, at most 1 MB).
2. Start a game: `POST /sessions` with `questionSetId` to create a session and get a six-digit join code. Share the code with players. `PATCH /sessions/{code}` with `status: "playing"` starts the game at question 1.
3. Run the game: `POST /sessions/{code}/rounds` starts the next round. `GET /sessions/{code}/question` shows the current question (host view includes `is_correct`). `PATCH /sessions/{code}` with `current_position` advances to the next question. `PATCH /sessions/{code}` with `status: "ended"` closes the game.

## Admins

Managing accounts and roles: `GET /users` lists all accounts. `PATCH /users/{id}/role` changes an account's role (PLAYER/HOST/ADMIN); you cannot change your own role. The first admin on a new server is created from `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` environment variables.

## The Library Game Hub

`GET /results?since=` with the `X-Hub-Key` header returns finished games after the given date, each with rank and podium (top 3 players by score). This endpoint is never public; it requires the Hub key.

## When something goes wrong

Every error answers `{ "error": { "code", "message" } }`. Common codes:
- `INVALID_CREDENTIALS` (401): wrong password or unknown school ID — both give the same answer
- `AUTH_REQUIRED` (401): no token, or token is missing/malformed
- `INVALID_TOKEN` (401): forged, damaged, or expired token
- `FORBIDDEN` (403): logged in but not allowed (for example, player on an admin route)
- `NOT_FOUND` (404): no such item or no such route
- `VALIDATION_FAILED` (400): malformed request body
- `SCHOOL_ID_TAKEN` / `EMAIL_TAKEN` (409): duplicate account
- `SESSION_FULL` (409): game already has 30 players
- `ALREADY_IN_GAME` (409): already seated in another running game
- `SESSION_NOT_JOINABLE` / `SESSION_ENDED` (409): game is not accepting players
- `NICKNAME_TAKEN` (409): nickname already used in this session
- `QUESTION_NEEDS_ONE_CORRECT` (400): a question must have exactly one correct choice
- `QUESTION_SET_FROZEN` (409): a set used by a game cannot be changed
- `NOT_NEXT_QUESTION` (409): you can only answer the current question
- `ANSWER_ALREADY_RECORDED` (409): you already answered this question
- `FILE_TOO_LARGE` (413): cover image exceeds 1 MB
- `INVALID_FILE_TYPE` (400): cover must be PNG or JPEG
