"use strict";

const bcrypt = require("bcryptjs");
const createSeeder = require("../scripts/create-seeder.cjs");

const users = [
  { name: "太郎", email: "taro@example.com" },
  { name: "次郎", email: "jiro@example.com" },
  { name: "一郎", email: "ichiro@example.com" },
  { name: "二郎", email: "niro@example.com" },
  { name: "三郎", email: "saburo@example.com" },
];

module.exports = createSeeder(async ({ insertIfMissing }) => {
  for (const { name, email } of users) {
    await insertIfMissing(
      "Users",
      { email },
      {
        name,
        password: await bcrypt.hash("secretsecret", 8),
      },
    );
  }
});
