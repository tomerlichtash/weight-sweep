// @ts-check
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import js from '@eslint/js';

export default defineConfig([
  { ignores: ['dist/', 'node_modules/', 'test-results/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  // Runs in Node and hands functions to the page: globals of both.
  { files: ['bench/**'], rules: { 'no-undef': 'off' } },
]);
