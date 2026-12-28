// @ts-check
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import js from '@eslint/js';

export default defineConfig([
  {
    ignores: [
      '**/dist/',
      '**/node_modules/',
      'test-results/',
      '**/.next/',
      '**/.angular/',
      '**/.astro/',
      'bench/rivals/.sources/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  // Both run in Node and in the page: globals of both.
  { files: ['bench/**', 'examples/**', 'site/**'], rules: { 'no-undef': 'off' } },
]);
