// Test helpers: shared values used across test files.
const env = require('../../src/config/env');
const request = require('supertest');
const app = require('../../src/app');

// The demo password used by the demo-passwords seeder, so tests can log in
// seeded accounts (host, player, admin).
exports.DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'demo123';

// The test database name (used by global-setup.js).
exports.TEST_DB_NAME = `${env.db.name}_test`;

exports.app = app;
exports.request = request;
