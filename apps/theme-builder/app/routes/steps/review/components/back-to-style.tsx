import { Button } from '@fmmenchi/ui/button';
import { Link } from 'react-router';

import { useStepLink } from '../../../../shared/logic/url/use-step-link';

export function BackToStyle() {
  const stepLink = useStepLink();
  return (
    <Button as={Link} to={stepLink('style')} variant="secondary">
      Back to the style
    </Button>
  );
}
