"use strict";
import { Model } from "sequelize";

import type {
  ModelStatic,
  Sequelize,
  DataTypes as SequelizeTypes,
} from "sequelize";

export = (sequelize: Sequelize, DataTypes: typeof SequelizeTypes) => {
  class Like extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models: Record<string, ModelStatic<Model>>) {
      // define association here
      Like.belongsTo(models.Post, { foreignKey: "post_id", targetKey: "id" });
    }
  }
  Like.init(
    { user_id: DataTypes.INTEGER, post_id: DataTypes.INTEGER },
    { sequelize, modelName: "Like" },
  );
  return Like;
};
