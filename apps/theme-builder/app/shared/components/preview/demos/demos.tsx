import { Badge } from '@fmmenchi/ui/badge';
import type { ReactNode } from 'react';

import { ActionDemo, NeutralDemo, StatusDemo } from './families';
import { FormControlsDemo } from './form-controls';
import { Row } from './row';
import { SurfacesDemo } from './surfaces';

/**
 * KEYED BY THE GROUP'S TITLE, so a group with no entry renders the fallback rather
 * than vanishing. `Badge` has no `secondary` and no `error` variant, so those two
 * families show what they have — which is the honest thing for a page whose job is
 * showing what the theme does to real components.
 */
const DEMOS: Readonly<Record<string, ReactNode>> = {
  primary: <ActionDemo variant="primary" badge="primary" />,
  secondary: <ActionDemo variant="secondary" />,
  accent: <ActionDemo variant="accent" badge="accent" />,
  destructive: <ActionDemo variant="destructive" badge="destructive" />,
  success: <StatusDemo variant="success" badge="success" />,
  warning: <StatusDemo variant="warning" badge="warning" />,
  info: <StatusDemo variant="info" badge="info" />,
  error: <StatusDemo variant="error" />,
  neutral: <NeutralDemo />,
  'surfaces, text & focus': <SurfacesDemo />,
  'form controls': <FormControlsDemo />,
};

/**
 * The components one group of roles paints.
 *
 * A GROUP WITH NONE IS SHOWN RATHER THAN SKIPPED. A section that quietly disappears is
 * how a family gets added to the contract and never previewed — the gap has to be
 * visible on the page that exists to make gaps visible.
 */
export function Demo({ group }: { readonly group: string }) {
  return (
    DEMOS[group] ?? (
      <Row>
        <Badge variant="neutral" emphasis="soft">
          no component exercises “{group}” yet
        </Badge>
      </Row>
    )
  );
}
