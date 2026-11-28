// Values come from tokens. The CONSUMER names the files, in an override: the stylesheet
// that defines the tokens has to break every rule here.
export default {
  plugins: ['stylelint-declaration-strict-value'],
  rules: {
    'color-no-hex': true,
    'scale-unlimited/declaration-strict-value': [
      ['/color$/', 'fill', 'stroke', 'font-family', 'font-size', 'font-weight'],
      {
        ignoreValues: [
          'transparent',
          'currentColor',
          'inherit',
          'initial',
          'unset',
          'none',
          'ButtonText',
          'GrayText',
          'Highlight',
          'HighlightText',
          'Canvas',
          'CanvasText',
        ],
        ignoreFunctions: true,
        message:
          'Use a semantic design token (a colour or font custom property), not a hardcoded value',
      },
    ],
    'declaration-property-value-disallowed-list': [
      {
        '/^(transition|animation)/': ['/[0-9]+m?s/', '/cubic-bezier/'],
      },
      {
        message:
          'Motion: no raw durations (ms/s) or curves (cubic-bezier). Use the duration and ease tokens, or the transition/animation utilities',
      },
    ],
  },
};
