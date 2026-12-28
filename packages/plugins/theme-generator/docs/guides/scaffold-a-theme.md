---
title: Make a theme
sidebar_label: Make a theme
sidebar_position: 1
---

# Make a theme

## Intent

Get a complete theme, light and dark, that fits the `@fmmenchi/tokens` you have installed. Choose a
few colours, or choose everything.

## Step 1: Run the generator

### From a few colours

```bash
pnpm nx g @fmmenchi/nx-theme-generator:theme acme --project=web --primary="#ff5a5f"
```

One colour is enough. The others (`--secondary`, `--accent`, `--negative`, `--success`, `--warning`,
`--info`) keep the installed ones unless you give them. The command prints what it arrived at:

```
Your colours, and the closest the contract allows:
  light primary: #ff5a5f → #ff5a5f
  dark  primary: #ff5a5f → #ff5a5f
```

:::info[Why the colour can change]

The text on a button has to be readable, in white or in dark. A few mid-tones allow neither, so the
generator uses the closest colour that does. In the dark theme a dark brand is also lightened until the
button shows on the page: `#1e3a8a` is.

Checkboxes, tabs and other marks are told from the page by their colour alone. With a light brand they
use a darker version of it, and in the dark theme a lighter one.

:::

### In the wizard

```bash
pnpm nx g @fmmenchi/nx-theme-generator:theme acme --project=web --gui
```

It opens in your browser on your installed tokens, with a live preview: the bases, the ends of the
ramp, and where each role points. **Install the theme** on the last step hands it back, and the
command writes it. Ctrl+C stops without writing.

If no browser opens, use the address the command prints. It works once, on this machine only.

### From a file

The wizard can also run on its own and export a file per scheme:

```bash
pnpm nx g @fmmenchi/nx-theme-generator:theme acme      --project=web --from=acme.theme.json
pnpm nx g @fmmenchi/nx-theme-generator:theme acme-dark --project=web --from=acme-dark.theme.json --scheme=dark
```

This is the way to use in a pipeline, where `--gui` has nobody to wait for. If the file was made
against another version of the tokens, the command says so.

### With your font

```bash
pnpm nx g @fmmenchi/nx-theme-generator:theme acme --project=web --primary="#635bff" --font="Inter"
```

The theme carries the **name** and keeps the system font behind it. Two things stay with your app: loading
the font, and using it for the page. The second is one import, after the tokens:

```css
@import '@fmmenchi/tokens/styles/baseline.css';
```

or `font-family: var(--fm-font-sans)` on the `body`. Without it only headings change, because every other
component takes the font of the page. `--headingFont` gives headings one of their own.

For an open-source font, [Fontsource](https://fontsource.org/) publishes the files on npm under the same name:

```bash
npm install @fontsource/inter
```

```ts
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
```

Take that package and not `@fontsource-variable/inter`, whose font is called "Inter Variable".

## Step 2: Apply it

The first two ways write `apps/web/src/themes/acme.css` and `acme-dark.css`. Import them with your
styles and set the attribute on the document root:

```html
<html data-theme="acme"></html>
```

## Step 3: Keep it valid

The theme passed validation before it was written, and the generator added a `validate-themes` target
to the project, so CI checks it again:

```bash
pnpm nx run web:validate-themes
```

If you edit the file by hand, change the values and never remove a role. A failure reports the exact
problem:

```
✗ apps/web/src/themes/acme.css is NOT an allowed theme:
  primary × primary-foreground: 3.91 < 4.5
```

Move the value's _lightness_ (keep the hue, scale the chroma) until the ratio passes.

## Related

- [Gate themes in CI](./gate-themes-in-ci) — run `validate-themes` on every push.
- [Register a hand-written theme](./register-existing-theme) — add a file you authored by hand.
- [Generators & executor reference](../reference/cli) — all arguments, options and defaults.
