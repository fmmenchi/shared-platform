import { formatFiles, readNxJson, updateNxJson, type Tree } from '@nx/devkit';
import type { InitGeneratorSchema } from './schema';

export const PLUGIN = '@fmmenchi/nx-release';

/**
 * Registers the plugin in `nx.json`. `nx add` runs the generator called `init` and says nothing
 * when there is none, which is why the name is fixed. An existing registration is left alone,
 * options included.
 */
export async function initGenerator(
  tree: Tree,
  options: InitGeneratorSchema = {},
) {
  const nxJson = readNxJson(tree) ?? {};
  const registered = (nxJson.plugins ?? []).some(
    (entry) => (typeof entry === 'string' ? entry : entry.plugin) === PLUGIN,
  );
  if (!registered) {
    nxJson.plugins = [
      ...(nxJson.plugins ?? []),
      options.onlyChanged
        ? { plugin: PLUGIN, options: { onlyChanged: true } }
        : PLUGIN,
    ];
    updateNxJson(tree, nxJson);
  }
  if (!options.skipFormat) await formatFiles(tree);
}

export default initGenerator;
