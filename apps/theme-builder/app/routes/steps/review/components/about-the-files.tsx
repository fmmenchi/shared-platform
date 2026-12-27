import { currentHost } from '../../../../host/current-host';
import { Prose } from '../../../../shared/components/layout/prose';

/** What the two downloads hold. Nothing to say when the generator takes the theme. */
export function AboutTheFiles() {
  if (currentHost().kind === 'generator') return null;

  return (
    <>
      <Prose>
        <strong>Two files, one per theme.</strong> The generator writes one{' '}
        <code>[data-theme]</code> block per run and light and dark ARE two
        blocks, so the handoff is two files and two commands — and the dark one
        carries its own seven bases, its own seventeen rungs and its own role
        map, because a dark theme is not the light one inverted.
      </Prose>

      <Prose>
        Each file carries <strong>declarations at every layer</strong> — the
        bases, every rung the ramp places under them, and every role still
        pointing at a rung — rather than the 84 finished colours. A file of
        finished colours is a photograph of a theme: the same pixels, with
        nothing left to recompute when somebody changes one base or re-points
        one role.
      </Prose>
    </>
  );
}
