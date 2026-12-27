# ADR 0033 — The theme generator: one way into a workspace, and an app with two hosts

- **Status:** accepted (2026-12-27)
- **Date:** 2026-08-30, rewritten and accepted 2026-12-27
- **Deciders:** Fabio Menchicchi

> **Why rewritten rather than superseded.** This ADR was still proposed when it was rewritten, and
> the [index](./README.md) lets a proposed ADR be updated. Its first version (1090 lines, in the git
> history of this file) described a system that was not built; superseding it would have added a
> number whose only content was "the previous one was wrong". The points the code cites from it
> still hold and are restated below, so every `ADR-0033` reference still lands on what it meant.

## Context and problem statement

**The goal:** somebody building an app on this design system makes a theme that is **compatible**
with the `@fmmenchi/tokens` they have installed — **simply**, by choosing a few colours, or **as an
expert**, choosing bases, the ramp's ends and where each role points.

Four projects do the work today:

| project                        | scope / state                | what it is                                                                                      |
| ------------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `@fmmenchi/theme`              | shared, private, source-only | the engine: role contract, `generatePalette`, `generateTheme`, `validateTheme`, `emitTheme`     |
| `@fmmenchi/tokens`             | client, published            | the stylesheets; `vars.css` is the reference theme                                              |
| `@fmmenchi/nx-theme-generator` | plugins, published           | `:theme` (scaffold, or `--from=<file>`), `:validation`, the `validate` executor; engine bundled |
| `apps/theme-builder`           | app, private                 | the four-step wizard; exports the file `--from` reads                                           |

The first version of this ADR and the code had drifted apart:

| the first version said                                       | what exists                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| the app is published and runs over `npx`                     | `private: true`, no `bin`, excluded from `nx release`        |
| the generator launches it with `--gui` and passes `--tokens` | neither flag exists                                          |
| `generateTheme()` lives in `@fmmenchi/tokens`                | it lives in `@fmmenchi/theme`; tokens ships stylesheets only |
| nine steps, a `/preview` route in an iframe                  | four steps; the preview is a docked rail (ADR-0034)          |
| the role map is **solved** by a constraint search            | it is read from `vars.css`: there is nothing to solve        |

And three defects sit in what was built:

- **The reference ramp is stated three times.** `REFERENCE_RAMP` and `DARK_REFERENCE_RAMP` in the
  app, `RAMP` in `tokens/src/palette.test.ts`, and the offsets in `vars.css` — kept equal by tests,
  not by construction. (The docs' `RAMPS` in `ui/src/docs/foundations/ramps.tsx` already reads
  `vars.css`, which is the pattern the others should follow.)
- **The plugin reads the installed tokens without declaring them.** Reading the user's own
  `vars.css` is right: it is what "compatible" means. But the manifest names `@fmmenchi/tokens`
  nowhere, so nothing ties the contract bundled into the plugin to the stylesheet it reads.
- **One command, two models.** Without `--from` the generator copies the 84 role lines of the
  reference theme (the model before [ADR-0032](./0032-tokens-gain-a-primitive-layer.md)); with
  `--from` it installs bases, rungs and roles (the model after it).

## Decision

### 1 · One way into a workspace, three ways to say what you want

`@fmmenchi/nx-theme-generator:theme` is the **only** thing that writes a theme into a workspace.
It takes the intent three ways and writes it one way:

```mermaid
flowchart TD
  user((person))
  subgraph plugin["@fmmenchi/nx-theme-generator:theme"]
    primary["--primary --secondary …<br/>SIMPLE, from the CLI"]
    gui["--gui<br/>launches the app"]
    from["--from file.json<br/>EXPERT, from a file"]
    intent["partial intent → complete declarations<br/>generatePalette · generateTheme · deriveDarkBases"]
    write["ONE write path<br/>validateTheme → emitTheme → Tree → validate-themes"]
  end
  tokens["@fmmenchi/tokens, INSTALLED<br/>peerDependency"]
  ws["the workspace<br/>src/themes/acme.css + CI target"]

  user --> primary --> intent
  user --> gui -- "declarations from the app" --> intent
  user --> from --> intent
  tokens -- "the defaults: bases, ramp, roles" --> intent
  tokens -- "the contract to validate against" --> write
  intent --> write --> ws
```

