import baseConfig from '../../../eslint.config.mjs';
import baselineConfig from '../../../eslint.baseline.mjs';
import reactConfig from '../../../eslint.react.mjs';

export default [
  ...reactConfig,
  ...baseConfig,
  ...baselineConfig,
  {
    files: ['**/*.json'],
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          ignoredFiles: [
            '{projectRoot}/eslint.config.{js,cjs,mjs,ts,cts,mts}',
            '{projectRoot}/vite.config.mts',
            // Never in the tarball: the tests, the stories and the docs pages.
            '{projectRoot}/**/*.test.{ts,tsx}',
            '{projectRoot}/**/*.stories.tsx',
            '{projectRoot}/src/{test,docs}/**/*',
            '{projectRoot}/src/test-setup.ts',
            '{projectRoot}/.storybook/**/*',
          ],
          // Used where this rule does not look: `react-dom` by the consumer's own render,
          // `@fmmenchi/tokens` from CSS, `tslib` by the compiled output.
          ignoredDependencies: ['react-dom', '@fmmenchi/tokens', 'tslib'],
        },
      ],
    },
    languageOptions: {
      parser: await import('jsonc-eslint-parser'),
    },
  },
  {
    ignores: ['**/out-tsc'],
  },
];
