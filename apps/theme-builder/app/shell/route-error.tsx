import { Alert } from '@fmmenchi/ui/alert';
import { Heading } from '@fmmenchi/ui/heading';
import { isRouteErrorResponse, Link } from 'react-router';

import { Stack } from '../shared/components/layout/stack';

function describe(error: unknown): { title: string; detail: string } {
  if (isRouteErrorResponse(error) && error.status === 404) {
    return { title: 'No such page', detail: 'This address is not a step.' };
  }
  return {
    title: 'The theme builder stopped',
    detail: error instanceof Error ? error.message : 'Something went wrong.',
  };
}

/**
 * What a person sees when a loader or a render throws.
 *
 * ON ITS OWN, outside the shell: the shell reads the stores, and the stores are what a
 * failed loader leaves without data.
 */
export function RouteError({ error }: { readonly error: unknown }) {
  const { title, detail } = describe(error);

  return (
    <main style={{ padding: 'var(--fm-space-inset-l)' }}>
      <Stack>
        <Heading level={1}>{title}</Heading>
        <Alert variant="error">{detail}</Alert>
        <p>
          {/* `reloadDocument`, because whatever threw is still in memory. */}
          <Link reloadDocument to="/">
            Start from the first step
          </Link>
        </p>
      </Stack>
    </main>
  );
}
