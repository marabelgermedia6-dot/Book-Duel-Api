'use strict';

const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    // The demo password is shared by every seeded account so the Postman
    // login folder can log in each seeded host, player and admin.
    const hash = await bcrypt.hash('demo123', 10);

    // Only set the hash where it is still null; never overwrite a password
    // that an account already has. (The Week 10 seeder already seeds hashes,
    // so this is normally a no-op on a fresh reset.)
    await queryInterface.bulkUpdate('users', { password_hash: hash }, { password_hash: null });

    // Promote the seed host to ADMIN so the Postman collection can exercise
    // admin-only routes on a fresh database.
    await queryInterface.bulkUpdate('users', { role: 'ADMIN' }, { school_id: 'HOST001' });
  },

  async down(queryInterface) {
    // Nothing to undo: do not wipe passwords that were already set.
  },
};
