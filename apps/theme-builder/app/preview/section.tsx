import { Heading } from '@fmmenchi/ui/heading';
import { Separator } from '@fmmenchi/ui/separator';
import type { ReactNode } from 'react';

import { Note } from '../components/prose';
import { Stack } from '../components/stack';

/**
 * One group's worth of components, titled the way step three titles it.
 *
 * `h3`, because the rail's own heading is the `h2` — see `shell/preview-rail.tsx`.
 */
export function Section({
  title,
  note,
  children,
}: {
  readonly title: string;
  readonly note: string;
  readonly children: ReactNode;
}) {
  return (
    <Stack as="section" gap="s">
      <Heading level={3}>{title}</Heading>
      <Note>{note}</Note>
      <Stack>{children}</Stack>
      <Separator />
    </Stack>
  );
}
