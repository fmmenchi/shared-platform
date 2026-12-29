import type { Declarations } from '../theme.types.js';

/**
 * What decides the colour of the text on a button.
 *
 * `wcag` asks 4.5:1, the ratio the law and the checkers read. `apca` keeps white as long as
 * APCA reads it at |Lc| 40, which is Radix's rule: white on a coral, at 3.1:1. It buys the
 * look a brand often ships and gives up WCAG AA on that text (ADR-0033 §10).
 */
export const BUTTON_TEXTS = ['wcag', 'apca'] as const;
export type ButtonText = (typeof BUTTON_TEXTS)[number];

/**
 * THE THEME SAYS IT ITSELF, so the generator, the wizard, `--from` and CI judge one file by
 * one rule. A theme that says nothing is held to WCAG.
 */
export const BUTTON_TEXT_VAR = '--fm-button-text';

export function buttonTextOf(
  declared: ReadonlyMap<string, string>,
): ButtonText {
  return declared.get(BUTTON_TEXT_VAR)?.trim() === 'apca' ? 'apca' : 'wcag';
}

export function withButtonText(
  declared: Declarations,
  rule: ButtonText,
): Declarations {
  if (rule === buttonTextOf(declared)) return declared;
  const stated = new Map(declared);
  if (rule === 'wcag') stated.delete(BUTTON_TEXT_VAR);
  else stated.set(BUTTON_TEXT_VAR, rule);
  return stated;
}
