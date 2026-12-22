"use strict";
import { Model } from "sequelize";

import type { Sequelize, DataTypes as SequelizeTypes } from "sequelize";

export = (sequelize: Sequelize, DataTypes: typeof SequelizeTypes) => {
  class Category extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(_models) {
      // define association here
    }
  }
  Category.init(
    { category_name: DataTypes.STRING },
    { sequelize, modelName: "Category" },
  );
  return Category;
};
