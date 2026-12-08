# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-08, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | PK | Primary key of the answer record. |
| `round_id` | integer | no |  | FK REFERENCES rounds(round_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_one_answer) | References the round this answer belongs to; paired with session_player_id to ensure one answer per player per question. |
| `session_player_id` | integer | no |  | FK REFERENCES session_players(session_player_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_one_answer) | References the player seat that gave this answer; paired with round_id to ensure one answer per player per question. |
| `choice_id` | integer | yes |  | FK REFERENCES choices(choice_id) | References the selected answer choice; null if no choice was made (for example, time ran out). |
| `is_correct` | boolean | no | `false` |  | Whether the selected choice was the correct answer; computed from the choice at answer time. |
| `damage_taken` | smallint | no | `0` |  | Points of damage the player took on this answer (for example, 2 points for a wrong answer); used by the host to track player elimination. |
| `score_earned` | integer | no | `0` |  | Points earned from this answer, computed by the server based on elapsed time; contributes to the player's total score. |
| `answered_at` | timestamp with time zone | yes |  |  | When the answer was submitted, measured by the server for scoring; null if the player did not answer before the round closed. |

### `choices`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `choice_id` | integer | no | auto number | PK | Primary key of the answer choice. |
| `question_id` | integer | no |  | FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_choice_position) | References the question this choice belongs to; cascade deletes choices when a question is removed. |
| `text` | character varying(120) | no |  |  | The text of the answer choice displayed to players. |
| `position` | smallint | no |  | UNIQUE (uq_choice_position) | Server-set order of this choice within its question (1-based). |
| `is_correct` | boolean | no | `false` |  | Whether this choice is the correct answer; exactly one choice per question must be true (enforced by application logic). |

### `hosts`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `host_id` | integer | no | auto number | PK | Primary key of the host record. |
| `username` | character varying(40) | no |  | UNIQUE (hosts_username_key) | Unique username used by the host to identify their question sets and sessions. |
| `password_hash` | character(60) | no |  |  | bcrypt hash of the host account password; never returned to the client. |
| `user_id` | integer | yes |  | UNIQUE (hosts_user_id_key); FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE SET NULL | References the linked user account; a host account is linked to a users row so the host can log in via the auth system. |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | integer | no | auto number | PK | Primary key of the question set. |
| `host_id` | integer | no |  | FK REFERENCES hosts(host_id) ON UPDATE CASCADE ON DELETE CASCADE | References the host who owns this question set; all sets belonging to a host are deleted when the host is removed. |
| `title` | character varying(80) | no |  |  | Display name of the question set, for example "Philippine Literature". |
| `description` | character varying(255) | yes |  |  | Optional longer description of the set's contents. |
| `subject` | character varying(60) | yes |  |  | Subject area of the set, for example "Literature". |
| `grade_level` | character varying(30) | yes |  |  | Intended grade level, for example "College". |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp. |
| `updated_at` | timestamp with time zone | no | `now()` |  | Record update timestamp. |
| `picture` | character varying(500) | yes |  |  | Optional URL to an uploaded cover image for the set; nullable if no picture has been uploaded. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK | Primary key of the question. |
| `question_set_id` | integer | no |  | FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_question_position) | References the set this question belongs to; cascade deletes questions when a set is removed. |
| `text` | text | no |  |  | The question text shown to players. |
| `type` | character varying(15) | no |  |  | Type of question, for example "multiple_choice" or "true_false". |
| `time_limit_sec` | smallint | no | `20` |  | Time limit in seconds for answering this question; used for scoring (full points at 0 ms, half at limit, 0 after limit). |
| `position` | smallint | no |  | UNIQUE (uq_question_position) | Server-set order of this question within the set (1-based). |
| `base_points` | integer | no | `1000` |  | Maximum points available for this question; points decrease linearly with elapsed time up to the time limit. |
| `explanation` | text | yes |  |  | Optional explanation shown after answering; may be null. |

