import { Button } from '@fmmenchi/ui/button';
import { Link } from 'react-router';

import { useStepLink } from '../../../../shared/logic/url/use-step-link';

export function BackToRoles() {
  const stepLink = useStepLink();
  return (
    <Button as={Link} to={stepLink('roles')} variant="secondary">
      Back to the roles
    </Button>
  );
}
