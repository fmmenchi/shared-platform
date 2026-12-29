import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import {
  addProjectConfiguration,
  logger,
  readProjectConfiguration,
  type Tree,
} from '@nx/devkit';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCssVars, resolveCssVar } from '@fmmenchi/theme';
import { formatHex } from 'culori';
import { judgeTheme } from '../../lib/judge';
import { themeGenerator } from './theme';

// The REAL contract of this workspace: a theme is judged against what ships.
const here = fileURLToPath(new URL('.', import.meta.url));
const varsPath = join(here, '../../../../../client/tokens/src/styles/vars.css');
const contractRoles = [
  ...readFileSync(varsPath, 'utf8').matchAll(/--fm-color-[a-z0-9-]+/g),
].map((m) => m[0]);

/** The 90 roles a written stylesheet declares. */
const rolesIn = (css: string) =>
  [...css.matchAll(/--fm-color-[a-z0-9-]+(?=:)/g)].map((m) => m[0]);

/** What CI would say about a written file: the same function, on the file alone. */
const judged = (css: string) => judgeTheme(parseCssVars(css)).problems;

describe('theme generator — a few colours', () => {
  let tree: Tree;
  const simple = { name: 'acme', project: 'web', tokensPath: varsPath };
  const read = (name: string) =>
    tree.read(`apps/web/src/themes/${name}.css`, 'utf-8') as string;

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
    addProjectConfiguration(tree, 'web', { root: 'apps/web' });
  });

  it('makes a complete, allowed theme in both schemes from ONE colour', async () => {
    await themeGenerator(tree, { ...simple, primary: '#635bff' });

    for (const [name, scheme] of [
      ['acme', 'light'],
      ['acme-dark', 'dark'],
    ] as const) {
      const css = read(name);
      expect(css).toContain(`[data-theme='${name}']`);
      expect(css).toContain(`color-scheme: ${scheme};`);
      expect(rolesIn(css).sort()).toEqual([...new Set(contractRoles)].sort());
      expect(judged(css)).toEqual([]);
    }
  });

  it('paints the picked colour itself where the contract allows it', async () => {
    // At the reference's 700 this violet came out #3e2db8.
    await themeGenerator(tree, { ...simple, primary: '#635bff' });

    const declared = parseCssVars(read('acme'));
    const fill = resolveCssVar(
      declared.get('--fm-color-primary') as string,
      declared,
    );
    expect(formatHex(fill)).toBe('#635bff');
  });

  it('gives a light brand its colour on actions, and a dark mark on states', async () => {
    await themeGenerator(tree, { ...simple, primary: '#40e0d0' });

    const declared = parseCssVars(read('acme'));
    const hex = (role: string) =>
      formatHex(resolveCssVar(declared.get(`--fm-color-${role}`)!, declared));
    expect(hex('primary')).toBe('#40e0d0');
    expect(hex('primary-foreground')).toBe(hex('foreground'));
    expect(hex('primary-mark')).toBe('#00736a');
    expect(hex('primary-mark-foreground')).toBe('#ffffff');
  });

  it('SAYS what each colour became', async () => {
    const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);
    await themeGenerator(tree, { ...simple, primary: '#808080' });

    const said = info.mock.calls.flat().join('\n');
    info.mockRestore();
    expect(said).toContain('light primary: #808080 → #747474');
    expect(said).toContain('dark  primary: #808080 →');
  });

  it('takes the colours nobody picked from the installed reference', async () => {
    await themeGenerator(tree, { ...simple, primary: '#635bff' });

    const ours = parseCssVars(readFileSync(varsPath, 'utf8'));
    const theirs = parseCssVars(read('acme'));
    expect(theirs.get('--fm-color-destructive')).toBe(
      ours.get('--fm-color-destructive'),
    );
    expect(theirs.get('--fm-palette-primary-base')).not.toBe(
      ours.get('--fm-palette-primary-base'),
    );
  });

  it('writes ONE scheme, under the plain name, when asked for one', async () => {
    await themeGenerator(tree, {
      ...simple,
      name: 'noir',
      primary: '#635bff',
      scheme: 'dark',
    });

    expect(read('noir')).toContain('color-scheme: dark;');
    expect(tree.exists('apps/web/src/themes/noir-dark.css')).toBe(false);
  });

  it('gates both themes, and keeps the ones already gated', async () => {
    await themeGenerator(tree, { ...simple, primary: '#635bff' });
    await themeGenerator(tree, {
      ...simple,
      name: 'noir',
      primary: '#222222',
      scheme: 'dark',
    });

    const target = readProjectConfiguration(tree, 'web').targets?.[
      'validate-themes'
    ];
    expect(target?.executor).toBe('@fmmenchi/nx-theme-generator:validate');
    expect(target?.options.themes).toEqual([
      'apps/web/src/themes/acme-dark.css',
      'apps/web/src/themes/acme.css',
      'apps/web/src/themes/noir.css',
    ]);
  });

  it('honors skipValidation', async () => {
    await themeGenerator(tree, {
      ...simple,
      primary: '#635bff',
      skipValidation: true,
    });
    expect(
      readProjectConfiguration(tree, 'web').targets?.['validate-themes'],
    ).toBeUndefined();
  });

  it('REFUSES what is not a colour, and writes nothing', async () => {
    await expect(
      themeGenerator(tree, { ...simple, primary: 'brandish' }),
    ).rejects.toThrow(/base for "primary" is not a colour/);
    expect(tree.exists('apps/web/src/themes/acme.css')).toBe(false);
  });

  it('writes the installed corners, and scales them when asked', async () => {
    const corners = (name: string) =>
      [...read(name).matchAll(/--fm-radius-(\w+): ([^;]+);/g)].map((m) => [
        m[1],
        m[2],
      ]);

    await themeGenerator(tree, { ...simple, primary: '#635bff' });
    expect(corners('acme')).toEqual([
      ['sm', '0.25rem'],
      ['md', '0.375rem'],
      ['lg', '0.5rem'],
      ['xl', '0.75rem'],
    ]);

    await themeGenerator(tree, {
      ...simple,
      primary: '#635bff',
      radius: 'soft',
    });
    expect(corners('acme')).toEqual([
      ['sm', '0.5rem'],
      ['md', '0.75rem'],
      ['lg', '1rem'],
      ['xl', '1.5rem'],
    ]);
    expect(corners('acme-dark')).toEqual(corners('acme'));
  });

  it('puts white on a coral only when asked, and says so in the theme', async () => {
    const coral = { ...simple, primary: '#ff5a5f' };
    const ink = (name: string) =>
      /--fm-color-primary-foreground:\s*([^;]+);/.exec(read(name))?.[1];

    await themeGenerator(tree, coral);
    const accessible = ink('acme');
    expect(read('acme')).not.toContain('--fm-button-text');

    await themeGenerator(tree, { ...coral, buttonText: 'apca' });
    for (const name of ['acme', 'acme-dark']) {
      expect(read(name)).toContain('--fm-button-text: apca;');
    }
    expect(ink('acme')).toBe('var(--fm-palette-neutral-0)');
    expect(ink('acme')).not.toBe(accessible);
  });

  it('names the fonts asked for in both themes, and none otherwise', async () => {
    await themeGenerator(tree, { ...simple, primary: '#635bff' });
    expect(read('acme')).not.toContain('--fm-font-');

    await themeGenerator(tree, {
      ...simple,
      primary: '#635bff',
      font: 'Inter',
      headingFont: 'Playfair Display',
    });
    for (const name of ['acme', 'acme-dark']) {
      expect(read(name)).toMatch(/--fm-font-sans:\s*'Inter', ui-sans-serif/);
      expect(read(name)).toMatch(
        /--fm-font-heading:\s*'Playfair Display', var\(--fm-font-sans\);/,
      );
    }
  });

  it('REFUSES a font that is not one name, and writes nothing', async () => {
    await expect(
      themeGenerator(tree, {
        ...simple,
        primary: '#635bff',
        font: 'Inter; } body {',
      }),
    ).rejects.toThrow('Not a font name');
    expect(tree.exists('apps/web/src/themes/acme.css')).toBe(false);
  });

  it.each(['font', 'headingFont'])(
    'REFUSES --%s beside --from, which carries its own',
    async (option) => {
      await expect(
        themeGenerator(tree, { ...simple, [option]: 'Inter', from: 'a.json' }),
      ).rejects.toThrow(`cannot be combined with --${option}`);
    },
  );

  it('REFUSES corners beside --from and --gui, which carry their own', async () => {
    for (const other of [{ from: 'a.json' }, { gui: true }]) {
      await expect(
        themeGenerator(tree, { ...simple, radius: 'soft', ...other }),
      ).rejects.toThrow(/cannot be combined with --(radius|gui)/);
    }
  });

  it('REFUSES colours beside --from, which already states them all', async () => {
    await expect(
      themeGenerator(tree, { ...simple, primary: '#635bff', from: 'a.json' }),
    ).rejects.toThrow(/cannot be combined with --primary/);
  });

  it('names the ways in when nothing is given and nobody can be asked', async () => {
    vi.stubEnv('CI', 'true');
    await expect(themeGenerator(tree, simple)).rejects.toThrow(
      /--primary=.*--gui.*--from=/,
    );
    vi.unstubAllEnvs();
  });

  it('rejects an invalid data-theme name', async () => {
    await expect(
      themeGenerator(tree, {
        ...simple,
        name: 'Not Valid',
        primary: '#635bff',
      }),
    ).rejects.toThrow(/Invalid theme name/);
  });
});

