// Loaded by nx on EVERY command: it must never import the release itself.
import type { CreateNodesV2, TargetConfiguration } from '@nx/devkit';
import { createNodesFromFiles } from '@nx/devkit';
import type { ReleasePluginOptions } from './create-nodes.types';

const EXECUTOR = '@fmmenchi/nx-release:release';

/**
 * `release` and `release-preview`: one executor and one set of options, so that what the preview
 * lists is what CI releases. Never cached, because the answer depends on git history and tags,
 * which no file input captures.
 */
export function releaseTargets({
  onlyChanged = false,
}: ReleasePluginOptions = {}): Record<string, TargetConfiguration> {
  const target = (description: string, options: Record<string, unknown>) => ({
    executor: EXECUTOR,
    cache: false,
    options: { onlyChanged, ...options },
    metadata: { description, technologies: ['nx-release'] },
  });
  return {
    release: target(
      'Release for real: commit, tag, push and publish. CI runs this one.',
      {},
    ),
    'release-preview': target(
      'Show what a release would do right now, changing nothing.',
      { dryRun: true },
    ),
  };
}

/** Both targets go on the workspace root project: a release is about the whole workspace. */
export const createNodesV2: CreateNodesV2<ReleasePluginOptions> = [
  'package.json',
  (configFiles, options, context) =>
    createNodesFromFiles(
      (_configFile, pluginOptions) => ({
        projects: { '.': { targets: releaseTargets(pluginOptions) } },
      }),
      configFiles,
      options,
      context,
    ),
];
