"use strict";

const createSeeder = require("../scripts/create-seeder.cjs");

const categories = [
  "エンターテインメントと趣味",
  "音楽、映画、本",
  "アニメ、漫画、ゲーム",
  "暮らしと生活ガイド",
  "料理、レシピ",
  "ペット、動物",
  "健康、美容とファッション",
  "スポーツ",
  "旅行、海外",
  "生き方と恋愛、人間関係の悩み",
  "子育てと学校",
  "マナー、冠婚葬祭",
  "年中行事",
];

module.exports = createSeeder(async ({ insertIfMissing }) => {
  for (const name of categories) {
    await insertIfMissing("Categories", { category_name: name });
  }
});
