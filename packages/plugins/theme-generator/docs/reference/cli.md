---
title: Generators & executor
sidebar_label: CLI
sidebar_position: 1
---

# Generators & executor reference

Every generator and executor in `@fmmenchi/nx-theme-generator`, with its real arguments, options and
defaults.

---

## Generators

### `theme`

Writes complete `[data-theme]` presets — every color role, and the corner radii — to
`<projectRoot>/<directory>/<name>.css` and `<name>-dark.css`, then (unless `--skipValidation`) calls
the `validation` generator to wire the `validate-themes` target.

**Three ways to say what you want, one way to write it.** Use one of them:

- **colours** — `--primary` and any of the other six; the rest comes from the installed tokens. The
  fill uses the closest colour the contrast contract allows, and the command prints it.
- **`--gui`** — opens the wizard and writes the theme it hands back.
- **`--from=<file.json>`** — installs one theme the wizard exported.

With none of them it asks for the primary colour. All are validated before anything is written.

`--from` reads the file's `tokensVersion`, to say when yours differs, and its `declarations` object — a flat map of `--fm-*` custom property to
value, at **whatever layer**:

```json
{
  "tokensVersion": "0.0.44",
  "declarations": {
    "--fm-palette-primary-base": "#635BFF",
    "--fm-palette-primary-700": "oklch(from var(--fm-palette-primary-base) calc(l - 0.14) calc(c * 0.96) h)",
    "--fm-color-primary": "var(--fm-palette-primary-700)"
  },
  "source": { "pinned": ["ring"] }
}
```

That is deliberate, and it is what keeps a consumer's theme the same KIND of thing as the reference
one. The reference theme is three layers — a base, a ramp derived from it, a role pointing at a rung
— so changing a base recomputes everything under it. A handoff carrying only the finished colours
would be a photograph of that: the same pixels, with nothing left to recompute from. Taking
declarations also means a builder can ship a theme with one rung nudged by hand or a role
re-pointed, because those are declarations too and nothing here has to recognise them.

Every other key — `source` above, or whatever a builder keeps in order to reopen its own form — is
carried by the file and ignored. Unknown keys are not an error: that is what lets a builder change
how it records its own state without this generator having to agree.

**Usage**

```bash
pnpm nx g @fmmenchi/nx-theme-generator:theme <name> --project=<project> [options]
```

#### Arguments

| Argument | Type     | Description                                                                                |
| :------- | :------- | :----------------------------------------------------------------------------------------- |
| `name`   | `string` | **Required.** Theme name — becomes the `data-theme` value. Must match `^[a-z][a-z0-9-]*$`. |

#### Options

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

:::tip[Interactive prompts]

`name` and `project` are prompted for when omitted (`What is the theme name (data-theme value)?` / `Which project owns
the theme?`), and
`primary` is asked for when you gave no colours, `--gui` or `--from`. Without a terminal the command fails instead
and says what to pass.

:::

---

### `validation`

Adds (or updates) a `validate-themes` target on a project, pointing it at the `validate` executor
and registering the given theme CSS paths in its options. Called automatically by `theme`; use it
directly to register hand-written theme files. Idempotent — re-running merges and dedupes the theme
list (the stored list is deduplicated and sorted).

**Usage**

```bash
pnpm nx g @fmmenchi/nx-theme-generator:validation <project> [options]
```

#### Arguments

| Argument  | Type     | Description                                     |
| :-------- | :------- | :---------------------------------------------- |
| `project` | `string` | **Required.** The project that owns the themes. |

#### Options

| Option     | Type       | Default | Description                                     |
| :--------- | :--------- | :------ | :---------------------------------------------- |
| `--themes` | `string[]` | `[]`    | Workspace-relative theme CSS paths to register. |

---

## Executors

### `validate`

Validates one or more `[data-theme]` CSS files. For each it parses the declarations, resolves what
they point at — the file first, the installed `@fmmenchi/tokens` underneath — and runs
`validateTheme()`, bundled into this plugin. The target fails if
any file has a violation; it prints `✓ <path> — allowed theme` per passing file and
`✗ <path> is NOT an allowed theme:` with one line per violation otherwise.

**Usage**

```bash
pnpm nx run <project>:validate-themes
```

The `validate-themes` target is the one wired by the `theme` / `validation` generators:

```jsonc
"validate-themes": {
  "executor": "@fmmenchi/nx-theme-generator:validate",
  "options": {
    "themes": ["apps/web/src/themes/acme.css"]
  }
}
```

#### Options

| Option   | Type       | Default      | Description                                                  |
| :------- | :--------- | :----------- | :----------------------------------------------------------- |
| `themes` | `string[]` | **Required** | Workspace-relative paths of the theme CSS files to validate. |

#### What `validateTheme` checks

Each file must be:

- **complete** — every color role assigned, no unknown roles (`missing color role` /
  `unknown color role`);
- **parsable** — every value is a real color once its `var()` references are resolved (`is not a parsable color`);
- **inside the sRGB gamut** — no out-of-gamut values (`is outside the sRGB gamut`);
- **accessible** — WCAG contrast on every declared pair: `4.5:1` for text pairings, `3:1` for
  non-text pairings (focus ring, invalid signal, tinted alert borders). `-disabled` pairings are
  exempt. Failures report the measured ratio, e.g. `primary × primary-foreground: 3.91 < 4.5`.

---

## Build target

The plugin's own `build` target bundles it with Vite and copies the wizard into `dist/app`; it is workspace tooling, not part of
the plugin's public generator/executor surface.
