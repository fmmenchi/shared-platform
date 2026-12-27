import type { PaletteFamily } from '@fmmenchi/theme';

/**
 * WHAT THE SIMPLE MODE ASKS FOR: one colour, and two more a brand often has. The other
 * four say "error" or "success" rather than whose app it is, so they keep the design
 * system's until somebody opens the expert mode.
 */
export const SIMPLE_FAMILIES = [
  'primary',
  'secondary',
  'accent',
] as const satisfies readonly PaletteFamily[];
