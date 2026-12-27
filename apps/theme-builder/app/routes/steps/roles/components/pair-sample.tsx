/**
 * THE REAL THING, at body size: the foreground's text on the background's fill. A number
 * says whether it passes; this says what it looks like, which is the question a person
 * actually has. `aria-hidden` because the ratio beside it is the fact, and the words are
 * a specimen rather than content.
 */
export function PairSample({
  fill = 'transparent',
  ink = 'inherit',
}: {
  readonly fill: string | undefined;
  readonly ink: string | undefined;
}) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-block',
        padding: '0.25rem 0.5rem',
        borderRadius: 'var(--fm-radius-sm)',
        background: fill,
        color: ink,
        border: 'var(--fm-border-width-default) solid var(--fm-color-border)',
        whiteSpace: 'nowrap',
      }}
    >
      Salva Aa
    </span>
  );
}
