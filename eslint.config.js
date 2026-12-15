// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    'dist/',
    'dist-basic/',
    'dist-full/',
    'release/',
    'coverage/',
    'node_modules/',
    'store-assets/',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json', './tsconfig.node.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
    },
  },
  {
    // Game code runs in the browser.
    files: ['src/**/*.ts'],
    languageOptions: { globals: globals.browser },
  },
  {
    // The core and the game's rules stay engine-free: unit-testable in Node, reusable with
    // any engine (see docs/playbook/02-engine-choice.md).
    files: [
      'src/core/**/*.ts',
      'src/game/data/**/*.ts',
      'src/game/save/**/*.ts',
      'src/game/sim/**/*.ts',
      'src/game/session.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'phaser', message: 'Keep src/core and the game rules engine-free.' }],
          patterns: [
            { group: ['**/engine/*', '**/engine'], message: 'src/core must not use src/engine.' },
          ],
        },
      ],
    },
  },
  {
    files: ['tools/**/*.ts', 'tests/**/*.ts', 'vite.config.ts', 'eslint.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // Command-line tools print their results.
    files: ['tools/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  {
    // Node scripts; the QA and store scripts also send callbacks into the page (Playwright).
    files: ['tools/**/*.mjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-console': 'off' },
  },
  prettier,
);
