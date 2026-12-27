/** A colour and its hex. The hex is the text, so the square is decoration. */
export function ColourChip({ colour }: { readonly colour: string }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 'var(--fm-space-inline-s)',
      }}
    >
      <span
        aria-hidden
        style={{
          inlineSize: '1.5rem',
          blockSize: '1.5rem',
          borderRadius: 'var(--fm-radius-sm)',
          border: 'var(--fm-border-width-divider) solid var(--fm-color-border)',
          background: colour,
        }}
      />
      <code>{colour}</code>
    </span>
  );
}
