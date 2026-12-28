import { Button } from '@fmmenchi/ui/button';
import { Link } from 'react-router';

import { useStepLink } from '../../../../shared/logic/url/use-step-link';

export function BackToShape() {
  const stepLink = useStepLink();
  return (
    <Button as={Link} to={stepLink('shape')} variant="secondary">
      Back to the shape
    </Button>
  );
}
