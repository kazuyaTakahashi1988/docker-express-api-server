"use strict";
import { Model } from "sequelize";

import type {
  ModelStatic,
  Sequelize,
  DataTypes as SequelizeTypes,
} from "sequelize";

export = (sequelize: Sequelize, DataTypes: typeof SequelizeTypes) => {
  class Comment extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: Record<string, ModelStatic<Model>>) {
      // define association here
      Comment.belongsTo(models.User, {
        foreignKey: "user_id",
        targetKey: "id",
      });
      Comment.hasMany(models.Reply, { foreignKey: "comment_id" });
    }
  }
  Comment.init(
    {
      user_id: DataTypes.INTEGER,
      post_id: DataTypes.INTEGER,
      comment: DataTypes.TEXT,
    },
    { sequelize, modelName: "Comment" },
  );
  return Comment;
};
