# ADR 0033 — The theme generator

- **Status:** accepted (2026-12-28), corners added the same day
- **Date:** 2026-08-30, last revised 2026-12-28
- **Deciders:** Fabio Menchicchi

> **The one ADR for the theme generator.** A new decision about it is written here, not in a new
> number. That is an exception to the [index](./README.md)'s rule, asked for by the owner. Earlier
> versions are in this file's git history. The code cites the section numbers, so they do not move.

## Context and problem statement

Somebody building an app on this design system makes a theme **compatible** with the
`@fmmenchi/tokens` they have installed: **simply**, by choosing a few colours, or **as an expert**,
choosing bases, the ramp's ends and where each role points.

| project                        | what it is                                                                |
| ------------------------------ | ------------------------------------------------------------------------- |
| `@fmmenchi/theme`              | the engine: role contract, palette, theme, validation. Private, no values |
| `@fmmenchi/tokens`             | the stylesheets. `vars.css` is the reference theme                        |
| `@fmmenchi/nx-theme-generator` | the generator and the CI gate, with the engine and the wizard inside      |
| `apps/theme-builder`           | the wizard. Private                                                       |

## Decision

### 1 · One way into a workspace, three ways to say what you want

`@fmmenchi/nx-theme-generator:theme` is the **only** thing that writes a theme into a workspace. It
takes `--primary` and friends, `--gui` (the wizard) or `--from` (a file the wizard exported). All
three become the same complete declarations, are validated, then written and wired to
`validate-themes`.

With no flag it asks for one colour, and without a terminal it fails naming the three. It writes light
and dark together; `--scheme` narrows it to one.

### 2 · Simple is expert with the defaults filled in

There is one data model. The levels differ in how much of it a person is asked for, and everything
else comes from the reference theme **they have installed**. Dark bases are derived from the light ones.

The generator uses the picked colour where the contract allows it, otherwise the closest one it does,
and **says which colour it arrived at** (§7).

### 3 · The wizard has two hosts

It needs somewhere to read the reference and somewhere to deliver the result, and that is a port,
`ThemeHost`, with two adapters:

|               | hosted by the generator (`--gui`) | standalone                         |
| ------------- | --------------------------------- | ---------------------------------- |
| reference     | the installed tokens              | the tokens it was built with       |
| result        | written by the generator          | a file for `--from`                |
| compatibility | validated on what is installed    | stated in the file, checked on use |

Its preview mounts the **real components**: one written by hand would hide the defects it exists to
show. Each step is a page with its own route.

### 4 · `--gui`: the generator serves the wizard and waits

The wizard is a static build inside the plugin. The generator serves it on `127.0.0.1`, on a random
port, and refuses a request without a one-time token, so no other page can write into the workspace. A
theme that does not validate is sent back with its violations. `--dry-run` writes nothing, a run without
a terminal fails naming `--from`, and Ctrl+C stops the server.

### 5 · Compatible means: with what is installed

The plugin declares `@fmmenchi/tokens` as a peer, from the version whose roles it bundles. A theme file
states the version it was made against, and `--from` says when it differs. Validation is what decides.

### 6 · The ramp is computed, and stated once

A palette and a theme are two functions: how a rung comes to exist, and which rung a role points at.

A rung states its **lightness absolutely**, so a pair that clears its floor for one brand clears it for
every brand. The generator therefore computes the rungs and never leaves them to the browser: a theme
that only changed the base failed on 139 of 144 test brands. The reference ramp is read from the
installed stylesheet and restated nowhere.

### 7 · A fill is the colour you picked, a state is a mark

A yellow brand used to get a brown button, `#ffd400` as `#776100`, and in dark a blue one got a pale one:
the same brand read as two.

1. **An action is painted with the fill, a state with the mark.** `primary`, `secondary` and `accent`
   have a `-mark` and a `-mark-foreground`, which makes 90 roles. What says _selected_, _on_, _current_
   or _how far_ uses the mark, because its colour is all that tells it from the page: it owes 3:1 to the
   surfaces it sits on. `Button`, `Badge` and `Tag` use the fill, which carries its own label.
   `destructive` is a fill too.
2. **A fill may be the base itself**, not only a rung: the pale rungs are washes, and the closest one to
   that yellow is a beige.
3. **The picked colour wins over the colour of its text.** White where white is legible, the page's dark
   ink where it is not. White on a coral is 3.1:1, so `#ff5a5f` keeps its colour and gets dark text.
   Where neither is legible the fill has to move, and white is tried first.
4. **States move away from the text**: darker under white, lighter under dark, and darker again for a
   fill too close to white, lighter for one too close to black. The validator asks that hover and active are distinct and move the same way.
