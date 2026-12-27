import { completeTheme } from '@fmmenchi/theme';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { addProjectConfiguration } from '@nx/devkit';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readReference } from '../../lib/reference';
import { themesFromWizard } from './from-wizard';
import { themeGenerator } from './theme';

const tokensPath = join(
  fileURLToPath(new URL('.', import.meta.url)),
  '../../../../../client/tokens/src/styles/vars.css',
);
const { reference } = readReference(process.cwd(), tokensPath);
const { light, dark } = completeTheme(reference, { primary: '#635bff' });
const answer = {
  light: { declarations: light.declarations },
  dark: { declarations: dark.declarations },
};
const options = { name: 'acme', project: 'web', tokensPath };

afterEach(() => vi.unstubAllEnvs());

describe('the wizard’s answer', () => {
  it('becomes the same pair of themes the colours do', () => {
    const themes = themesFromWizard(options, answer);

    expect(themes.map(({ name, scheme }) => [name, scheme])).toEqual([
      ['acme', 'light'],
      ['acme-dark', 'dark'],
    ]);
    expect(themes[0]?.declarations).toEqual(light.declarations);
  });

  it('is judged while the wizard is still open to fix it', () => {
    const unreadable = {
      ...answer,
      light: {
        declarations: {
          ...light.declarations,
          '--fm-color-primary-foreground': 'var(--fm-color-primary)',
        },
      },
    };

    expect(() => themesFromWizard(options, unreadable)).toThrow(/primary/);
  });

  it('is refused when it is not a pair of themes', () => {
    expect(() => themesFromWizard(options, null)).toThrow(/declarations/);
    expect(() => themesFromWizard(options, { light: answer.light })).toThrow(
      /dark/,
    );
  });
});

describe('--gui', () => {
  const run = (extra: object) => {
    const tree = createTreeWithEmptyWorkspace();
    addProjectConfiguration(tree, 'web', { root: 'apps/web' });
    return themeGenerator(tree, { ...options, gui: true, ...extra });
  };

  it('does not hang a pipeline: it names the way that works there', async () => {
    vi.stubEnv('CI', 'true');
    await expect(run({})).rejects.toThrow(/--from/);
  });

  it('asks for everything itself, so it takes no colours and no file', async () => {
    await expect(run({ primary: '#635bff' })).rejects.toThrow(/--primary/);
    await expect(run({ from: 'x.json' })).rejects.toThrow(/--from/);
  });
});
