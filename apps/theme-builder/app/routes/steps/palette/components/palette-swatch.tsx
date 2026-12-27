/**
 * One rung. The value is in the title AND in the accessible name: a swatch is a
 * colour, and a colour is the one thing a screen reader cannot be shown.
 */
export function PaletteSwatch({
  name,
  colour,
}: {
  readonly name: string;
  readonly colour: string;
}) {
  return (
    <span
      title={`${name}: ${colour}`}
      aria-label={`${name.replace('-', ' ')}, ${colour}`}
      style={{
        display: 'block',
        inlineSize: 'var(--fm-space-inline-l)',
        blockSize: 'var(--fm-space-inline-l)',
        borderRadius: 'var(--fm-radius-sm)',
        // A HAIRLINE, and it is load-bearing rather than decoration. The palest rungs
        // sit at the same lightness as the page — dark's 25 is 0.985 and so is
        // `--fm-color-background` — so without it a whole column rendered as empty.
        border: '1px solid var(--fm-color-border)',
        background: colour,
      }}
    />
  );
}
