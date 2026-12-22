"use strict";
import { Model } from "sequelize";

import type {
  ModelStatic,
  Sequelize,
  DataTypes as SequelizeTypes,
} from "sequelize";

export = (sequelize: Sequelize, DataTypes: typeof SequelizeTypes) => {
  class Reply extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: Record<string, ModelStatic<Model>>) {
      // define association here
      Reply.belongsTo(models.User, { foreignKey: "user_id", targetKey: "id" });
    }
  }
  Reply.init(
    {
      user_id: DataTypes.INTEGER,
      comment_id: DataTypes.INTEGER,
      reply: DataTypes.TEXT,
    },
    { sequelize, modelName: "Reply" },
  );
  return Reply;
};
