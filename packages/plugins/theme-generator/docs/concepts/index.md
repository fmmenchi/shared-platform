---
title: Concepts
sidebar_label: 🏗 Concepts
sidebar_position: 3
---

# Core Concepts

Understand the philosophy and the internal mechanics behind `@fmmenchi/nx-theme-generator`.

---

## 💡 The Philosophy

A **theme** is a complete assignment of every color role of `@fmmenchi/tokens`, declared under a
`[data-theme='<name>']` selector. Writing one by hand invites two failure modes, and the plugin
exists to remove both.

### 1. Completeness over convenience

Miss a role and the components that consume it render unstyled — silently, because CSS has no
"undefined variable" error. The `theme` generator writes **every** role at once, so a fresh theme is
complete by construction. The editing rule is one line:
change the values, never remove a role.

### 2. Accessibility is a gate, not a guideline

A theme's colors are not free — the design system guarantees contrast on a fixed set of role
pairings (text on its background, a focus ring on the surface, an invalid signal on a field). The
`validate-themes` target enforces those pairings on every CI run and reports the **exact ratio** it
measured, so a regression is a build failure with a number attached, not a design review comment.

### 3. Compatible with what you have installed

Every default — the seven bases, the ramp, where each role points — is read from the
`@fmmenchi/tokens` in your workspace. Give one colour and the rest is yours already. The **rules**,
the list of roles and the contrast pairs, travel with the plugin instead, which is why
`@fmmenchi/tokens` is a peer dependency.

### 4. Simple is expert with the defaults filled in

There is one kind of theme. `--primary` fills in what you did not choose, the wizard lets you choose
it, and both end as the same complete declarations: bases, a ramp under each, and roles pointing at
the ramp. So a theme made from one colour can still be edited one base at a time.

---

## 🏗 How it works inside

The plugin is three cooperating pieces — two generators and one executor — that share a single
target name (`validate-themes`).

### The composition

1. **`theme` generator.** Takes a few colours, the wizard's answer (`--gui`) or a file (`--from`),
   completes them from the installed tokens, validates, and only then writes
   `<projectRoot>/<directory>/<name>.css` and `<name>-dark.css`. Unless `--skipValidation` is set, it
   then **calls the `validation` generator**. The file header records the tokens version.

2. **`validation` generator (the wiring).** Adds — or updates — the `validate-themes` target on the
   project, pointing it at the `@fmmenchi/nx-theme-generator:validate` executor and registering the
   theme CSS paths in its `options.themes`. It is **idempotent**: re-running merges the new paths
   with the existing list, dedupes, and sorts, so registering the same theme twice is a no-op.

3. **`validate` executor (the gate).** For each registered file it parses the `--fm-color-*`
   declarations into a role map, resolves what they point at, and runs `validateTheme()`. It prints
   `✓ <path> — allowed theme` per passing file and, for a failing one, `✗ <path> is NOT an allowed
theme:` followed by one line per violation. Any violation fails the target.

### What `validateTheme` checks

`validateTheme` is the one judge: the generator, the wizard and the executor all ask it. It returns one violation per problem across four checks:

- **Completeness** — every color role is assigned, and no unknown role is present.
- **Parsability** — every value is a real, parsable color once its `var()` references are resolved.
- **sRGB gamut** — every value is sRGB-displayable; out-of-gamut colors render differently per
  browser and falsify the contrast math, so they are rejected.
- **WCAG contrast** — every _declared pair_ meets its minimum ratio: `4.5:1` for text pairings,
  `3:1` for non-text pairings (the focus ring on its surface, the invalid signal on a field, tinted
  alert borders). `-disabled` pairings are exempt per the WCAG 1.4.3 exception.

### What `--gui` runs

A small server on your own machine: it serves the wizard, gives it your installed tokens and waits
for one answer. It listens on `127.0.0.1` only, and accepts a theme only from the page it opened. The
wizard never touches your files; the generator writes them, so `--dry-run` works here too.
