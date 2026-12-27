import { PALETTE_FAMILIES, type PaletteFamily } from '@fmmenchi/theme';
import { z } from 'zod';

/** A colour the control can actually produce: lowercase six-digit hex. */
const hex = z
  .string()
  .regex(
    /^#[0-9a-f]{6}$/,
    'Not a colour the picker can hold — six hex digits, lowercase.',
  );

const shape = Object.fromEntries(
  PALETTE_FAMILIES.map((family) => [family, hex]),
) as Record<PaletteFamily, typeof hex>;

export const basesObject = z.object(shape);

/**
 * The seven FIELDS, named by the families. Derived from the object schema, so a
 * family added to the contract changes this type without an edit here.
 */
export type BasesValues = z.infer<typeof basesObject>;

/**
 * THE SHAPE ALONE — seven lowercase hexes, none of the set-level checks.
 *
 * This is what the live write into the store asks before it writes (`sync-colours-to-store.tsx`):
 * the objection on record against a store that accepts colours as they change was
 * about writing an UNCHECKED value into it, and this is the check that objection was
 * actually about. The contrast floors are a different question — whether these seven
 * make a theme that can be READ — and that one stays on submit, in `makeBasesSchema`,
 * where it gates the advance to step two rather than the write. A theme that fails a
 * floor is still a theme, and the preview rail exists to show it failing.
 */
export function parseBasesShape(values: unknown) {
  return basesObject.safeParse(values);
}