```bash
nx g @fmmenchi/nx-theme-generator:theme acme --project=web --primary="#ff5a5f"     # simple
nx g @fmmenchi/nx-theme-generator:theme acme --project=web --gui                   # the app
nx g @fmmenchi/nx-theme-generator:theme acme --project=web --from=acme.theme.json  # expert
```

With no flag at all the generator asks for the one colour it needs. It asks by itself and not with
an `x-prompt`: Nx prompts for every option left out, so that would ask for a colour under `--from`
and `--gui` too. Without a terminal it fails, naming the three ways in. Nx Console renders the
generator as a form for free.

The simple mode writes **light and dark together**, as `acme` and `acme-dark`: somebody who picks
one colour expects a whole theme. `--scheme` narrows it to one.

### 2 · Simple is expert with the defaults filled in

There is **one** data model. What separates the levels is how much of it a person is asked for:

| level        | a person chooses                                          | the rest comes from                                                |
| ------------ | --------------------------------------------------------- | ------------------------------------------------------------------ |
| simple       | 1–3 colours (`primary`, optionally `secondary`, `accent`) | the installed reference's other bases; dark from `deriveDarkBases` |
| intermediate | the seven bases                                           | dark still derived                                                 |
| expert       | fourteen bases, the ramp's ends, any role re-pointed      | nothing — the wizard's steps 1–3, through `--gui` or `--from`      |

All three end as the same complete declarations, judged by the same `validateTheme`. **The
defaults are the reference theme the person has installed**, which settles that it stays in the
published `vars.css`: it is what every mode starts from.

**A legal theme is not yet the colour somebody picked, and the simple mode has to say so.** The
light theme points `primary` at the 700, which sits at lightness 0.42 whatever the brand. Measured
with the engine, changing only `primary`:

| picked           | fill at the 700, as today | closest fill the contract allows |
| ---------------- | ------------------------- | -------------------------------- |
| `#635bff` violet | `#3e2db8`                 | `#635cff` (the 500)              |
| `#0a66c2` blue   | darker than picked        | `#0061bd` (the 600)              |
| `#ff5a5f` coral  | `#94001d`, a burgundy     | `#d7323f` (the 500)              |
| `#1db954` green  | `#005e25`                 | `#007831` (the 600)              |
| `#ffd400` yellow | `#5d4c00`, a brown        | `#776100` (the 600), still brown |

So the simple mode **points the fill, its hover and its active at the legal rungs closest to the
picked colour**, instead of keeping the reference's 700/800/900. That is a search over a handful of
rungs with `validateTheme` as the judge, not the constraint solver withdrawn below. It applies to
light; a dark theme derives a base for its own lightness, so the reference's rung already is it. And it **shows
the colour it arrived at** next to the one it was given: a light yellow cannot be a fill here,
because the contract asks 3:1 between `primary` and the page, and a person should learn that from
the generator rather than from their own app.

### 3 · The app is both the generator's interface and a product of its own

The wizard does not know who hosts it. It needs two things from outside — where to read the
reference, where to deliver the result — and those are a port with two adapters:

```mermaid
flowchart LR
  subgraph app["the wizard"]
    core["steps 1–4, simple or expert"]
    port{{"ThemeHost<br/>reference() · deliver(declarations)"}}
    core --> port
  end
  subgraph a["hosted by the generator (--gui)"]
    a1["reference = the INSTALLED tokens"]
    a2["deliver = back to the generator"]
  end
  subgraph b["standalone (a static page)"]
    b1["reference = the tokens it was built with"]
    b2["deliver = download acme.theme.json<br/>stating its contract version"]
  end
  port --> a1 & a2
  port --> b1 & b2
  b2 -- "nx g :theme --from" --> gen["the generator: compare version, validate, write"]
  a2 --> gen
```

