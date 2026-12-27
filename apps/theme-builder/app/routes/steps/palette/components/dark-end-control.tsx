import type { Bases } from '@fmmenchi/theme';
import { Fieldset } from '@fmmenchi/ui/fieldset';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';
import { FieldsetLegend } from '@fmmenchi/ui/fieldset-legend';
import { SegmentedControl } from '@fmmenchi/ui/segmented-control';
import { SegmentedControlItem } from '@fmmenchi/ui/segmented-control-item';
import { useMemo, type ReactNode } from 'react';

import { Note } from '../../../../shared/components/layout/prose';
import { Stack } from '../../../../shared/components/layout/stack';
import type { Scheme } from '../../../../shared/state/declarations';
import {
  DARK_END_CHOICES,
  reshapeRamp,
} from '../../../../shared/logic/theme/ramp-shape';
import { useRamp } from '../../../../shared/state/ramp-store';
import { probeShape } from '../logic/ramp-probe';
import { useDeclarationsUnder } from '../logic/use-declarations-under';

/** Where one theme's ramp ends, offering only what the contract allows these bases. */
export function DarkEndControl({
  scheme,
  bases,
  children,
}: {
  readonly scheme: Scheme;
  readonly bases: Bases;
  /** What this scale is, in prose. */
  readonly children: ReactNode;
}) {
  const { reference, shapes, setShape } = useRamp();
  const ramp = reference[scheme];
  const declarationsUnder = useDeclarationsUnder(scheme);

  // ONE PROBE PER OPTION, memoised on the bases. Each option is built and then put
  // through the real validator for THIS theme's alias map, so an option that would
  // produce a theme the contract refuses is disabled with the reason — the control
  // cannot hand a person a theme that fails on step four, and it does not guess.
  //
  // Not cheap: three themes per panel, eighty-four roles each, every palette
  // bisected into sRGB. Paid once per change of bases rather than once per click.
  const options = useMemo(
    () =>
      DARK_END_CHOICES[scheme].map((darkEnd) => {
        const shaped = reshapeRamp(ramp, { darkEnd });
        return {
          darkEnd,
          id: `${scheme}-end-${darkEnd}`,
          ...probeShape(declarationsUnder(shaped), bases, shaped),
        };
      }),
    [scheme, declarationsUnder, bases, ramp],
  );

  return (
    <Fieldset>
      <FieldsetLegend>The darkest rung</FieldsetLegend>
      <FieldsetContent>
        {/* `justify-items: start` because the track is `inline-flex` and a grid
            item STRETCHES by default — without it the segments spread across the
            whole column and read as a toolbar rather than as a choice. */}
        <Stack gap="s" style={{ justifyItems: 'start' }}>
          <SegmentedControl
            name={`${scheme}-dark-end`}
            value={String(shapes[scheme].darkEnd)}
            onValueChange={(next) =>
              setShape(scheme, { darkEnd: Number(next) })
            }
          >
            {options.map(({ darkEnd, id, allowed }) => (
              <SegmentedControlItem
                key={darkEnd}
                value={String(darkEnd)}
                disabled={!allowed}
                // THE REASON IS ASSOCIATED WITH THE INPUT rather than merely
                // printed near it: a disabled segment says nothing on its own, and
                // "why is this greyed out" is the question the control has to
                // answer.
                aria-describedby={allowed ? undefined : id}
              >
                {darkEnd.toFixed(2)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>

          <Note>{children}</Note>

          {options
            .filter(({ allowed }) => !allowed)
            .map(({ darkEnd, id, reason }) => (
              <Note key={darkEnd} id={id}>
                <strong>{darkEnd.toFixed(2)}</strong> is not available for your{' '}
                {scheme} colours: {reason}
              </Note>
            ))}
        </Stack>
      </FieldsetContent>
    </Fieldset>
  );
}
