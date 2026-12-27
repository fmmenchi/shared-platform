export const CELL = {
  textAlign: 'start',
  padding: 'var(--fm-space-inset-s)',
  borderBlockEnd: 'var(--fm-border-width-divider) solid var(--fm-color-border)',
  verticalAlign: 'middle',
} as const;

/** A measurement: right-aligned, digits lined up. */
export const NUMBER_CELL = {
  ...CELL,
  textAlign: 'end',
  fontVariantNumeric: 'tabular-nums',
} as const;
