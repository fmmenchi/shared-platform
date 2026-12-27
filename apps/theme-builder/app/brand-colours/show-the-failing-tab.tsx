import { useRhfErrors } from '@fmmenchi/ui-form-ports/react-hook-form';
import { useEffect } from 'react';

/**
 * SELECT THE PANEL THAT FAILED, and it exists because a tab can hide a problem.
 *
 * `TabPanel` stays mounted and goes `hidden` (the APG's own example), which is what
 * makes tabs safe around a form at all: the light fields stay registered, so
 * submitting from the dark tab still submits them. What it does NOT fix is the error
 * summary, whose whole job is to link to the field that failed — and an element
 * inside a `hidden` panel cannot take focus, so from the dark tab that link goes
 * nowhere.
 *
 * ONLY THE LIGHT SEVEN CAN PRODUCE A FIELD ERROR, because only they are fields; a
 * dark violation lands on the form with the family in its message. So "the panel that
 * failed" is always the light one, and this needs no map from field to tab.
 *
 * A COMPONENT RATHER THAN A HOOK IN THE PAGE, because `useRhfErrors` reads the form
 * context and the page renders the form — a component cannot consume a context its
 * own element declares.
 */
export function ShowTheFailingTab({
  onFieldError,
}: {
  readonly onFieldError: () => void;
}) {
  const errors = useRhfErrors();
  const failed = Object.keys(errors).length > 0;

  useEffect(() => {
    if (failed) onFieldError();
  }, [failed, onFieldError]);

  return null;
}
