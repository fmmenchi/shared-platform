import { readNxJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { describe, expect, it } from 'vitest';
import { initGenerator, PLUGIN } from './init';

describe('init', () => {
  it('registers the plugin', async () => {
    const tree = createTreeWithEmptyWorkspace();
    await initGenerator(tree, { skipFormat: true });
    expect(readNxJson(tree)?.plugins).toEqual([PLUGIN]);
  });

  it('writes the option it was asked for', async () => {
    const tree = createTreeWithEmptyWorkspace();
    await initGenerator(tree, { onlyChanged: true, skipFormat: true });
    expect(readNxJson(tree)?.plugins).toEqual([
      { plugin: PLUGIN, options: { onlyChanged: true } },
    ]);
  });

  it('leaves an existing registration alone, options included', async () => {
    const tree = createTreeWithEmptyWorkspace();
    await initGenerator(tree, { onlyChanged: true, skipFormat: true });
    await initGenerator(tree, { skipFormat: true });
    expect(readNxJson(tree)?.plugins).toEqual([
      { plugin: PLUGIN, options: { onlyChanged: true } },
    ]);
  });
});
