import { Alert } from '@fmmenchi/ui/alert';

import { useButtonText } from '../../state/button-text-store';
import type { BuiltTheme } from '../../state/use-built-theme';

/** What the validator says about the real theme, before anybody is asked to take it. */
export function VerdictAlert({ error, problems }: BuiltTheme) {
  const { buttonText } = useButtonText();

  if (error !== null) {
    return (
      <Alert variant="error">There is no theme to take yet. {error}</Alert>
    );
  }

  if (problems.length > 0) {
    return (
      <Alert variant="error">
        <p>
          {problems.length} problem{problems.length === 1 ? '' : 's'} in the
          generated theme. The generator refuses to write a theme that does not
          pass, so these have to be fixed first.
        </p>
        {/* THE SCHEME IS SHOWN, and it has to be: the two themes are validated
            together, and `-subtle` failing in dark means a different rung from
            `-subtle` failing in light. */}
        <ul>
          {problems.slice(0, 8).map(({ scheme, message }) => (
            <li key={`${scheme}: ${message}`}>
              <strong>{scheme}</strong> — {message}
            </li>
          ))}
        </ul>
      </Alert>
    );
  }

  if (buttonText === 'apca') {
    return (
      <Alert variant="warning">
        <strong>Both themes pass, except that button text follows APCA.</strong>{' '}
        It can be below WCAG AA. Everything else has enough contrast, in light
        and in dark.
      </Alert>
    );
  }

  return (
    <Alert variant="success">
      <strong>Both themes pass.</strong> Text and controls have enough contrast,
      in light and in dark.
    </Alert>
  );
}
