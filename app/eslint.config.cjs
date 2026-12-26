const js = require("@eslint/js");
const ts = require("@typescript-eslint/eslint-plugin");
const { defineConfig, globalIgnores } = require("eslint/config");
const prettier = require("eslint-config-prettier/flat");
const expressSecurity = require("eslint-plugin-express-security");
const importPlugin = require("eslint-plugin-import");
const sonarjs = require("eslint-plugin-sonarjs");
const globals = require("globals");

module.exports = defineConfig(
  // 旧設定の除外対象と lint コマンドの対象拡張子を維持
  globalIgnores([
    "**/dist/",
    "**/node_modules/",
    "**/public/",
    "**/.*",
    "**/*.mjs",
  ]),
  {
    files: ["**/*.{js,cjs,ts}"],
    extends: [js.configs.recommended, ts.configs["flat/recommended"], prettier],
    languageOptions: {
      globals: { ...globals.es2022, ...globals.node },
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { tsconfigRootDir: __dirname },
    },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: {
      // ESLint 8 の推奨ルールとループ・ブロック内関数の判定を維持
      "no-constant-binary-expression": "off",
      "no-empty-static-block": "off",
      "no-unused-private-class-members": "off",
      "no-constant-condition": ["error", { checkLoops: "all" }],
      "no-inner-declarations": [
        "error",
        "functions",
        { blockScopedFunctions: "disallow" },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
      "no-console": ["error", { allow: ["warn", "error", "info"] }],
    },
  },
  {
    files: ["**/*.{js,cjs}"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
      // 従来どおり new Symbol() のみを対象にする
      "no-new-symbol": "error",
      "no-new-native-nonconstructor": "off",
    },
  },
  {
    files: ["**/*.ts"],
    languageOptions: { parserOptions: { projectService: true } },
    plugins: { "express-security": expressSecurity },
    extends: [
      // import/typescript の Node resolver より先に型定義を解決する
      {
        settings: {
          "import/resolver": {
            typescript: {
              alwaysTryTypes: true,
              project: `${__dirname}/tsconfig.json`,
            },
          },
        },
      },
      importPlugin.flatConfigs.recommended,
      importPlugin.flatConfigs.typescript,
      sonarjs.configs.recommended,
      prettier,
    ],
    rules: {
      "no-undef": "off",
      "require-await": "off",
      "@typescript-eslint/require-await": "error",
      "@typescript-eslint/no-require-imports": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/prefer-includes": "error",
      "@typescript-eslint/no-unsafe-member-access": "error",
      "@typescript-eslint/no-unsafe-type-assertion": "error",
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports" },
      ],

      // 非同期処理とエラー処理
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/await-thenable": "error",
      "@typescript-eslint/only-throw-error": "error",
      "@typescript-eslint/prefer-promise-reject-errors": "error",
      "@typescript-eslint/return-await": ["error", "in-try-catch"],

      // Express Security の推奨設定から、認証・機密情報に関する警告をエラーにする
      ...expressSecurity.configs.recommended.rules,
      "express-security/no-sensitive-data-in-query": "error",
      "express-security/require-csrf-protection": "error",
      // X-Powered-By は sonarjs/x-powered-by で検査する
      "express-security/no-x-powered-by-header": "off",

      // import のグループと各メンバーの並び順
      "import/order": [
        "error",
        {
          groups: [
            "builtin",
            "external",
            "internal",
            ["parent", "sibling", "index"],
            "object",
            "type",
          ],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
          pathGroupsExcludedImportTypes: ["builtin"],
        },
      ],
      "import/default": "off",
      "import/no-named-as-default": "off",
      "sort-imports": [
        "error",
        { ignoreCase: true, ignoreDeclarationSort: true },
      ],

      // ファイル名の先頭に _ が付くファイルは、そのファイルと同階層でのみ import 可能
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/_*", "!./_*"],
              message:
                "先頭に _ が付くファイル（例：_type.ts）はそのファイルと同階層でのみ import 可能です。",
            },
          ],
        },
      ],

      // アプリの運用条件に応じて安全性を判断する項目
      "sonarjs/content-length": "error",
      "sonarjs/pseudo-random": "error",
      "sonarjs/x-powered-by": "error",

      // 関数の複雑度と条件分岐の深さ
      "sonarjs/cognitive-complexity": ["error", 10],
      complexity: ["error", { max: 10 }],
      "max-depth": ["error", 5],
      "no-else-return": "error",
      "sonarjs/no-nested-conditional": "off",
      "sonarjs/no-small-switch": "off",
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "ConditionalExpression ConditionalExpression ConditionalExpression",
          message:
            "三項演算子のネストは2階層まで。それ以上はオブジェクトルックアップで実装してください。",
        },
        {
          selector: "IfStatement IfStatement IfStatement",
          message:
            "if文のネストは2階層まで。それ以上はオブジェクトルックアップで実装してください。",
        },
        {
          selector: "SwitchStatement",
          message:
            "switch文は禁止です。オブジェクトルックアップで実装してください。",
        },
      ],
    },
  },
);
