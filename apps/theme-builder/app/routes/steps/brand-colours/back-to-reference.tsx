import type { ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';

import { useBases } from '../../../state/bases-store';
import type { BasesValues } from './bases-shape';

/**
 * BACK TO THE REFERENCE COLOURS, on the form and the store together.
 *
 * It was a button that wrote the reference seven into the store and left the form
 * where it was — so the page showed the colours a person had typed while the store
 * held the design system's, and nothing on screen said which was real. Now that the
 * store follows the form, the two would have disagreed until the next edit, so the
 * form is reset too, through the library's own `reset`.
 *
 * And it uses the STORE's reset rather than two writes. The two writes were
 * `setBases(REFERENCE_BASES)` and `setDarkBases(REFERENCE_DARK_BASES)`, and the second
 * is a hand edit as far as the store can tell: it stopped the dark seven from
 * following, so "back to the reference" left the wizard in the one state the reference
 * never has. `reset()` puts the follow back, which `bases-store.spec.tsx` asserts.
 *
 * A RENDER PROP rather than a button of its own, so the page keeps deciding what the
 * control looks like and where it sits; this only knows what clicking it means.
 */
export function BackToReference({
  children,
}: {
  readonly children: (onClick: () => void) => ReactNode;
}) {
  const form = useFormContext<BasesValues>();
  const { reference, reset } = useBases();

  return children(() => {
    form.reset(reference);
    reset();
  });
}
