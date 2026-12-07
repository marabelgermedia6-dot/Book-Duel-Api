module.exports = async function () {
  const { execSync } = require('child_process');

  // Read DB config directly from environment (avoid importing src/config/env
  // which appends "_test" when NODE_ENV === 'test').
  const dbHost = process.env.DB_HOST || '127.0.0.1';
  const dbPort = process.env.DB_PORT || 5432;
  const dbUser = process.env.DB_USER || 'postgres';
  const dbPassword = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'book_duel';

  const testDbName = `${dbName}_test`;

  console.log(`Global setup: ensuring test database "${testDbName}" exists...`);

  // Create the _test database if it doesn't exist
  try {
    execSync(
      `PGPASSWORD=${dbPassword} psql -h ${dbHost} -p ${dbPort} -U ${dbUser} -d postgres -c "CREATE DATABASE ${testDbName};"`,
      { stdio: 'pipe' },
    );
  } catch (error) {
    // Database may already exist - that's fine
    console.log(`Global setup: test database "${testDbName}" already exists.`);
  }

  // Run migrations on the test database.
  // Do NOT set NODE_ENV=test here, because env.js would append another "_test"
  // to the database name. We only set DB_NAME to the test database name.
  const testEnv = { ...process.env, DB_NAME: testDbName, NODE_ENV: 'development' };
  execSync('npx sequelize-cli db:migrate', {
    env: testEnv,
    stdio: 'pipe',
  });

  // Seed the test database so auth tests can log in seeded accounts
  execSync('npx sequelize-cli db:seed:all', {
    env: testEnv,
    stdio: 'pipe',
  });

  console.log(`Global setup: test database "${testDbName}" is ready.`);
};