/**
 * INSTALLING A THEME SOMEBODY ELSE BUILT.
 *
 * The consumer-facing half: a builder decides the theme, this puts it in the repo.
 * The assertions worth making are not that JSON survives a round trip — they are
 * the two boundaries. It reads DECLARATIONS, not finished colours, so a consumer's
 * theme keeps the shape ours has (a base, a ramp derived from it, a role pointing
 * at a rung) instead of being a photograph of it. And it reads only that key, so
 * the builder can carry whatever it needs to reopen its own form in the same file.
 */
describe('theme generator — --from', () => {
  let tree: Tree;
  let dir: string;

  const write = (contents: unknown) => {
    const path = join(dir, 'brand.json');
    writeFileSync(path, JSON.stringify(contents));
    return path;
  };

  /** Every role the contract names, one flat value. Deliberately unreadable. */
  const flatRoles = () =>
    Object.fromEntries(
      [...new Set(contractRoles)].map((v) => [v, 'oklch(50% 0.02 256)']),
    );

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
    addProjectConfiguration(tree, 'web', { root: 'apps/web' });
    dir = mkdtempSync(join(tmpdir(), 'fm-theme-from-'));
  });

  it('writes the declarations, whatever layer they belong to', async () => {
    // The point of taking declarations rather than roles: a base and a ramp step
    // are as installable as a role, and this generator does not tell them apart.
    const from = write({
      declarations: {
        ...flatRoles(),
        '--fm-palette-primary-base': 'oklch(55% 0.14 255)',
        '--fm-palette-primary-700': 'oklch(41% 0.135 255)',
      },
    });

    await themeGenerator(tree, {
      name: 'acme',
      project: 'web',
      from,
      tokensPath: varsPath,
      skipValidation: true,
    });
    const css = tree.read('apps/web/src/themes/acme.css', 'utf-8') as string;

    expect(css).toContain("[data-theme='acme']");
    expect(css).toContain('--fm-palette-primary-base: oklch(55% 0.14 255);');
    expect(css).toContain('--fm-palette-primary-700: oklch(41% 0.135 255);');
    expect(css).toContain('--fm-color-primary: oklch(50% 0.02 256);');
  });

  it('IGNORES every key but `declarations`, so the builder owns the rest', () => {
    // What this generator's stability rests on: a builder that changes how it
    // records its own state must never need this package to agree.
    const from = write({
      declarations: flatRoles(),
      source: { bases: { primary: '#635BFF' }, pinned: ['ring'] },
      somethingInventedNextYear: [1, 2, 3],
    });

    return expect(
      themeGenerator(tree, {
        name: 'acme',
        project: 'web',
        from,
        tokensPath: varsPath,
        skipValidation: true,
      }),
    ).resolves.not.toThrow();
  });

  it('does not fall back to the reference theme when --from is given', async () => {
    // A silent fallback would install OUR colours under THEIR name: a complete,
    // valid, entirely wrong theme, and nothing on screen to suggest it.
    const from = write({
      declarations: {
        ...flatRoles(),
        '--fm-color-primary': 'oklch(70% 0.1 30)',
      },
    });

    await themeGenerator(tree, {
      name: 'acme',
      project: 'web',
      from,
      tokensPath: varsPath,
      skipValidation: true,
    });
    const css = tree.read('apps/web/src/themes/acme.css', 'utf-8') as string;

    expect(css).toContain('--fm-color-primary: oklch(70% 0.1 30);');
    expect(css).not.toContain('var(--fm-palette-');
  });

  it('REFUSES a file with no `declarations`, saying what one looks like', async () => {
    const from = write({ colors: flatRoles() });

    await expect(
      themeGenerator(tree, { name: 'acme', project: 'web', from }),
    ).rejects.toThrow(/no "declarations" object/);
  });

  it('REFUSES a declaration that is not a string, naming it', async () => {
    const from = write({
      declarations: { ...flatRoles(), '--fm-color-primary': { l: 50 } },
    });

    await expect(
      themeGenerator(tree, { name: 'acme', project: 'web', from }),
    ).rejects.toThrow(/not strings: --fm-color-primary/);
  });

  it('REFUSES a name that is not a token of this contract', async () => {
    // A theme file is not a stylesheet: anything outside `--fm-*` either lands in
    // the consumer's CSS doing nothing, or does something nobody asked for.
    const from = write({
      declarations: { ...flatRoles(), '--brand-shadow': '0 0 4px red' },
    });

    await expect(
      themeGenerator(tree, { name: 'acme', project: 'web', from }),
    ).rejects.toThrow(/not tokens of this contract: --brand-shadow/);
  });

  it('REFUSES a value that would close the block and write CSS of its own', async () => {
    const from = write({
      declarations: {
        ...flatRoles(),
        '--fm-color-primary': 'red } body { display: none',
      },
    });

    await expect(
      themeGenerator(tree, { name: 'acme', project: 'web', from }),
    ).rejects.toThrow(/not a single CSS value: --fm-color-primary/);
  });

  it('SAYS when the file was made against other tokens, and still installs it', async () => {
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);
    const from = write({ declarations: flatRoles(), tokensVersion: '0.0.1' });

    await themeGenerator(tree, {
      name: 'acme',
      project: 'web',
      from,
      tokensPath: varsPath,
      skipValidation: true,
    });

    expect(warn.mock.calls.flat().join()).toMatch(
      /made against @fmmenchi\/tokens 0\.0\.1/,
    );
    warn.mockRestore();
    expect(tree.exists('apps/web/src/themes/acme.css')).toBe(true);
  });

  it('REFUSES an empty `declarations`', async () => {
    const from = write({ declarations: {} });

    await expect(
      themeGenerator(tree, { name: 'acme', project: 'web', from }),
    ).rejects.toThrow(/declares nothing/);
  });

  it('says which file it could not read', async () => {
    await expect(
      themeGenerator(tree, {
        name: 'acme',
        project: 'web',
        from: join(dir, 'absent.json'),
      }),
    ).rejects.toThrow(/Could not read a theme from/);
  });

  it('writes NOTHING when the file is refused', async () => {
    const from = write({ declarations: {} });

    await expect(
      themeGenerator(tree, { name: 'acme', project: 'web', from }),
    ).rejects.toThrow();
    expect(tree.exists('apps/web/src/themes/acme.css')).toBe(false);
  });
});

