'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('questions', 'base_points', {
      type: Sequelize.INTEGER,
      allowNull: false,
      defaultValue: 1000,
    });
    await queryInterface.addColumn('questions', 'explanation', {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('questions', 'base_points');
    await queryInterface.removeColumn('questions', 'explanation');
  },
};
