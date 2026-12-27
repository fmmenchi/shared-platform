/**
 * A colour, one square centimetre of it. `aria-hidden` because it is never the only
 * statement of what it shows: beside a role the name is right there, and inside a
 * menu row the label says `secondary-600`. A swatch that announced itself would read
 * the same fact twice.
 *
 * Extracted when the menu grew swatches of its own — two copies of a bordered square
 * would be two places to change the border the day it changes.
 */
export function Swatch({ colour }: { readonly colour: string | undefined }) {
  return (
    <span
      aria-hidden="true"
      style={{
        inlineSize: '1rem',
        blockSize: '1rem',
        flexShrink: 0,
        borderRadius: 'var(--fm-radius-sm)',
        border: 'var(--fm-border-width-default) solid var(--fm-color-border)',
        background: colour ?? 'transparent',
      }}
    />
  );
}
