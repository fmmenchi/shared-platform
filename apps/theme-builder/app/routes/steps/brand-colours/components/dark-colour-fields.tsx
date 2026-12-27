import { Button } from '@fmmenchi/ui/button';
import { ColorPicker } from '@fmmenchi/ui/color-picker';
import { Field } from '@fmmenchi/ui/field';
import { FieldsetContent } from '@fmmenchi/ui/fieldset-content';

import { Note } from '../../../../shared/components/layout/prose';
import { Stack } from '../../../../shared/components/layout/stack';
import { FAMILIES } from '../../../../shared/logic/theme/bases';
import { useBases } from '../../../../shared/state/bases-store';

/**
 * THE DARK SEVEN ARE NOT FORM FIELDS. `FormColorPicker` omits `onChange` and `value`
 * on purpose — winning them at a call site severs the binding rather than overriding
 * it — and its own docs say what to do when you need them: compose the control and
 * bind it yourself. The "re-derive" button only means anything against LIVE values,
 * so that set is store-backed and the schema checks it as a closed-over value.
 */
export function DarkColourFields() {
  const { darkBases, setDarkBases, deriveFromLight, darkFollowsLight } =
    useBases();

  return (
    <Stack gap="s">
      <FieldsetContent orientation="horizontal" className="theme-builder-bases">
        {FAMILIES.map((family) => (
          <Field key={family} label={family}>
            <ColorPicker
              value={darkBases[family]}
              onChange={(event) =>
                setDarkBases({
                  ...darkBases,
                  [family]: event.currentTarget.value,
                })
              }
            />
          </Field>
        ))}
      </FieldsetContent>

      <Note>
        {darkFollowsLight ? (
          <>
            These <strong>follow the light seven</strong> — same hue, restated
            at lightness 0.75, keeping each one&rsquo;s share of the chroma sRGB
            allows there. Change a light colour and they move with it. Edit one
            here and they stop following, because a brand with a real dark
            palette has colours of its own.
          </>
        ) : (
          <>
            These are <strong>yours</strong> and no longer follow the light
            seven, so changing a light colour will not move them. Re-deriving
            puts them back to the suggestion and starts them following again.
          </>
        )}
      </Note>

      {/* IN THIS PANEL because it is about these colours, and DISABLED WHILE
            THEY FOLLOW: re-deriving what is already the derivation changes
            nothing, and the sentence above says so.

            It was enabled unconditionally for one commit, and why is worth
            keeping. The light seven were committed on submit while the dark
            seven were live, so a light edit left the store untouched, the dark
            seven correctly unchanged and this button correctly disabled — while
            the screen plainly showed new light colours and stale dark ones.
            Reported as "bloccato anche quando modifico i light". Enabling it
            papered over the asymmetry; `SyncColoursToStore` removed the asymmetry, so
            the store IS what the person is looking at, and a disabled state is
            honest again. */}
      <Button
        type="button"
        variant="secondary"
        onClick={deriveFromLight}
        disabled={darkFollowsLight}
        style={{ justifySelf: 'start' }}
      >
        Re-derive from the light seven
      </Button>
    </Stack>
  );
}
