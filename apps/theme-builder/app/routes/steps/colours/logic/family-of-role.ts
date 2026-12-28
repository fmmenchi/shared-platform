import {
  colorVar,
  PALETTE_FAMILIES,
  type ColorRole,
  type Declarations,
  type PaletteFamily,
} from '@fmmenchi/theme';

/**
 * WHICH FIELD TO BLAME FOR A ROLE — the app's own question, answered from the
 * declarations it already has.
 *
 * A violation names roles; a person can only change one of seven brand colours. So
 * something has to get from `--fm-color-destructive-hover` back to the `negative`
 * field, and NAME MATCHING CANNOT DO IT: the role vocabulary and the palette
 * vocabulary do not coincide. `destructive` and `error` are both roles, and both
 * point at the `negative` family — measured, and they are exactly the colours a
 * person is most likely to get wrong.
 *
 * So it reads the declaration. A substring test rather than a parse, deliberately:
 * `@fmmenchi/theme` has the real reader and it is internal now, and a second regex
 * here would be a second thing to keep right. This one only has to decide which of
 * seven fields is implicated, and being loose costs nothing — a role that mentions
 * no family lands on the form instead of on a field, which is the correct place for
 * a violation nobody can attribute.
 */
export const familyOfRole = (
  declared: Declarations,
  role: ColorRole,
): PaletteFamily | undefined => {
  const value = declared.get(colorVar(role));
  if (value === undefined) return undefined;

  return PALETTE_FAMILIES.find((family) =>
    value.includes(`--fm-palette-${family}-`),
  );
};
