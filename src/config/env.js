// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

// When DATABASE_URL is set (Render), the five DB_ keys are not required.
const dbRequired = process.env.DATABASE_URL
  ? []
  : ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const REQUIRED = [
  'HUB_API_KEY',
  'JWT_SECRET',
  'CORS_ORIGINS',
  ...dbRequired,
];
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

// JWT
const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1h';

// bcrypt cost factor. 10 means 2^10 rounds.
const bcryptRounds = Number(process.env.BCRYPT_ROUNDS) || 10;

// CORS allow-list: comma-separated origins, trimmed, empty entries removed.
const corsOrigins = process.env.CORS_ORIGINS
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Database config: DATABASE_URL takes precedence (Render), otherwise individual keys.
// When NODE_ENV === 'test', use the _test database.
let dbConfig;
if (process.env.NODE_ENV === 'test') {
  dbConfig = {
    ...(process.env.DATABASE_URL ? { url: process.env.DATABASE_URL } : {}),
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name: `${process.env.DB_NAME}_test`,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  };
} else {
  dbConfig = process.env.DATABASE_URL
    ? {
        url: process.env.DATABASE_URL,
        ssl: process.env.DB_SSL === 'true',
      }
    : {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        name: process.env.DB_NAME,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
      };
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  jwt: {
    secret: jwtSecret,
    expiresIn: jwtExpiresIn,
  },
  bcryptRounds,
  corsOrigins,
  db: dbConfig,
};
