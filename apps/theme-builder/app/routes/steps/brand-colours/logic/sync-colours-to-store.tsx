import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';

import { useBases } from '../../../../state/stores/bases-store';
import { parseBasesShape, type BasesValues } from './colours-shape';

/**
 * THE LIGHT SEVEN REACH THE STORE AS THEY CHANGE — the fix step one was half of.
 *
 * Step one was half committed and half live: the light seven were form fields written
 * to the store by "Check and continue", the dark seven were store-backed and moved as
 * you typed. Two things followed from that, both watched happening. The dark seven
 * could not follow a light edit until you continued, which made "Re-derive from the
 * light seven" look broken — it was disabled against a store the person was not
 * looking at. And the preview rail, whose whole purpose is showing a choice as you
 * make it, could not show a light edit at all until the step was submitted.
 *
 * So the form's values go into the store on every change, and the SET validation
 * keeps gating the advance: the resolver still runs on submit and still refuses to
 * move a person to step two on seven colours that cannot make a readable theme. The
 * objection on record — "a store that accepted one colour at a time would invite
 * writing an unchecked value into it" — was about those set-level checks, and they
 * are exactly where they were. What is checked here is the SHAPE, which is the one
 * thing a live write could get wrong and a colour input cannot produce wrong.
 *
 * A SUBSCRIPTION, NOT A RENDER-TIME `useWatch` FED INTO AN EFFECT. `watch(callback)`
 * is react-hook-form's own event stream — it fires on each change, with the whole
 * set — so the store is written from the event and no state is set in reaction to a
 * render. It also means the fourteen pickers cost no re-render of this component,
 * which renders nothing.
 *
 * A COMPONENT RATHER THAN A HOOK IN THE PAGE, for the reason `ShowLightOnError` is:
 * `useFormContext` reads the form's context, and the page renders the form — a
 * component cannot consume a context its own element declares.
 */
export function SyncColoursToStore() {
  const { watch } = useFormContext<BasesValues>();
  const { setBases } = useBases();

  useEffect(() => {
    const subscription = watch((values) => {
      const parsed = parseBasesShape(values);
      if (parsed.success) setBases(parsed.data);
    });
    return () => subscription.unsubscribe();
  }, [watch, setBases]);

  return null;
}
