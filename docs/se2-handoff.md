# SE2 handoff: building the Book Duel frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | `https://book-duel-marabelgermedia6-dot.onrender.com/api/v1` |
| Base URL (local) | `http://localhost:3001/api/v1` |
| Contract | Hub Contract v1.3; Swagger UI at `/docs/`, `src/docs/openapi.yaml` |
| CORS | Add your frontend origin to `CORS_ORIGINS` (comma-separated); unlisted origins receive no `Access-Control-Allow-Origin` header |
| Login | `POST /auth/login` returns a JWT; send it as `Authorization: Bearer <token>` on every protected request; on 401, show the login screen again |
| First request | The free Render service sleeps after inactivity; the first call to `/health` may take about a minute while it wakes |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Login | `POST /auth/login` |
| Register | `POST /auth/register` |
| Account / profile | `GET /auth/me` |
| Create question set | `POST /question-sets` |
| Edit question set | `PATCH /question-sets/{id}` |
| Upload cover image | `PUT /question-sets/{id}/cover` |
| Browse question sets | `GET /question-sets` (paged, filtered, sorted) |
| View question set | `GET /question-sets/{id}?include=questions` |
| Create question | `POST /question-sets/{setId}/questions` |
| Edit question | `PATCH /question-sets/{setId}/questions/{questionId}` |
| Create game session | `POST /sessions` |
| Start game | `PATCH /sessions/{code}` with `status: "playing"` |
| Start next round | `POST /sessions/{code}/rounds` |
| View current question | `GET /sessions/{code}/question` |
| Join game | `POST /sessions/{code}/players` with nickname |
| Submit answer | `POST /sessions/{code}/answers` with `question_id` and `choice_id` |
| Leaderboard | `GET /sessions/{code}/leaderboard` |
| Hub results | `GET /results?since=` with `X-Hub-Key` header |

## Known limits and the SE2 backlog

Known limits:
- Free Render database expires 30 days after creation; uploaded pictures vanish on service restart
- Free service sleeps after inactivity; first request may take ~1 minute
- Maximum 30 players per session
- One seat per account per game
- One answer per player per question
- Six-digit join codes only
- Cover images limited to PNG/JPEG, 1 MB maximum

Prioritised backlog:
1. Real-time updates via WebSocket (players currently poll for question changes)
2. Email verification and password reset flows
3. Question set categories and search filters beyond title/subject
4. Game replay and question analytics per player
5. Mobile-responsive frontend with offline answer caching
6. Scheduled game sessions and automatic start times
