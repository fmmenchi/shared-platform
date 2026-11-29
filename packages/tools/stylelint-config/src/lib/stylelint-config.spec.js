import stylelint from 'stylelint';

// The config a consumer writes, resolved by name through the exports map.
const config = {
  extends: ['@fmmenchi/stylelint-config'],
  overrides: [
    {
      files: ['**/*.module.css'],
      extends: ['@fmmenchi/stylelint-config/tokens'],
    },
  ],
};

const lint = async (file, code) => {
  const { results } = await stylelint.lint({
    code,
    config,
    codeFilename: `${import.meta.dirname}/${file}`,
  });
  return results[0].warnings.map(({ rule }) => rule);
};

describe('base', () => {
  it('accepts the at-rules of Tailwind and refuses an unknown one', async () => {
    expect(await lint('a.css', '.a { @apply flex; }')).toEqual([]);
    expect(await lint('a.css', '@nope { .a { top: 0; } }')).toContain(
      'at-rule-no-unknown',
    );
  });
});

describe('tokens', () => {
  const raw = '.a { color: #fff; font-size: 12px; transition: top 1s; }';

  it('refuses a raw colour, font and duration where the consumer asks', async () => {
    expect(await lint('a.module.css', raw)).toEqual(
      expect.arrayContaining([
        'color-no-hex',
        'scale-unlimited/declaration-strict-value',
        'declaration-property-value-disallowed-list',
      ]),
    );
  });

  it('says nothing anywhere else', async () => {
    expect(await lint('a.css', raw)).toEqual([]);
  });

  it('accepts a token and a forced-colors system colour', async () => {
    expect(
      await lint(
        'a.module.css',
        '.a { color: var(--x); background-color: Canvas; }',
      ),
    ).toEqual([]);
  });
});
