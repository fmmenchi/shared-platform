import { stylesheetOf } from '../../logic/theme/font-catalogue';

/**
 * The files behind these fonts, so what is previewed is the font and not its fallback.
 *
 * Asked for only once somebody opens the menu or picks a font: a wizard nobody asks for a
 * font makes no request. Offline, the text stays on the font behind it.
 */
export function FontFiles({
  fonts,
  weights,
}: {
  readonly fonts: readonly string[];
  readonly weights: readonly number[];
}) {
  return fonts
    .flatMap((font) => weights.map((weight) => stylesheetOf(font, weight)))
    .map((href) => href && <link key={href} rel="stylesheet" href={href} />);
}
