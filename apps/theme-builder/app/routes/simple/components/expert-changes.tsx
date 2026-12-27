import { Alert } from '@fmmenchi/ui/alert';
import { Button } from '@fmmenchi/ui/button';

import { useExpertChanges } from '../logic/use-expert-changes';

/** Says what the expert mode changed and this page does not show, and undoes it. */
export function ExpertChanges() {
  const { changes, discard } = useExpertChanges();
  if (changes.length === 0) return null;

  return (
    <Alert variant="info">
      <p style={{ marginBlockEnd: 'var(--fm-space-stack-s)' }}>
        Your theme also has changes from the expert mode: {changes.join(', ')}.
        They stay unless you discard them.
      </p>
      <Button type="button" variant="secondary" size="sm" onClick={discard}>
        Discard the expert changes
      </Button>
    </Alert>
  );
}
