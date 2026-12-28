# ADR 0032 — Tokens have a primitive layer, derived with relative colour

- **Status:** accepted (2026-08-29), consolidated 2026-12-28; takes a waiver under
  [ADR-0017](./0017-browser-platform-target.md)
- **Deciders:** Fabio Menchicchi

## Context

Every role held a literal colour. The dark theme was a second full set of numbers with no stated rule, a
rebrand meant eight edits per family, and two roles with the same value were a coincidence nobody had
written down.

## Decision

### 1. Three levels

1. **Bases:** one `--fm-palette-<family>-base` per family, and a neutral ramp written by hand.
2. **Palette:** the rungs of each family, derived in CSS from its base:
   `oklch(from var(--fm-palette-primary-base) calc(l - 0.13) calc(c * 0.8698) h)`.
3. **Roles:** each points at a rung. Components use only these.

The dark preset overrides the bases and points the roles elsewhere.

### 2. One curve for every family

Coefficients per family would only move the hand-kept numbers. The neutrals stay explicit, because
surfaces need finer steps than one base can give.

### 3. The palette is for whoever writes a theme

Components never read it. A brand preset does, so the scale is complete rather than cut down to what we
use.

### 4. A role may leave the ramp, with a comment saying why

Otherwise the pressure goes into bending the scale for one case. `scrim` and the shadows already do. The
fills of actions do too: they take the brand's own colour
([ADR-0033](./0033-theme-builder-gui.md) §7).

### 5. The gates check the resolved value

A resolver expands `var()` and relative colour in Node, so completeness, gamut and contrast are checked on
the final colour in both themes. When a pair fails, the role moves to another rung.

## Rejected

- **Computing the ramp into literals.** The CSS would state its output again, not its rule. It is still the
  way back if the waiver has to go.
- **A static fallback before each derived value.** It needs a generator, or it becomes a second source of
  truth.
- **Chroma kept per family.** That is the table of coefficients this removes.

## Consequences

- **Relative colour does not degrade:** where it is missing, components lose their colour. It reaches
  Widely around January 2027.
- **Some CSS tools do not parse it.** `postcss-calc` warns and leaves it alone. A consumer with an
  aggressive minifier should check its output.
