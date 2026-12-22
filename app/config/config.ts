const baseConfig = {
  username: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "express_db",
  host: process.env.DB_HOST || "mysql",
  port: Number(process.env.DB_PORT || 3306),
  dialect: process.env.DB_DIALECT || "mysql",
  timezone: "+09:00",
  seederStorage: "sequelize",
  seederStorageTableName: "SequelizeData",
  logging: process.env.DB_LOGGING === "true",
};

type DatabaseConfig = typeof baseConfig & { use_env_variable?: string };

const config: Record<string, DatabaseConfig> = {
  development: baseConfig,
  test: {
    ...baseConfig,
    database: process.env.DB_TEST_NAME || `${baseConfig.database}_test`,
  },
  production: baseConfig,
};

export = config;