|               | hosted (`--gui`)                           | standalone                                 |
| ------------- | ------------------------------------------ | ------------------------------------------ |
| reference     | the person's installed tokens              | the tokens the app was built with          |
| result        | written by the generator                   | a file for `--from`                        |
| compatibility | guaranteed: validated on what is installed | stated in the file and checked by `--from` |

Either way the workspace is written by the generator alone (§1).

### 4 · `--gui`: the generator serves the app and waits

The app uses its server for one thing today: `root.tsx`'s loader calls `readDeclarations()`, which
reads `vars.css` and `presets/dark.css`. Everything else runs in the browser. So the generator can
be that server, and hand the app the **person's** tokens instead of ours:

```mermaid
sequenceDiagram
  actor U as person
  participant G as generator (--gui)
  participant S as local server
  participant B as browser (the wizard)
  participant T as installed tokens
  U->>G: nx g …:theme acme --project=web --gui
  G->>T: read vars.css + presets/dark.css
  G->>S: start on 127.0.0.1, random port, one-time token
  G->>B: open http://127.0.0.1:port/?t=token
  B->>S: GET /declarations
  S-->>B: the person's reference
  U->>B: colours, or bases, ramp and roles
  B->>S: POST /install {declarations} + token
  S->>G: declarations
  G->>G: validateTheme, on the installed contract
  alt valid
    G->>U: write src/themes/acme.css, wire validate-themes
    S-->>B: installed — this tab can close
  else not valid
    S-->>B: the violations, and the wizard stays open
  end
  G->>S: stop
```

What that requires, and what it must not do:

- the app is built **static** (today `ssr: true`) and shipped inside the plugin's `dist`; its
  `declarations.server.ts` becomes the generator's `/declarations`;
- the server binds to `127.0.0.1` only, on a random port, and refuses a request without the
  one-time token — no other page may write into a workspace;
- `--dry-run` writes nothing; without a TTY (CI) `--gui` fails with a message naming `--from`;
  interrupting the command stops the server.

This **withdraws** the first version's "no live round-trip". What it was protecting still holds:
the app never touches the workspace.

### 5 · Compatible means: with what is installed, and it is declared

- The plugin declares `@fmmenchi/tokens` as a **`peerDependency`**, from the version whose
  roles it bundles. A lower bound and not an exact version, because tokens releases far more often
  than its roles change.
- Every theme file states the **contract version** it was made against. `--from` compares it with
  the installed one and says when they differ. It does not refuse for that: whether the theme still
  fits is what validation answers, and the message then carries both.

### 6 · The ramp is computed, and stated once

- **The generator computes the rungs; it never leaves them to the browser.** In `vars.css` a rung
  is an offset from its base (`oklch(from var(--fm-palette-primary-base) calc(l + 0.425) …)`), and
  those offsets are written for OUR bases. A preset that declared only a new base would slide the
  whole ramp with it. Measured on the 144-brand grid of `apps/theme-builder/tests/grid.ts`, changing
  `primary` alone: **139 of 144 fail** that way, by leaving sRGB or a contrast floor; computed by
  `generatePalette`, **none** do. So every mode emits bases, rungs and roles, as `--from` already does.
- **The reference ramp has one statement: the installed stylesheet.** Everything a `Ramp` holds can
  be read back from it. Measured in both themes: each rung resolves to one lightness across the seven
  families, and from the 100 down to one share of its base's chroma, within 0.002. The 25 and the 50
  are the exception to handle: their chroma is an absolute target, equal across families, so it is
  read as a value and not as a share. `REFERENCE_RAMP`, `DARK_REFERENCE_RAMP` and the tests' `RAMP`
  then read it instead of restating it, as the docs' `RAMPS` already does.

