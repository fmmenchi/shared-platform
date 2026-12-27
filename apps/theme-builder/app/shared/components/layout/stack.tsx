import type { CSSProperties, ReactNode } from 'react';

/** Spelled out, because `tests/tokens-exist.spec.ts` reads literals, not templates. */
const GAP = {
  s: 'var(--fm-space-stack-s)',
  m: 'var(--fm-space-stack-m)',
  l: 'var(--fm-space-stack-l)',
} as const;

/** Things one under the other, on the theme's own vertical rhythm. */
export function Stack({
  as: Element = 'div',
  gap = 'm',
  style,
  children,
}: {
  readonly as?: 'div' | 'section';
  readonly gap?: keyof typeof GAP;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}) {
  return (
    <Element style={{ display: 'grid', gap: GAP[gap], ...style }}>
      {children}
    </Element>
  );
}
