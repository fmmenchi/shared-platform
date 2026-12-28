/** Where a role points: at a rung, or at a rung seen through some alpha. */
export interface RungPointer {
  /** `--fm-palette-primary-700`. */
  readonly token: string;
  /** Present for the one spelling that is not a plain `var()` — `scrim`. */
  readonly alpha?: string;
}

const PLAIN = /^var\((--fm-palette-[a-z]+-\d+)\)$/;
const WITH_ALPHA =
  /^oklch\(\s*from\s+var\((--fm-palette-[a-z]+-\d+)\)\s+l\s+c\s+h\s*\/\s*([0-9.]+)\s*\)$/;

/**
 * `undefined` for a colour stated outright, which is legitimate — a hand-written preset
 * does it — and which a menu must not silently turn into a pointer.
 */
export function readPointer(declaration: string): RungPointer | undefined {
  const plain = PLAIN.exec(declaration);
  if (plain) return { token: plain[1] as string };

  const seenThrough = WITH_ALPHA.exec(declaration);
  return seenThrough
    ? { token: seenThrough[1] as string, alpha: seenThrough[2] }
    : undefined;
}

/**
 * A name for a colour drawn from a BASE rather than a rung: the base itself, or a colour
 * written off it, as a dark theme writes the picked one. `undefined` for anything else.
 */
export function drawnFromBase(declaration: string): string | undefined {
  const family = /--fm-palette-([a-z]+)-base\b/.exec(declaration)?.[1];
  if (family === undefined) return undefined;
  return declaration === `var(--fm-palette-${family}-base)`
    ? `your ${family}`
    : `from your ${family}`;
}

export function writePointer({ token, alpha }: RungPointer): string {
  return alpha === undefined
    ? `var(${token})`
    : `oklch(from var(${token}) l c h / ${alpha})`;
}
