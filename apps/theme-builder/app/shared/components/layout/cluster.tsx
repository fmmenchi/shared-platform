import type { CSSProperties, ReactNode } from 'react';

/** Spelled out, because `tests/tokens-exist.spec.ts` reads literals, not templates. */
const GAP = {
  s: 'var(--fm-space-inline-s)',
  m: 'var(--fm-space-inline-m)',
} as const;

/** Things side by side, wrapping when they run out of room. */
export function Cluster({
  align = 'center',
  gap = 's',
  justify,
  children,
}: {
  readonly align?: CSSProperties['alignItems'];
  readonly gap?: keyof typeof GAP;
  readonly justify?: CSSProperties['justifyContent'];
  readonly children: ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: GAP[gap],
        alignItems: align,
        justifyContent: justify,
      }}
    >
      {children}
    </div>
  );
}
