import { Linter } from 'eslint';
import nx from '@nx/eslint-plugin';
import react from './react.js';

const jsx = {
  files: ['**/*.jsx'],
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
};

const lint = (config, code) =>
  new Linter()
    .verify(code, [jsx, ...config], { filename: 'a.jsx' })
    .map(({ ruleId }) => ruleId);

describe('react', () => {
  it('reports through the adapted plugins on this ESLint', () => {
    expect(lint(react, 'export default <img src="a" />;')).toContain(
      'jsx-a11y/alt-text',
    );
    expect(lint(react, 'export default <a href="a" href="b">x</a>;')).toContain(
      'react/jsx-no-duplicate-props',
    );
  });

  // ESLint throws "Cannot redefine plugin" when `react-hooks` is resolved twice,
  // so this also fails if it ever stops being a peer.
  it('restores, after the nx preset, the compiler rules it trims', () => {
    const preset = [
      ...nx.configs['flat/base'],
      ...nx.configs['flat/javascript'],
      ...nx.configs['flat/react'],
    ];
    const code = `import { useRef } from 'react';
export function A() {
  const ref = useRef(0);
  ref.current = 1;
  return <i>{ref.current}</i>;
}`;

    expect(lint(preset, code)).not.toContain('react-hooks/refs');
    expect(lint([...preset, ...react], code)).toContain('react-hooks/refs');
  });
});
