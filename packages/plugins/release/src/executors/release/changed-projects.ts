import type {
  PublishedManifest,
  ReleaseCandidate,
} from './changed-projects.types';

/**
 * The packages whose EXACT version ends up in the published manifest, so that a new version
 * of theirs is invisible to consumers until this package is released too.
 *
 * That is what `workspace:*`, `^` and `~` do: publishing replaces them with the version of the
 * day. A range (`>=0.0.0`, `workspace:>=0.0.44`) already accepts the next one, and a dev
 * dependency is not in what a consumer installs.
 */
export function pinnedPackages(manifest: PublishedManifest): string[] {
  return [
    ...Object.entries(manifest.dependencies ?? {}),
    ...Object.entries(manifest.optionalDependencies ?? {}),
    ...Object.entries(manifest.peerDependencies ?? {}),
  ]
    .filter(([, spec]) => /^workspace:[*^~]$/.test(spec))
    .map(([name]) => name);
}

/** The changed candidates, plus everything that pins one of them, however far up. */
export function projectsToRelease(
  candidates: readonly ReleaseCandidate[],
): string[] {
  const selected = new Set(
    candidates.filter((c) => c.changed).map((c) => c.name),
  );
  for (let size = -1; size !== selected.size;) {
    size = selected.size;
    for (const { name, pins } of candidates) {
      if (pins.some((pin) => selected.has(pin))) selected.add(name);
    }
  }
  return candidates.map((c) => c.name).filter((name) => selected.has(name));
}
