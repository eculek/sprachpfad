export default [
  { ignores: ['docs/**', 'vendor/**', 'components/**', 'node_modules/**', 'lib/content.mjs'] },
  {
    files: ['**/*.{mjs,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'no-unreachable': 'error',
      'no-dupe-keys': 'error',
      'no-constant-condition': ['error', { checkLoops: 'none' }],
    },
  },
];
