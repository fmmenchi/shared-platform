import type { Ramp } from '@fmmenchi/theme';

import type { Scheme } from '../../state/declarations';

/**
 * The two ends a person may move, and deliberately not the eleven rungs.
 *
 * WHAT IS EXPOSED AND WHAT IS NOT is the whole design of this control, and the line
 * is not taste — it is which numbers carry the guarantee:
 *
 *   the DARK END      exposed, bounded. It decides how much contrast the ramp can
 *                     reach, so it is the one number a person would actually want to
 *                     change (0.26 is nearly black) and the one that can break the
 *                     contract. Both facts point the same way: offer it, and probe
 *                     every option against the real validator before offering it.
 *   the PALE END      NOT exposed, and it was for a day. Nine roles point at the 50,
 *                     so "no pale end" is impossible for every brand rather than for
 *                     some — and once that option goes, the only freedom left is
 *                     whether to add the 25, which no role reads. See the
 *                     note below the choices.
 *   the CHROMA        NOT exposed. Every factor is the sRGB ceiling at its lightness,
 *                     and in `vars.css` the clamp is the BROWSER's, differing per
 *                     engine — so a factor above the ceiling means the colour a
 *                     consumer SEES depends on who renders it while the validator
 *                     measured something else. A slider whose upper half produces
 *                     browser-dependent colour is not a slider.
 *   the RUNG COUNT    NOT exposed, at least not here. The alias map in `vars.css`
 *                     names steps by number, so dropping the 300 does not restyle the
 *                     scale, it leaves `--fm-color-*` pointing at a rung that no
 *                     longer exists — `generateTheme` throws, correctly. Renumbering
 *                     is a change to the design system, not to a brand's theme.
 */
export interface RampShape {
  /**
   * Where the darkest rung lands. The rungs from the 100 down keep their count and
   * re-space themselves evenly to reach it, so this is one number rather than nine.
   */
  readonly darkEnd: number;
}

/**
 * The dark ends worth offering per scheme, lightest first.
 *
 * LIGHT OFFERS NOTHING BELOW 0.26, and that bound is a fact rather than a choice:
 * 0.26 already passes for every brand, so nothing darker buys contrast that anything
 * needs, and the ramp would only lose distinguishable rungs at the bottom. Going
 * LIGHTER is the interesting direction and the one a person asks for, which is also
 * the direction that can fail — hence the probe.
 *
 * The three numbers are the ones the 144-brand grid (`tests/grid.ts`) was measured at:
 *
 *     dark end     the 144-brand grid     the shipped bases
 *      0.34        120 of 144 FAIL        passes
 *      0.30         60 of 144 FAIL        passes
 *      0.26          0 fail               passes
 *
 * The design system ships to brands it has not seen, so it has to take 0.26. A wizard
 * knows the seven actual bases, so it can ask the contract what THOSE allow. That gap
 * IS the control: information the wizard has and the stylesheet cannot.
 *
 * DARK HAS ITS OWN because its scale is its own: it bottoms out at 0.25 and has fifteen
 * rungs below the 100 rather than nine. Moving its end re-spaces every one of them, and
 * `-subtle` in dark points at the 1400, so the control moves plenty.
 */
export const DARK_END_CHOICES: Readonly<Record<Scheme, readonly number[]>> = {
  light: [0.34, 0.3, 0.26],
  dark: [0.35, 0.3, 0.25],
};

/*
 * THE PALE END WAS A CONTROL AND IS NOT ANY MORE, and it was removed for a reason
 * that only became true when the 50 got a consumer.
 *
 * It offered three options — none, the 50, the 50 and the 25 — and NINE roles now
 * point at the 50 (`-subtle`, in every family plus the grey). So "none" cannot be
 * chosen by anybody: it is not a brand-dependent refusal, it is impossible by
 * construction. The probe said so correctly and the page then explained it with an
 * eight-role error dump under an option a person could see and never use. An option
 * that is structurally unavailable is not a choice with a caveat, it is a trap with a
 * footnote.
 *
 * That left "with or without the 25" as the whole freedom, and the 25 has no role
 * pointing at it — a control whose only meaningful setting adds a rung nothing reads.
 * Both pale rungs are unconditional now.
 */

/** The shape a stylesheet's own ramp has, which is what the wizard opens on. */
export function shapeOf(reference: Ramp): RampShape {
  return { darkEnd: reference[reference.length - 1]?.lightness ?? 0 };
}

/**
 * The ramp a shape describes, re-spaced from the one the stylesheet states.
 *
 * ONE FUNCTION FOR BOTH SCHEMES. There were two, because each carried its own table:
 * where the 100 sits, how many rungs are under it, which are pale. All of that is a
 * fact about the reference, so once the reference is an argument nothing is left to
 * branch on.
 *
 * THE CHROMA IS CARRIED BY STEP, not recomputed from the new lightness, and that is
 * safe in exactly one direction — the only one `DARK_END_CHOICES` offers. Each factor
 * fits sRGB at the reference lightness; moving the dark end UP raises the ceiling at
 * every rung below the 100. Moving it down would tighten it, and `generatePalette`'s
 * clamp would silently absorb the difference. `ramp-shape.spec.ts` asserts every
 * offered shape stays in gamut.
 *
 * ROUNDED TO FOUR PLACES, because these lightnesses are divided rather than written,
 * and the file a person downloads should not carry float noise.
 */
export function reshapeRamp(reference: Ramp, shape: RampShape): Ramp {
  const pale = reference.filter((rung) => rung.step < 100);
  const main = reference.filter((rung) => rung.step >= 100);
  const top = main[0]?.lightness ?? 0;
  const gap = (top - shape.darkEnd) / (main.length - 1);

  return [
    ...pale,
    ...main.map((rung, i) => ({
      ...rung,
      lightness: Number((top - gap * i).toFixed(4)),
    })),
  ];
}
