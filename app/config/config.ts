const baseConfig = {
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "express_db",
  host: process.env.DB_HOST || "mysql",
  port: Number(process.env.DB_PORT || 3306),
  timezone: "+09:00",
  charset: "utf8mb4",
};

const config: Record<string, typeof baseConfig> = {
  development: baseConfig,
  staging: baseConfig,
  test: {
    ...baseConfig,
    database: process.env.DB_TEST_NAME || `${baseConfig.database}_test`,
  },
  production: baseConfig,
};

export = config;
