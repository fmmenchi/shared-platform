import type { ReactNode } from 'react';

/** A paragraph at a measure somebody can read. */
export function Prose({ children }: { readonly children: ReactNode }) {
  return <p style={{ maxWidth: 'var(--fm-size-prose)' }}>{children}</p>;
}

/** Small print — a description, or a refusal. */
export function Note({
  id,
  children,
}: {
  readonly id?: string;
  readonly children: ReactNode;
}) {
  return (
    <p
      id={id}
      style={{
        margin: 0,
        maxWidth: 'var(--fm-size-prose)',
        fontSize: 'var(--fm-text-sm)',
        lineHeight: 'var(--fm-leading-sm)',
        color: 'var(--fm-color-muted-foreground)',
      }}
    >
      {children}
    </p>
  );
}
