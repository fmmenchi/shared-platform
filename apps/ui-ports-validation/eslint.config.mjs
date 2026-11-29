import baseConfig from '../../eslint.config.mjs';
import reactConfig from '../../eslint.react.mjs';

export default [
  ...reactConfig,
  ...baseConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    // Override or add rules here
    rules: {},
  },
];
