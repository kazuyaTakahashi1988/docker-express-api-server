"use strict";
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("Posts", {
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
      category_id: {
        allowNull: false,
        type: Sequelize.INTEGER,
        references: { model: "Categories", field: "id" },
        onDelete: "cascade",
        onUpdate: "cascade",
      },
      title: { type: Sequelize.STRING },
      content: { type: Sequelize.TEXT },
      image: { type: Sequelize.STRING },
      createdAt: { allowNull: false, type: Sequelize.DATE },
      updatedAt: { allowNull: false, type: Sequelize.DATE },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable("Posts");
  },
};
