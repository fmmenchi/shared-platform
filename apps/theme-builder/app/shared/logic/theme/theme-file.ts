import {
  declareTheme,
  fontDeclarations,
  type Bases,
  type Declarations,
  type Fonts,
  type Ramp,
} from '@fmmenchi/theme';

/**
 * THE HANDOFF FILE — what the wizard produces, and the only thing it produces.
 *
 * The generator's job is to generate the theme; this app's job ends at the file it
 * is handed. A consumer runs
 *
 *     npx nx g @fmmenchi/nx-theme-generator:theme acme --from=./acme.theme.json
 *
 * and the generator writes the `[data-theme]` stylesheet, validating it first with
 * the same function CI runs. So there is no CSS emitter here: a second renderer for
 * the same bytes would be two renderings of one decision, and the theme a person
 * downloaded could then differ from the theme installed in their repo.
 *
 * DECLARATIONS AT EVERY LAYER, NOT THE 90 FINISHED COLOURS, which is the generator's
 * documented contract and the reason a consumer's theme behaves like ours rather
 * than merely looking like it. A file carrying only the resolved roles is a
 * photograph: same pixels, nothing left to recompute. Three layers ship:
 *
 *   the seven BASES        the brand's own colours
 *   every RUNG             what the ramp places under each base
 *   every ROLE             `var(--fm-palette-…)`, so re-pointing one still works
 *
 * THE RUNGS ARE RELATIVE COLOUR, exactly as `vars.css` writes them, and they used
 * not to be. Emitting literals here made a wizard-built theme WORSE than the design
 * system's own: change `--fm-palette-primary-base` in a theme from `vars.css` and
 * every rung and role above it follows, live in the browser; change it in a theme
 * this wizard had exported and nothing moved, because the rungs no longer named it.
 * The file boasted about not being a photograph at the role layer while being one at
 * the rung layer.
 *
 * It was not fixable while the two ramps disagreed — ours stated lightness absolutely
 * and the stylesheet stated offsets — and it is now, because they are the same ramp.
 * The offset is simply (rung lightness − base lightness), which is computable for any
 * brand.
 *
 * AND THE GREYS TRAVEL TOO. A custom property resolves WHERE IT IS DECLARED, so a
 * `[data-theme]` block that overrides only the bases is inert: the rungs already
 * settled at `:root`. Measured, and recorded in `theme-scope.tsx`. The stated greys
 * (ADR-0032) are copied verbatim from the design system's own declarations, because
 * no brand supplies them and 37 of the 90 roles point at them.
 */

/** What `--from` reads. Everything else in the file is ignored by the generator. */
export interface ThemeFile {
  /** What it was made against; `--from` says when the installed one differs. */
  readonly tokensVersion: string;
  readonly declarations: Record<string, string>;
  /**
   * The wizard's own record, so a person can reopen what they built. The generator
   * does not read it — its contract is the two keys above — which is
   * exactly what makes it safe to keep here.
   */
  readonly builder: {
    readonly bases: Bases;
    readonly ramp: Ramp;
  };
}

/**
 * The file for these bases, against the reference's own declarations.
 *
 * `declareTheme` is the engine's, and the generator's simple mode calls the same one, so
 * a theme built here and one built from `--primary` are the same kind of thing.
 */
export function buildThemeFile(
  declared: Declarations,
  bases: Bases,
  ramp: Ramp,
  tokensVersion: string,
  fonts: Fonts = {},
): ThemeFile {
  return {
    tokensVersion,
    declarations: {
      ...declareTheme(declared, bases, ramp),
      ...fontDeclarations(declared, fonts),
    },
    builder: { bases, ramp },
  };
}
