// Maps database constraint names to the error the client should see.
// Key = the exact constraint name from PostgreSQL (\d <table>).
// Values: { status, code, message }. `code` is for programs; `message` is for people.
module.exports = {
  // users table unique constraints
  users_school_id_key: {
    status: 409,
    code: 'SCHOOL_ID_TAKEN',
    message: 'An account with this school ID already exists.',
  },
  users_email_key: {
    status: 409,
    code: 'EMAIL_TAKEN',
    message: 'An account with this email already exists.',
  },
  // answers table: one answer per player per question (via round)
  uq_one_answer: {
    status: 409,
    code: 'ANSWER_ALREADY_RECORDED',
    message: 'You have already answered this question.',
  },
  // Generic fallback for any constraint not listed above.
  __default: {
    status: 409,
    code: 'CONSTRAINT_VIOLATION',
    message: 'The request conflicts with a database constraint.',
  },
};
