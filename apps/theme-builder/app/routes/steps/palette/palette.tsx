import { Button } from '@fmmenchi/ui/button';
import { Heading } from '@fmmenchi/ui/heading';
import { Link } from 'react-router';

import { Cluster } from '../../../components/layout/cluster';
import { Prose } from '../../../components/layout/prose';
import { Stack } from '../../../components/layout/stack';
import { DarkEndControl } from './dark-end-control';
import { PaletteTable } from './palette-table';
import { useBases } from '../../../state/bases-store';
import { useEditingScheme } from '../../../state/editing-scheme';
import { shapeOf } from '../../../state/ramp-shape';
import { useRamp } from '../../../state/ramp-store';
import { useThemedDeclarations } from '../../../state/role-overrides';
import { useStepLink } from '../../../state/use-step-link';

/**
 * STEP TWO — the ramps those colours produce, for the theme being edited.
 *
 * EVERYTHING ON THE PAGE IS ABOUT ONE THEME — its ramp, its palette, its refusals — so
 * "which control applies to what" is not a question. Earlier shapes put a view toggle
 * beside controls that applied to light only, which answered with layout something that
 * is really about scope.
 *
 * AND DARK GETS A RAMP CONTROL. The argument for leaving it out was that dark's two
 * ends "have no role pointing at them" — true of the 25 and the 1500 themselves, and
 * beside the point: moving the end RE-SPACES every rung between it and the 100, and
 * `-subtle` in dark points at the 1400.
 */
export default function Palette() {
  const [scheme] = useEditingScheme();
  const stepLink = useStepLink();
  const stores = useBases();
  const { reference, ramps } = useRamp();
  // THE RE-POINTED ones: an override is a changed declaration, so a person who walked
  // back from step three must be probed against what they actually have.
  const declared = useThemedDeclarations(scheme);

  const bases = scheme === 'dark' ? stores.darkBases : stores.bases;
  const shipped = shapeOf(reference[scheme]).darkEnd;

  return (
    <Stack as="section">
      <Heading level={2}>Palette</Heading>

      <Prose>
        Every rung takes its lightness from the ramp and its hue and chroma from
        your base — and clamps into sRGB holding that lightness, so a vivid
        brand loses saturation rather than drifting lighter or darker than the
        rung it belongs to. Both themes are exported; the fourteen colours
        behind them are on step one.
      </Prose>

      <DarkEndControl scheme={scheme} bases={bases} declared={declared}>
        {scheme === 'light' ? (
          <>
            Eleven rungs, evenly 0.08 apart below the 100 and compressing above
            it. The design system ships {shipped.toFixed(2)} at the bottom,
            which is what the harshest of 144 test brands needs — your own
            colours may allow more.
          </>
        ) : (
          <>
            Seventeen rungs, evenly 0.05 apart below the 100 — half
            light&rsquo;s step, because these bases sit at lightness 0.75 and
            the scale has to cover ground in both directions from there. Its
            pale end is a TEXT colour rather than a wash.
          </>
        )}
      </DarkEndControl>

      <PaletteTable bases={bases} ramp={ramps[scheme]} shipped={shipped} />

      <Cluster>
        <Button as={Link} to={stepLink('brand-colours')}>
          Back to the colours
        </Button>
        <Button as={Link} to={stepLink('roles')}>
          Point the roles
        </Button>
      </Cluster>
    </Stack>
  );
}