5. **No floor is lowered unless the theme asks for it** (§10): 4.5:1 for text, 3:1 for marks and the focus ring, and |Lc| 45 in APCA. Both
   formulas are asked because neither is enough: WCAG 2 is what the law and the checkers read, and it
   overstates dark pairs, which APCA does not. The themes shipped here also meet |Lc| 60, the body-text
   guideline, and a generated mark takes the closest rung that does.
6. **Dark follows the same rule.** The fill is the colour picked for light, not the lighter base dark derives
   for its marks and links. It owes 3:1 to the card as well, because a navy on a dark page has no hue to
   be seen by: `#1e3a8a` is lightened until it does.
7. **A link takes the rung closest to the brand** among those that read on every surface, and its hover the
   next one. It used to take the button's fixed rung, at 8:1, where a coral came out burgundy.
8. **There is no fallback.** A theme without the marks is refused like any incomplete one.

Measured on 360 colours, changing only `primary` and validating the whole light theme: none refused, and
the fill is the picked colour below lightness 0.60 and above 0.65. In between, neither white nor dark text
is legible on most colours, and the fill moves by about 0.03 in OKLab.
In dark, on 756 colours for each of the four actions: none refused, the fill is the picked colour above
lightness 0.70, and below 0.50 it is lightened until it shows on the card.
`apps/theme-builder/tests/simple-mode.spec.ts` holds them.

### 8 · A theme carries its corners, and they are one choice

Two brands with different colours and the same shape still looked like one product. So a theme also
states the four `--fm-radius-*`, chosen as `sharp`, `medium` or `soft`: none, the installed values, or
double. `--radius` and the wizard ask it the same way.

- **A factor on the installed values**, so the engine holds no number and the proportions stay as drawn.
- **One choice for light and dark.** Both files state it, so each is complete alone.
- **Pills stay pills, and a native checkbox stays the browser's.** They say what the control is.
- **No free value**: four numbers can be set by hand in the file.

### 9 · A theme names its fonts, and only the ones somebody chose

`--font` and `--headingFont`, or two menus in the wizard, state `--fm-font-sans` and `--fm-font-heading`.

- **A name, not a file.** The app loads the font. The installed stack stays behind it for when it has not.
- **Nothing when nobody chose**, unlike the corners: an app often sets its own font at `:root`, and a theme
  that restated the installed one would undo it.
- **The page has to use it.** Components inherit the page's font, and only headings name the token. The
  optional `baseline.css` sets it, and the generator says so. Measured on 296 stories: with it, all text follows.
- **The wizard's menu lists fonts an app can install**: fifteen open-source families, each a Fontsource
  package on npm. The preview reads the same files from jsDelivr, only once somebody opens the menu or
  picks one. Any other name can still be typed.
- **One name, checked as a name.** Whether the font exists is the app's to know.

### 10 · Whether button text follows WCAG or APCA is the brand's choice

By WCAG 2 white on a coral is 3.1:1 and refused; by APCA it reads better than dark text. Radix keeps white
there and many brands ship it. So a theme may ask for it: `--buttonText=apca`, or _Prefer white_ in the wizard.

- **WCAG is the default.** The other one is below AA, and the generator, the wizard and the file's own header say so.
- **Only the text on the four actions**, at rest and in their states. Links, statuses, marks and surfaces keep every floor.
- **White while APCA gives |Lc| 40**, Radix's threshold, and dark text below it: a yellow keeps dark text either way.
- **The theme states it**, as `--fm-button-text: apca`, so the generator, `--from` and CI judge one file by one
  rule. A theme that says nothing is held to WCAG.
- **An accessibility checker will report it**, and it is right to: this is not a way to pass one.

## Alternatives considered

- **A solver that searches for where each role points.** The role map is read from the reference: there
  is nothing to solve.
- **Letting only the text go dark** (§7). No colour improves, because `primary` was also the mark and
  owed 3:1 to the page.
- **One mark for all three families.** The current page is `accent` and a pressed toggle `secondary`: it
  would repaint them in the reference theme.
- **Darkening a coral until white passes** (§7). It reads better by APCA, and it is `#da3642`: not the
  colour somebody picked.

## Consequences

- Coral gets dark text: with white it is 3.1:1, a pair brands often ship and this contract refuses unless asked (§10).
- A light fill stands out from the page by hue and not by contrast. Its label and focus ring still do.
- A yellow brand shows two yellows, a bright one on actions and a dark one on states. In dark a blue one
  shows two blues, the lighter on states.
- In dark a button under white text darkens on hover, towards the page: below 3:1 for our own.
- The status colours are also text on the page, so a light `warning` still darkens.
- A change to the wizard alone releases the plugin, which carries it.

## Not decided

1. Whether the preview's `@fmmenchi/ui` is tied to the person's by a peer range.
2. Where the standalone wizard lives, and whether it also offers the CSS for download.
