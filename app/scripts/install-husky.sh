#!/bin/sh
set -eu

cd "$(dirname "$0")/../.."
[ "${HUSKY:-1}" != 0 ] || exit 0

hooks_path=$(git config --get core.hooksPath || true)
if [ -n "$hooks_path" ] && [ "$hooks_path" != app/.husky/_ ]; then
  echo "既存の core.hooksPath ($hooks_path) を維持するため、Husky の登録をスキップします。"
  exit 0
fi

if [ -z "$hooks_path" ] && [ -x .git/hooks/pre-commit ]; then
  echo "既存の .git/hooks/pre-commit を維持するため、Husky の登録をスキップします。"
  exit 0
fi

app/node_modules/.bin/husky app/.husky
# Husky は Git 設定に失敗しても終了コード 0 を返す場合がある
test "$(git config --local --get core.hooksPath)" = app/.husky/_
test -x app/.husky/_/pre-commit