### `rounds`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `round_id` | integer | no | auto number | PK | Primary key of the round record. |
| `session_id` | integer | no |  | FK REFERENCES sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_round_no); UNIQUE (uq_round_question) | References the session this round belongs to. |
| `question_id` | integer | no |  | FK REFERENCES questions(question_id); UNIQUE (uq_round_question) | References the question asked in this round. |
| `round_no` | smallint | no |  | UNIQUE (uq_round_no) | Sequential number of this round within the session (1-based). |
| `status` | character varying(6) | no | `'open'` |  | Current state of the round: "open" while accepting answers, "closed" when the round has ended. |
| `is_voided` | boolean | no | `false` |  | Whether the round was voided (for example, due to a technical problem); voided rounds do not count toward completion. |
| `started_at` | timestamp with time zone | no | `now()` |  | When the round was opened for answers. |
| `deadline_at` | timestamp with time zone | no |  |  | When the round closes and no more answers are accepted; computed as started_at + time_limit_sec. |
| `closed_at` | timestamp with time zone | yes |  |  | When the round was actually closed; null while the round is still open. |

### `session_players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_player_id` | integer | no | auto number | PK | Primary key of the player seat in a session. |
| `session_id` | integer | no |  | FK REFERENCES sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_player_nickname); UNIQUE (uq_one_seat_per_account) | References the session this player seat belongs to. |
| `nickname` | character varying(20) | no |  | UNIQUE (uq_player_nickname) | Display name the player uses in this game session; shown in leaderboards and results; unique within a session. |
| `hp` | smallint | no | `5` |  | Health points of the player in this game; reduced by damage_taken from answers; a player is eliminated when hp reaches 0. |
| `score` | integer | no | `0` |  | Accumulated points from correct answers; increased by score_earned from each answer. |
| `is_eliminated` | boolean | no | `false` |  | Whether the player has been eliminated (hp reached 0); eliminated players cannot answer. |
| `is_winner` | boolean | no | `false` |  | Whether the player won the game; set by the host after the game ends. |
| `joined_at` | timestamp with time zone | no | `now()` |  | When the player joined the session. |
| `user_id` | integer | yes |  | FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE SET NULL; UNIQUE (uq_one_seat_per_account) | References the user account playing; paired with session_id to ensure one seat per account per game. |

### `sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | PK | Primary key of the game session. |
| `host_id` | integer | no |  | FK REFERENCES hosts(host_id) | References the host who created this session. |
| `question_set_id` | integer | no |  | FK REFERENCES question_sets(question_set_id) | References the question set this session plays. |
| `join_code` | character(6) | no |  | UNIQUE (sessions_join_code_key) | Six-digit join code players use to join the game; unique across all sessions. |
| `status` | character varying(10) | no | `'waiting'` |  | Current state: "waiting" (lobby), "playing" (game in progress), or "ended" (game closed). |
| `end_reason` | character varying(25) | yes |  |  | Reason the game ended: "host_ended", "questions_ran_out", etc. |
| `created_at` | timestamp with time zone | no | `now()` |  | When the session was created. |
| `started_at` | timestamp with time zone | yes |  |  | When the game was started (status changed to "playing"). |
| `ended_at` | timestamp with time zone | yes |  |  | When the game was closed (status changed to "ended"); null while running. |
| `question_started_at` | timestamp with time zone | yes |  |  | When the current question started; used to compute elapsed time for scoring; null when not running or between questions. |
| `current_position` | integer | no | `0` |  | The current question number (1-based) in the game set; 0 means the game is in LOBBY state, not yet started. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | PK | Primary key of the user account. |
| `school_id` | character varying(20) | no |  | UNIQUE (users_school_id_key) | Unique school ID used for login; used instead of email for account identification. |
| `full_name` | character varying(100) | no |  |  | Full name of the user account holder. |
| `email` | character varying(100) | no |  | UNIQUE (users_email_key) | Unique email address of the user account. |
| `role` | character varying(20) | no | `'PLAYER'` |  | Role of the account: `PLAYER`, `HOST`, or `ADMIN`; register always creates `PLAYER`. |
| `password_hash` | character(60) | no |  |  | bcrypt hash of the account password; hidden by default (scope `withPassword`); never returned to the client. |
| `created_at` | timestamp with time zone | no | `now()` |  | Record creation timestamp. |
| `updated_at` | timestamp with time zone | no | `now()` |  | Record update timestamp. |
