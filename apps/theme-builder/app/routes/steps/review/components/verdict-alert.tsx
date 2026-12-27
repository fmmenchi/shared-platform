import { Alert } from '@fmmenchi/ui/alert';

import type { BuiltTheme } from '../logic/use-built-theme';

/** What the validator says about the real theme, before anybody is asked to take it. */
export function VerdictAlert({ error, problems }: BuiltTheme) {
  if (error !== null) {
    return (
      <Alert variant="error">These bases do not make a theme. {error}</Alert>
    );
  }

  if (problems.length > 0) {
    return (
      <Alert variant="error">
        <p>
          {problems.length} problem{problems.length === 1 ? '' : 's'} in the
          generated theme. The generator refuses to write a theme that does not
          pass, so these have to be fixed on the earlier steps first.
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

  return (
    <Alert variant="success">
      <strong>Both themes pass.</strong> Every colour role is assigned in each,
      and every declared contrast pair clears its floor — measured with{' '}
      <code>validateTheme</code>, the same function CI runs and the generator
      runs before it writes.
    </Alert>
  );
}
