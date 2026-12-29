# @fmmenchi/nx-theme-generator

Nx plugin for `@fmmenchi/ui` brand themes: **make a complete theme from one colour, or in a wizard,
and gate it in CI**.

A theme is a complete assignment of every color role of `@fmmenchi/tokens` under a
`[data-theme='<name>']` selector. Writing one by hand invites two failure modes: missing roles
(silently unstyled components) and values that break accessibility. This plugin removes both. Every
default comes from **the `@fmmenchi/tokens` installed in your workspace**, nothing is written before
it passes validation, and the `validate-themes` target checks it again on each CI run.

## Install

```bash
pnpm add -D @fmmenchi/nx-theme-generator
```

`@fmmenchi/tokens` is a peer dependency: its stylesheets are what your theme starts from.

## Quick start

```bash
# A few colours: writes acme and acme-dark, and wires their validation
pnpm nx g @fmmenchi/nx-theme-generator:theme acme --project=web --primary="#635bff"

# Or choose in the wizard, in your browser: one colour, or everything
pnpm nx g @fmmenchi/nx-theme-generator:theme acme --project=web --gui

# Validate (this is what CI runs)
pnpm nx run web:validate-themes
```

Then import the files with your styles and apply it:

```html
<html data-theme="acme"></html>
```

## Generator: `theme`

Writes `<projectRoot>/<directory>/<name>.css` and `<name>-dark.css`, then registers them in the
project's `validate-themes` target. Say what you want in **one of three ways**:

- **a few colours** — `--primary`, and any of the other six, with `--radius` for the corners and `--font` for the text. With no colour, it asks for one;
- **`--gui`** — the wizard: one colour on one page, or in its expert mode every base, the ramp's ends, and where each role points;
- **`--from=<file>`** — a theme the wizard exported when run on its own. One file, one theme.

**You may not get exactly the colour you gave.** On a few mid-tones neither
white nor dark text is readable, so the generator uses the closest one allowed and prints both. A light
brand keeps its colour on buttons, and gets a darker one for checkboxes, tabs and other marks. In the dark
theme the buttons keep it too, and a dark brand is lightened until they show on the page.

```bash
pnpm nx g @fmmenchi/nx-theme-generator:theme <name> --project=<project> [options]
```

| Option                                                                      | Type      | Default       | Description                                                                                                                                     |
| --------------------------------------------------------------------------- | --------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                                                                      | `string`  | _(required)_  | Theme name — becomes the `data-theme` value (`^[a-z][a-z0-9-]*$`).                                                                              |
| `--project`                                                                 | `string`  | _(required)_  | Existing project that owns the theme (gets the `validate-themes` target).                                                                       |
| `--primary`                                                                 | `string`  | _(asked)_     | Your brand colour, any CSS colour. Enough for a whole theme.                                                                                    |
| `--secondary`, `--accent`, `--negative`, `--success`, `--warning`, `--info` | `string`  | _(installed)_ | The other colours, each optional.                                                                                                               |
| `--radius`                                                                  | `string`  | `medium`      | How round the corners are, scaled from the installed tokens: `sharp` (none), `medium` (as they are) or `soft` (double).                         |
| `--buttonText`                                                              | `string`  | `wcag`        | What decides the text on buttons: `wcag` keeps 4.5:1; `apca` keeps white for as long as APCA reads it, as Radix does, and may be below WCAG AA. |
| `--font`                                                                    | `string`  | _(installed)_ | The font for text, by name: `Inter`. Your app loads the file.                                                                                   |
| `--headingFont`                                                             | `string`  | _(installed)_ | The font for headings, when it is not the text's.                                                                                               |
| `--gui`                                                                     | `boolean` | `false`       | Open the wizard and write the theme it hands back. Needs a terminal.                                                                            |
| `--from`                                                                    | `string`  | _(none)_      | Install a theme file the wizard exported.                                                                                                       |
| `--scheme`                                                                  | `string`  | _(both)_      | `light` or `dark`: write only that one, as `<name>`. With `--from`, which scheme the file is (`light` by default).                              |
| `--directory`                                                               | `string`  | `src/themes`  | Directory for the files, relative to the project root.                                                                                          |
| `--skipValidation`                                                          | `boolean` | `false`       | Do not gate this theme: skips the check before writing and the `validate-themes` target.                                                        |
| `--tokensPath`                                                              | `string`  | _(auto)_      | Advanced: explicit path to the tokens' `vars.css` (see Troubleshooting).                                                                        |

**Editing workflow:** change the values, never remove a role, re-run `validate-themes`. The
generator never creates a project — a theme is a file plus a gate; it belongs to an existing app
or lib.

## Generator: `validation`

Wires (or updates) the `validate-themes` target on a project. Called automatically by `theme`;
use it directly to register hand-written theme files:

```bash
pnpm nx g @fmmenchi/nx-theme-generator:validation web --themes=apps/web/src/themes/legacy.css
```

Idempotent: re-running merges and dedupes the theme list.

## Executor: `validate`

```jsonc
// added to the project automatically
"validate-themes": {
  "executor": "@fmmenchi/nx-theme-generator:validate",
  "options": { "themes": ["apps/web/src/themes/acme.css"] }
}
```

For each file it parses the `--fm-color-*` declarations, resolves any `var(--fm-palette-…)` they
point at — against the file's own declarations first and the installed `@fmmenchi/tokens`
underneath, the way a browser sees it — and runs `validateTheme()`.

**The rules travel with this plugin; the values stay with you.** `validateTheme` is a static
import of `@fmmenchi/theme`, bundled in — it used to be a dynamic import of an
`@fmmenchi/tokens/validate` subpath resolved from your workspace, which cost two escape hatches
and a failure mode where the target refused to run. Your `@fmmenchi/tokens` is still what supplies
the palette, because that is a stylesheet and yours is the one your app paints with.

A theme passes only if it is:

- **complete** — every color role assigned, no unknown roles;
- **parsable** — every value is a real color;
- **inside the sRGB gamut** — out-of-gamut values render differently per browser and falsify
  contrast math;
- **accessible** — WCAG contrast on every pairing the design system uses (text 4.5:1, focus
  ring/invalid 3:1; `-disabled` pairs exempt).

Failure output reports the exact numbers — fix the value, don't lower the bar:

```
✗ apps/web/src/themes/acme.css is NOT an allowed theme:
  primary × primary-foreground: 3.91 < 4.5
  missing color role "ring"
```

## What it follows when you upgrade

- **The values are yours.** Bases, ramp and roles are read from the installed `@fmmenchi/tokens` each
  time, and the file header records which version.
- **The rules are the plugin's.** The list of roles and the contrast pairs are bundled. If a tokens
  upgrade adds a role, upgrade the plugin too.

## Troubleshooting

- **`Could not resolve @fmmenchi/tokens from the workspace root`** — the package is installed in a
  sub-package of your monorepo rather than hoisted. Pass the path explicitly:
  `--tokensPath=<path to @fmmenchi/tokens>/src/styles/vars.css` (generator) or set `tokensPath`
  in the target options (executor).
- **A pair fails after editing** — move the value's _lightness_ (keep the hue, scale the chroma)
  until the reported ratio passes; that preserves the colour identity while restoring contrast.

---

- **Scope / type:** `plugins` / `plugin`
- **Workspace:** part of [shared-platform](../../../README.md) — released independently to GitHub Packages.
- **Agent entrypoint:** [AGENTS.md](./AGENTS.md).
