'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Convert the role column from ENUM('player','host') to VARCHAR(20) so
    // Week 12 roles ('PLAYER', 'HOST', 'ADMIN') can be stored.
    await queryInterface.sequelize.query(
      'ALTER TABLE users ALTER COLUMN role TYPE VARCHAR(20) USING role::VARCHAR(20);'
    );
    await queryInterface.sequelize.query(
      "ALTER TABLE users ALTER COLUMN role SET DEFAULT 'PLAYER';"
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      "ALTER TABLE users ALTER COLUMN role TYPE VARCHAR(20) USING role::VARCHAR(20);"
    );
  },
};
