const expressSecurity = require("eslint-plugin-express-security");

module.exports = {
  root: true,
  env: { es2022: true, node: true },
  ignorePatterns: ["dist/", "node_modules/", "public/"],
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "prettier",
  ],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    tsconfigRootDir: __dirname,
  },
  rules: {
    "@typescript-eslint/no-unused-vars": [
      "error",
      { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
    ],
    "no-console": ["error", { allow: ["warn", "error", "info"] }],
  },
  overrides: [
    {
      files: ["**/*.js", "**/*.cjs"],
      rules: { "@typescript-eslint/no-require-imports": "off" },
    },
    {
      files: ["**/*.ts"],
      parserOptions: { projectService: true },
      plugins: ["express-security"],
      settings: {
        "import/resolver": {
          typescript: {
            alwaysTryTypes: true,
            project: `${__dirname}/tsconfig.json`,
          },
        },
      },
      extends: [
        "plugin:import/recommended",
        "plugin:import/typescript",
        "plugin:sonarjs/recommended-legacy",
        "prettier",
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
  ],
};
