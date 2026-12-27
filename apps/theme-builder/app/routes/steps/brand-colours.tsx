import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@fmmenchi/ui/button';
import { FormErrorSummary } from '@fmmenchi/ui/form-error-summary';
import { Heading } from '@fmmenchi/ui/heading';
import { Separator } from '@fmmenchi/ui/separator';
import { RhfForm } from '@fmmenchi/ui-form-ports/react-hook-form';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';

import { BackToReference } from '../../brand-colours/back-to-reference';
import type { BasesValues } from '../../brand-colours/bases-shape';
import { makeBasesSchema } from '../../brand-colours/bases.schema';
import { DarkBases } from '../../brand-colours/dark-bases';
import { LightBases } from '../../brand-colours/light-bases';
import { LiveBases } from '../../brand-colours/live-bases';
import { ShowTheFailingTab } from '../../brand-colours/show-the-failing-tab';
import { Cluster } from '../../components/cluster';
import { Prose } from '../../components/prose';
import { Stack } from '../../components/stack';
import { useBases } from '../../wizard/bases-store';
import { useDeclarations } from '../../wizard/declarations';
import { useEditingScheme } from '../../wizard/editing-scheme';
import { useStepLink } from '../../wizard/use-step-link';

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
 * show one at all. `LiveBases` writes the form's values to the store as they change;
 * the set check above still decides whether you may LEAVE. See `live-bases.tsx` for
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
        // NO WRITE HERE: the values are already in the store, because `LiveBases`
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
        <ShowTheFailingTab onFieldError={() => setScheme('light')} />
        <LiveBases />

        {scheme === 'light' ? <LightBases /> : <DarkBases />}

        <Separator />

        <Cluster>
          <Button type="submit">Check and continue</Button>
          {/* Resets the FORM as well as the store — see `back-to-reference.tsx` for the
              state the old two-write version left the wizard in. */}
          <BackToReference>
            {(onClick) => (
              <Button type="button" variant="ghost" onClick={onClick}>
                Back to the reference colours
              </Button>
            )}
          </BackToReference>
        </Cluster>
      </RhfForm>
    </Stack>
  );
}
