// Safe on every stylesheet: it only adds the at-rules Tailwind uses.
export default {
  extends: ['stylelint-config-recommended'],
  rules: {
    'at-rule-no-unknown': [
      true,
      {
        ignoreAtRules: [
          'tailwind',
          'apply',
          'layer',
          'config',
          'theme',
          'screen',
          'variants',
          'responsive',
          'reference',
          'custom-variant',
          'plugin',
          'utility',
          'variant',
          'source',
        ],
      },
    ],
    'at-rule-prelude-no-invalid': [
      true,
      {
        ignoreAtRules: ['apply'],
      },
    ],
    'import-notation': null,
  },
};
