import baseConfig from '../../../eslint.config.mjs';
import baselineConfig from '../../../eslint.baseline.mjs';
import reactConfig from '../../../eslint.react.mjs';

export default [
  ...reactConfig,
  ...baseConfig,
  ...baselineConfig,
  {
    ignores: ['**/out-tsc'],
  },
];
