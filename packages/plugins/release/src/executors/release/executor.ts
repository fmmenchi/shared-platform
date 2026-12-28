import type { ExecutorContext } from '@nx/devkit';
import { resolve } from 'node:path';
import { warnAboutMissingTags } from './missing-tags';
import { runRelease } from './release';
import type { ReleaseExecutorSchema } from './schema';

export default async function releaseExecutor(
  options: ReleaseExecutorSchema,
  context: ExecutorContext,
): Promise<{ success: boolean }> {
  const fromRoot = (file?: string) => file && resolve(context.root, file);
  if (options.dryRun) warnAboutMissingTags(context.root);
  const success = await runRelease({
    ...options,
    // `--verbose` on the command line is nx's own flag and never reaches the options.
    verbose: options.verbose ?? context.isVerbose,
    resultFile: fromRoot(options.resultFile),
    tagsFile: fromRoot(options.tagsFile),
  });
  return { success };
}
