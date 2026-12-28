// The git and filesystem half of `onlyChanged`; the rule itself is in
// `changed-projects.ts`, where it can be tested without a repository.
//
// WHY IT EXISTS. nx attributes a commit to every project `nx affected` reports for it, and
// that graph has no notion of WHICH kind of dependency an edge is: a fix in a private package
// used only by another one's tests released the second, and then everything above it, with
// nothing in any of the tarballs changed.
//
// Which commits release, and by how much, is still nx's answer: the tags, the commit parser
// and the bump table below are its own. This only decides whose files a commit is about.
import type { ProjectGraph } from '@nx/devkit';
import { workspaceRoot } from '@nx/devkit';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FsTree } from 'nx/src/generators/tree';
import type { NxReleaseConfig } from 'nx/src/command-line/release/config/config';
import {
  getGitDiff,
  parseCommits,
  type GitCommit,
} from 'nx/src/command-line/release/utils/git';
import { createReleaseGraph } from 'nx/src/command-line/release/utils/release-graph';
import { determineSemverChange } from 'nx/src/command-line/release/utils/semver';
import {
  createProjectRootMappings,
  findProjectForPath,
} from 'nx/src/project-graph/utils/find-project-for-path';
import { pinnedPackages, projectsToRelease } from './changed-projects';
import type { ReleaseCandidate } from './changed-projects.types';

export async function selectChangedProjects(
  projectGraph: ProjectGraph,
  nxReleaseConfig: NxReleaseConfig,
): Promise<string[]> {
  const releaseGraph = await createReleaseGraph({
    tree: new FsTree(workspaceRoot, false),
    projectGraph,
    nxReleaseConfig,
    filters: {},
    firstRelease: false,
    skipVersionResolution: true,
    verbose: false,
  });

  const rootMappings = createProjectRootMappings(projectGraph.nodes);
  const projectOfPackage = new Map(
    Object.values(projectGraph.nodes).map((node) => [
      node.data.metadata?.js?.packageName ?? node.name,
      node.name,
    ]),
  );
  const commitsSince = new Map<string, Promise<GitCommit[]>>();

  const candidates: ReleaseCandidate[] = [];
  for (const group of releaseGraph.releaseGroups) {
    if (group.projectsRelationship !== 'independent') {
      throw new Error(
        `nx-release: onlyChanged needs independent versions, and the release group ` +
          `"${group.name}" is fixed: its projects are released together or not at all.`,
      );
    }
    for (const name of group.projects) {
      const { root, implicitDependencies = [] } = projectGraph.nodes[name].data;
      const manifest = JSON.parse(
        readFileSync(join(workspaceRoot, root, 'package.json'), 'utf-8'),
      );
      const pins = pinnedPackages(manifest)
        .map((pkg) => projectOfPackage.get(pkg))
        .filter((project) => project !== undefined);

      const tag = await releaseGraph.resolveLatestMatchingGitTag(
        group,
        name,
        '',
      );
      if (!tag) {
        // Never released: there is no "since", so the decision stays nx's.
        candidates.push({ name, changed: true, pins });
        continue;
      }

      let commits = commitsSince.get(tag.tag);
      if (!commits) {
        commits = getGitDiff(`refs/tags/${tag.tag}`).then(parseCommits);
        commitsSince.set(tag.tag, commits);
      }
      // What it publishes is its own files AND those of the projects it inlines. Nothing in
      // the graph tells an inlined project from one its tests import, so the package says it,
      // in the field nx already has for a dependency nobody can infer.
      const published = new Set([name, ...implicitDependencies]);
      const own = (await commits).filter((commit) =>
        commit.affectedFiles.some((file) =>
          published.has(findProjectForPath(file, rootMappings) ?? ''),
        ),
      );
      const bump = determineSemverChange(
        new Map([
          [
            name,
            own.map((commit) => ({ commit, isProjectScopedCommit: true })),
          ],
        ]),
        nxReleaseConfig.conventionalCommits,
      ).get(name);
      candidates.push({ name, changed: !!bump, pins });
    }
  }

  return projectsToRelease(candidates);
}
