"use strict";
import { Model } from "sequelize";

import type { Sequelize, DataTypes as SequelizeTypes } from "sequelize";

export = (sequelize: Sequelize, DataTypes: typeof SequelizeTypes) => {
  class User extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(_models) {
      // define association here
    }
  }
  User.init(
    {
      name: DataTypes.STRING,
      email: DataTypes.STRING,
      password: DataTypes.STRING,
      image: DataTypes.STRING,
      rememberToken: DataTypes.STRING,
      emailVerifiedAt: DataTypes.DATE,
    },
    { sequelize, modelName: "User" },
  );
  return User;
};
