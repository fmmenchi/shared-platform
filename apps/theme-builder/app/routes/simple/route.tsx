import { Heading } from '@fmmenchi/ui/heading';

import { RadiusChoice } from '../../shared/components/choices/radius-choice';
import { HandOver } from '../../shared/components/hand-over/hand-over';
import { VerdictAlert } from '../../shared/components/hand-over/verdict-alert';
import { Prose } from '../../shared/components/layout/prose';
import { Stack } from '../../shared/components/layout/stack';
import { useBuiltTheme } from '../../shared/state/use-built-theme';
import { ColourChoices } from './components/colour-choices';
import { ExpertChanges } from './components/expert-changes';
import { RenderedColours } from './components/rendered-colours';

/**
 * THE SIMPLE MODE — pick a colour and the corners, take a theme. The same stores and the same ending as
 * the expert steps, so it is `--primary` with a preview rather than a second generator.
 */
export default function Simple() {
  const built = useBuiltTheme();

  return (
    <Stack gap="l" style={{ padding: 'var(--fm-space-inset-l)' }}>
      <Heading level={1}>Build a theme</Heading>
      <Prose>
        Pick your brand colour and take a light and a dark theme. Secondary and
        accent are optional: left alone, they stay the design system’s.
      </Prose>
      <ColourChoices />
      <RenderedColours />
      <RadiusChoice />
      <ExpertChanges />
      <VerdictAlert {...built} />
      <HandOver themes={built.themes} />
    </Stack>
  );
}
