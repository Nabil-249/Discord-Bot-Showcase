import eslintPluginPrettier from 'eslint-plugin-prettier';
import tseslint from 'typescript-eslint';
import eslint from '@eslint/js';

export default tseslint.config({
  languageOptions: {
    parserOptions: {
      project: true,
      tsconfigRootDir: './'
    }
  },
  plugins: {
    "prettier": eslintPluginPrettier
  },
  extends: [
    eslint.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,
  ],
  ignores: [
    "**/*/dist/**/*.*",
    "**/*/.wrangler/**/*.*"
  ],
  rules: {
    "@typescript-eslint/no-unused-vars": [
      "error",
      {
        "argsIgnorePattern": "^_",
        "varsIgnorePattern": "^_",
        "caughtErrorsIgnorePattern": "^_"
      }
    ],
    "no-sparse-arrays": "off",
    "no-unexpected-multiline": "off",
    "prettier/prettier": 'warn',
    "@typescript-eslint/no-unnecessary-type-assertion": 'off',
    "@typescript-eslint/prefer-nullish-coalescing": "off"
  }
})