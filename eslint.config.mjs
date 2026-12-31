export default [
  {
    ignores: [
      "node_modules/**",
      "test-results/**",
      "playwright-report/**",
      "verification/artifacts/**"
    ]
  },
  {
    files: ["**/*.{js,mjs,cjs,ts,tsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module"
    },
    rules: {
      "no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
      "no-undef": "error",
      "no-console": "off",
      "no-debugger": "error",
      "no-var": "error",
      "prefer-const": "error",
      "eqeqeq": ["error", "always"],
      "curly": ["error", "all"],
      "no-warning-comments": [
        "error",
        { "terms": ["todo", "fixme", "hack", "xxx"], "location": "anywhere" }
      ],
      "no-inline-comments": "error",
      "max-depth": ["error", 4],
      "complexity": ["error", 15]
    }
  }
];
