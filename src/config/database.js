// Database settings for BOTH the running API and sequelize-cli.
// Values come from .env - nothing secret is written in this file.
// When DATABASE_URL is set (Render), it takes precedence over individual DB_ keys.
// When NODE_ENV === 'test', uses the _test database.
const env = require('./env');

const baseSettings = {
  dialect: 'postgres',
  logging: false,
  seederStorage: 'sequelize',
  pool: { max: 10, min: 0, idle: 10000 },
};

const settings = env.db.url
  ? {
      ...baseSettings,
      url: env.db.url,
      dialectOptions: env.db.ssl ? { ssl: { rejectUnauthorized: false } } : {},
    }
  : {
    ...baseSettings,
    username: env.db.user,
    password: env.db.password,
    database: env.db.name,
    host: env.db.host,
    port: env.db.port,
  };

module.exports = {
  development: settings,
  test: settings,
  production: settings,
};
