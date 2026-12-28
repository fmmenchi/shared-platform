import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@fmmenchi/ui/button';
import { FormErrorSummary } from '@fmmenchi/ui/form-error-summary';
import { Heading } from '@fmmenchi/ui/heading';
import { Separator } from '@fmmenchi/ui/separator';
import { RhfForm } from '@fmmenchi/ui-form-ports/react-hook-form';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';

import { ResetColoursButton } from './components/reset-colours-button';
import type { BasesValues } from './logic/colours-shape';
import { makeBasesSchema } from './logic/colours.schema';
import { DarkColourFields } from './components/dark-colour-fields';
import { LightColourFields } from './components/light-colour-fields';
import { SyncColoursToStore } from './logic/sync-colours-to-store';
import { ShowLightOnError } from './logic/show-light-on-error';
import { RadiusChoice } from '../../../shared/components/choices/radius-choice';
import { Cluster } from '../../../shared/components/layout/cluster';
import { Prose } from '../../../shared/components/layout/prose';
import { Stack } from '../../../shared/components/layout/stack';
import { useBases } from '../../../shared/state/bases-store';
import { useDeclarations } from '../../../shared/state/declarations';
import { useEditingScheme } from '../../../shared/logic/url/editing-scheme';
import { useStepLink } from '../../../shared/logic/url/use-step-link';

/**
 * STEP ONE — the fourteen colours a brand hands over, one theme at a time.
 *
 * FOURTEEN, AND THEY USED TO BE SEVEN HERE AND SEVEN ON STEP TWO. The dark set had
 * been put beside the palette it produces, and the reason was bad: it kept this
 * step's schema from having to grow. A person then answered "what are your brand
 * colours" in two places, the second on a step named after something else.
 *
 * ONE THEME AT A TIME, chosen by the wizard's switch: the two schemes are the same
 * question asked twice, and as two stacked fieldsets they were a pile that two small
 * legends had to hold apart.
 *
 * THEY FAIL AS A SET, which is why this is a form and not fourteen controls: a base
 * whose ramp cannot carry its own button label is not a fact about one field, and it
 * cannot be checked as you type. So it is checked on submit, and BOTH themes are
 * generated and validated then, each against its own alias map and its own ramp.
 *
 * BUT THE STORE SEES EVERY EDIT. The light seven used to reach it on submit only, and
 * that left the step half committed and half live: the dark seven — store-backed —
 * could not follow a light edit until you continued, and the preview rail could not
 * show one at all. `SyncColoursToStore` writes the form's values to the store as they change;
 * the set check above still decides whether you may LEAVE. See `sync-colours-to-store.tsx` for
 * why the objection to a live store was about the check that stayed.
 */
export default function BrandColours() {
  const stepLink = useStepLink();
  const navigate = useNavigate();
  const { bases, darkBases } = useBases();
  const [scheme, setScheme] = useEditingScheme();

  // The schema needs the contracts the layout route read, so it is built here rather
  // than at module scope. Memoised on them and on the dark bases, so the resolver
  // identity is stable and the form does not re-register its fields on every render.
  const declared = useDeclarations();
  const darkDeclared = useDeclarations('dark');
  const schema = useMemo(
    () => makeBasesSchema(declared, darkDeclared, darkBases),
    [declared, darkDeclared, darkBases],
  );

  return (
    <Stack as="section">
      <Heading level={2}>Brand colours</Heading>

      <Prose>
        Seven per theme, one per family. Each one becomes a whole ramp on the
        next step. The greys are not here: they are stated by the design system,
        because no single base can span white to near-black and still resolve
        the pale end.
      </Prose>

      <RhfForm<BasesValues>
        options={{ defaultValues: bases, resolver: zodResolver(schema) }}
        // NO WRITE HERE: the values are already in the store, because `SyncColoursToStore`
        // put them there as they changed. Getting this far means the resolver passed
        // the set, so all that is left of "check and continue" is the continue.
        //
        // `stepPath` AND NOT A LITERAL. This line said `/palette` and survived the
        // move of every step under `/steps/`, so submitting went to a 404 — and the
        // walk-the-routes check did not see it, because it visited pages and never
        // submitted a form.
        onSubmit={() => void navigate(stepLink('palette'))}
        style={{ display: 'grid', gap: 'var(--fm-space-stack-l)' }}
      >
        {/* FIRST, and it is where a person lands after a failed submit: a list of
            what went wrong, each item a link to the field — and paired with the
            switch below, because a link to a field not on the page focuses nothing. */}
        <FormErrorSummary labelFor={(name) => name} />
        <ShowLightOnError onFieldError={() => setScheme('light')} />
        <SyncColoursToStore />

        {scheme === 'light' ? <LightColourFields /> : <DarkColourFields />}

        {/* Not a field of this form: it goes straight to its store, and no set of
            colours can make it wrong. */}
        <RadiusChoice />

        <Separator />

        <Cluster>
          <Button type="submit">Check and continue</Button>
          <ResetColoursButton />
        </Cluster>
      </RhfForm>
    </Stack>
  );
}
