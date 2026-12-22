"use strict";

// Sequelize CLI が履歴を保存する前に停止しても、再実行時は不足分だけ追加する。
module.exports = function createSeeder(seed) {
  return {
    up(queryInterface) {
      return queryInterface.sequelize.transaction(async (transaction) => {
        // 文字列の一致判定は MySQL の照合順序に合わせる。
        function findId(table, where) {
          return queryInterface.rawSelect(
            table,
            {
              attributes: ["id"],
              where,
              order: [["id", "ASC"]],
              limit: 1,
              transaction,
            },
            "id",
          );
        }

        async function insertIfMissing(table, where, values = {}) {
          if ((await findId(table, where)) !== null) {
            return;
          }

          const now = new Date();
          await queryInterface.bulkInsert(
            table,
            [{ ...where, ...values, createdAt: now, updatedAt: now }],
            { transaction },
          );
        }

        await seed({ findId, insertIfMissing });
      });
    },

    // 既存データと区別できないため、undo では CLI の履歴だけを取り消す。
    async down() {},
  };
};
