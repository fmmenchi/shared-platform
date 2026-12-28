/** The part of a published manifest that says which versions it names. */
export interface PublishedManifest {
  dependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** One project `nx release` could version, reduced to what the selection reads. */
export interface ReleaseCandidate {
  name: string;
  /** A releasing commit touched what this project publishes, since its last tag. */
  changed: boolean;
  /** The projects whose exact version this one's published manifest names. */
  pins: readonly string[];
}