## Still in force from the first version

The code cites these, and they stand:

- **The preview mounts the real components.** The class names are hashed CSS Modules; a preview
  written by hand is a second implementation that drifts from the first and hides exactly the
  defects it exists to show.
- **A step is a page**, with its own route: linkable, reloadable, testable without replaying the
  steps before it.
- **A palette and a theme are two functions.** How a rung comes to exist (curves, chroma, the sRGB
  boundary) and which rung a role points at (contrast) are two decisions that fail differently.
- **A rung states its lightness absolutely**, not as an offset from its base. That is what makes a
  pair that clears its floor for one brand clear it for every brand.
  `apps/theme-builder/tests/simple-mode.spec.ts` asserts it in both schemes over the 144-brand
  grid. It guarantees that a picked colour gives a legal theme. It does not guarantee that the
  theme shows that colour (§2).

## Withdrawn from the first version

- the constraint **solver** and its `DesignSystem` / `Assignment` / `Unsatisfied` vocabulary — the
  role map is read, not searched (`theme.types.ts` still mentions "the solver in ADR-0033"; that
  comment now lands here);
- `generateTheme()` in `@fmmenchi/tokens`, `culori` as a runtime dependency of tokens;
- nine steps, the `/preview` route, the iframe, the undocked window, and the regenerated-stylesheet
  update path — replaced by the docked rail of [ADR-0034](./0034-a-side-panel-is-not-a-drawer.md);
- distribution over `npx` and the `--tokens` flag — replaced by §1 and §4.

## Not decided here

1. Whether the preview's `@fmmenchi/ui` — the one bundled into the plugin, not the person's — is
   tied to theirs by a peer range, or the skew is accepted (validation is on their tokens either way).
2. **Where the standalone app lives:** a public static page, a page of the docs site, or nowhere
   yet. Publishing it is a deploy, and the owner's call.
3. Whether the standalone app also offers the **CSS** for direct download. It is convenient, and
   it is the one path that skips the generator, so its compatibility would only be stated.
4. The app's name: `theme-builder` is a third word for one subsystem. The rename to
   `apps/theme-generator` was prepared on `refactor/theme-generator-subsystem` and can be taken
   from there.

## Consequences

- **The scaffold of 84 role literals goes.** Without `--from` and without `--gui`, the generator is
  the simple mode; with no colour given it asks for one.
- **Some brands will not get their exact colour**, and the generator says which (§2). Allowing a
  light fill with dark ink would mean changing `CONTRAST_PAIRS` and the hover direction the validator
  enforces, which is a change to the contract and not to this tool.
- **The plugin grows**: React, `@fmmenchi/ui` and the app in its tarball. Measured: 303 kB packed, 1.0 MB unpacked,
  no runtime dependency added.
- **A generator that waits for a browser** is unusual for Nx. The rules in §4 keep it honest in
  `--dry-run`, in CI and under Ctrl+C; from Nx Console it works but blocks until the tab answers.
- **The copies of the ramp disappear**, and with them the tests whose job was to keep them
  equal.

## Order of work

1. **`--primary`** — the simple mode from the CLI, replacing the scaffold. It builds "partial intent
   → complete declarations", which everything after reuses, and the closest-legal-fill rule of §2.
   Together with the `peerDependency` and a dark grid test.
2. **One ramp** — read from the installed stylesheet; the copies go.
3. **`ThemeHost`** in the app, with the standalone adapter first (closest to what the app does
   now), the contract version in the exported file, and the check in `--from`.
4. **`--gui`** — the static build inside the plugin, the local server, `POST /install`.

All four were built on 2026-12-27. The tables under "Context" and the present tense of §4 and §6
describe what there was before. One difference is left between the modes: the wizard keeps `primary`
on the reference's rung until step 3 moves it, while `--primary` fits it to the picked colour (§2).