/**
 * THE GATE, BEFORE ANYTHING IS WRITTEN.
 *
 * `--from` is the one place foreign input enters the pipeline, which is why it is
 * the one place worth checking before touching the repo. The roles are RESOLVED
 * against the file's own declarations first — a role here legitimately points at a
 * rung the file also carries, and that is the whole reason the handoff is
 * declarations rather than finished colours.
 */
describe('theme generator — --from validates first', () => {
  let tree: Tree;
  let dir: string;

  beforeEach(() => {
    tree = createTreeWithEmptyWorkspace();
    addProjectConfiguration(tree, 'web', { root: 'apps/web' });
    dir = mkdtempSync(join(tmpdir(), 'fm-theme-gate-'));
  });

  const write = (declarations: Record<string, unknown>) => {
    const path = join(dir, 'brand.json');
    writeFileSync(path, JSON.stringify({ declarations }));
    return path;
  };

  const flatRoles = () =>
    Object.fromEntries(
      [...new Set(contractRoles)].map((v) => [v, 'oklch(50% 0.02 256)']),
    );

  it('REFUSES a theme whose declared pairs cannot be read, and writes nothing', async () => {
    const from = write(flatRoles());

    await expect(
      themeGenerator(tree, {
        name: 'acme',
        project: 'web',
        from,
        tokensPath: varsPath,
      }),
    ).rejects.toThrow(/is not a valid theme, so nothing was written/);
    expect(tree.exists('apps/web/src/themes/acme.css')).toBe(false);
  });

  it('RESOLVES a role through the file’s own palette before judging it', async () => {
    // The case a colours-only handoff could not express, and the reason the gate
    // resolves rather than parsing: `var()` here is correct, not a mistake.
    const from = write({
      ...flatRoles(),
      '--fm-palette-brand-500': 'oklch(50% 0.02 256)',
      '--fm-color-primary': 'var(--fm-palette-brand-500)',
    });

    // It still fails — one flat colour cannot satisfy contrast — but on the
    // CONTRAST complaint, which proves the reference was followed rather than
    // reported as unparsable.
    await expect(
      themeGenerator(tree, {
        name: 'acme',
        project: 'web',
        from,
        tokensPath: varsPath,
      }),
    ).rejects.toThrow(/is not a valid theme/);
    await expect(
      themeGenerator(tree, {
        name: 'acme',
        project: 'web',
        from,
        tokensPath: varsPath,
      }),
    ).rejects.not.toThrow(/--fm-color-primary does not resolve/);
  });

  it('CATCHES a reference pointing at nothing', async () => {
    // Left alone it installs a role that falls back to its `@property`
    // initial-value — opaque black, in both themes, with nothing falsy to detect.
    const from = write({
      ...flatRoles(),
      '--fm-color-primary': 'var(--fm-palette-absent-500)',
    });

    await expect(
      themeGenerator(tree, {
        name: 'acme',
        project: 'web',
        from,
        tokensPath: varsPath,
      }),
    ).rejects.toThrow(/--fm-color-primary does not resolve/);
  });

  it('reports every violation at once, not the first', async () => {
    const from = write(flatRoles());

    await expect(
      themeGenerator(tree, {
        name: 'acme',
        project: 'web',
        from,
        tokensPath: varsPath,
      }),
    ).rejects.toThrow(/\n[\s\S]*\n/);
  });
});
