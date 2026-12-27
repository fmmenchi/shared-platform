import { PALETTE_FAMILIES } from '@fmmenchi/theme';

import { useBases } from '../../../shared/state/bases-store';
import { useRamp } from '../../../shared/state/ramp-store';
import { useRoleOverrides } from '../../../shared/state/role-overrides';
import { shapeOf } from '../../../shared/logic/theme/ramp-shape';
import { SIMPLE_FAMILIES } from './simple-families';

/**
 * What was changed in the expert mode and THIS PAGE DOES NOT SHOW. It is still in the
 * theme, so a page that kept quiet would hand over something it never mentioned.
 */
export function useExpertChanges() {
  const { bases, reference, darkFollowsLight, startFrom } = useBases();
  const { reference: ramps, shapes, setShape } = useRamp();
  const light = useRoleOverrides('light');
  const dark = useRoleOverrides('dark');

  const shipped = { light: shapeOf(ramps.light), dark: shapeOf(ramps.dark) };
  const shown: readonly string[] = SIMPLE_FAMILIES;

  const changes = [
    PALETTE_FAMILIES.some(
      (family) =>
        !shown.includes(family) && bases[family] !== reference[family],
    ) && 'other brand colours',
    !darkFollowsLight && 'the dark colours',
    (shapes.light.darkEnd !== shipped.light.darkEnd ||
      shapes.dark.darkEnd !== shipped.dark.darkEnd) &&
      'the darkest rung',
    light.count + dark.count > 0 && 'where some roles point',
  ].filter((change): change is string => change !== false);

  /** Drop all of it and keep the colours this page asks for. */
  const discard = () => {
    const kept = SIMPLE_FAMILIES.map((family) => [family, bases[family]]);
    startFrom({ ...reference, ...Object.fromEntries(kept) });
    setShape('light', shipped.light);
    setShape('dark', shipped.dark);
    light.reset();
    dark.reset();
  };

  return { changes, discard };
}
