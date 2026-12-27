import { Alert } from '@fmmenchi/ui/alert';
import { Badge } from '@fmmenchi/ui/badge';
import { Button } from '@fmmenchi/ui/button';
import type { ComponentProps } from 'react';

import { Row } from './row';

type BadgeVariant = ComponentProps<typeof Badge>['variant'];

/** One family's chips, loud and quiet. */
function Badges({ variant }: { readonly variant: BadgeVariant }) {
  return (
    <>
      <Badge variant={variant} emphasis="solid">
        solid
      </Badge>
      <Badge variant={variant} emphasis="soft">
        soft
      </Badge>
    </>
  );
}

/** An action family: the thing you press, plus its quiet version. */
export function ActionDemo({
  variant,
  badge,
}: {
  readonly variant: 'primary' | 'secondary' | 'accent' | 'destructive';
  readonly badge?: BadgeVariant;
}) {
  return (
    <Row>
      <Button variant={variant}>Confirm</Button>
      <Button variant={variant} disabled>
        Disabled
      </Button>
      {badge && <Badges variant={badge} />}
    </Row>
  );
}

/** A status family: the thing you read, on its wash, inside its border. */
export function StatusDemo({
  variant,
  badge,
}: {
  readonly variant: 'success' | 'warning' | 'info' | 'error';
  readonly badge?: BadgeVariant;
}) {
  return (
    <Row>
      <Alert variant={variant} style={{ flexBasis: '100%' }}>
        {/^[aeiou]/.test(variant) ? 'An' : 'A'} {variant} message, on its own
        wash and inside its own border.
      </Alert>
      {badge && <Badges variant={badge} />}
    </Row>
  );
}

export function NeutralDemo() {
  return (
    <Row>
      <Button variant="ghost">Ghost</Button>
      <Button variant="ghost" disabled>
        Disabled
      </Button>
      <Badges variant="neutral" />
    </Row>
  );
}
