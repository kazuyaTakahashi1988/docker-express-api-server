"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Comments", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      user_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Users", field: "id" },
        onDelete: "cascade",
        onUpdate: "cascade",
      },
      post_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Posts", field: "id" },
        onDelete: "cascade",
        onUpdate: "cascade",
      },
      comment: { type: Sequelize.TEXT },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable("Comments");
  },
};
