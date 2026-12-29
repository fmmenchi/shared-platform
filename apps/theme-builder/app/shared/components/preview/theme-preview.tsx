import {
  fontDeclarations,
  generateTheme,
  isFontName,
  RADIUS_TOKENS,
  type Theme,
} from '@fmmenchi/theme';
import { Alert } from '@fmmenchi/ui/alert';
import { useMemo } from 'react';

import { Stack } from '../layout/stack';
import { ROLE_GROUPS } from '../../logic/theme/role-groups';
import { useBases } from '../../state/bases-store';
import { useEditingScheme } from '../../logic/url/editing-scheme';
import { useFonts } from '../../state/fonts-store';
import { useRamp } from '../../state/ramp-store';
import { useThemedDeclarations } from '../../state/role-overrides';
import { Demo } from './demos/demos';
import { WEIGHTS } from '../../logic/theme/font-catalogue';
import { FontFiles } from './font-files';
import { Section } from './section';
import { ThemeScope } from './theme-scope';

/**
 * THE DESIGN SYSTEM UNDER THE THEME BEING BUILT — the whole of it, in the rail.
 *
 * It is a component rather than a page because the preview's job is FEEDBACK: the
 * question it answers is "what does this colour do", and whoever is asking is
 * mid-choice, looking at the control they just moved. A page took that control away
 * at the moment the answer arrived. So it is a `SidePanel` beside the step, and
 * ADR-0021 is the boundary that made that possible: a non-modal surface, so the
 * step's controls keep working behind it.
 *
 * IT WAS ALSO A `/preview` ROUTE at full width, for reading all eleven sections, and
 * that is gone: nothing linked to it once the rail existed, and the rail is wide
 * enough now to give an Alert its own line. With one host the `sectionLevel` prop it
 * took went too — the outline below is fixed at the level under the rail's `h2`, and
 * a card inside a section takes the next one down.
 *
 * IT RENDERS NO HEADING OF ITS OWN — the rail names itself, "Your theme", and that
 * heading is what labels the region — and it brings no padding, because `SidePanel`
 * insets itself.
 *
 * THE CONTROLS STAY OUTSIDE THE SCOPE. They are chrome: a theme whose contrast fails
 * must not take down the toggle that would switch away from it. That is what makes
 * the panel safe beside the step — see `theme-scope.tsx`, and
 * `tests/theme-scope.spec.tsx` for the assertion.
 */
export function ThemePreview() {
  const { bases, darkBases } = useBases();
  const { ramps } = useRamp();
  const { fonts } = useFonts();
  const [scheme] = useEditingScheme();
  // THE RE-POINTED ones, so step three's choices show here as they are made.
  const declared = useThemedDeclarations(scheme);
  const draft = scheme === 'dark' ? darkBases : bases;

  const { theme, error } = useMemo(() => {
    try {
      return {
        theme: generateTheme(declared, draft, ramps[scheme]),
        error: null,
      };
    } catch (cause) {
      // A hole the build steps report in detail. The preview says so and renders on
      // the reference theme rather than showing a page of black.
      return { theme: null as Theme | null, error: (cause as Error).message };
    }
  }, [scheme, declared, draft, ramps]);

  const corners = Object.fromEntries(
    RADIUS_TOKENS.map((token) => `--fm-radius-${token}`).map((name) => [
      name,
      declared.get(name),
    ]),
  );

  // A name half typed is the field's to refuse; the preview waits for a whole one.
  const lettering = fontDeclarations(
    declared,
    Object.fromEntries(
      Object.entries(fonts).filter(([, name]) => isFontName(name)),
    ),
  );

  return (
    // NO PADDING HERE, because the host already has an opinion about it: a page
    // insets its content and `SidePanel` insets itself. Two of them was two of them.
    <Stack gap="l">
      <FontFiles fonts={[...new Set(Object.values(fonts))]} weights={WEIGHTS} />
      {error !== null && (
        <Alert variant="error">
          These bases do not make a {scheme} theme, so this is the reference
          one. {error}
        </Alert>
      )}

      {/* THE SCOPE PAINTS ITS OWN BACKGROUND, because `--fm-color-background` is a
          role like any other and the page behind it is the wizard's. Without this the
          dark theme's components would sit on the light chrome and every surface pair
          would be judged against the wrong ground. */}
      <ThemeScope
        theme={theme}
        scheme={scheme}
        style={{
          ...corners,
          ...lettering,
          // The page's own is already settled above this, so the scope asks again.
          fontFamily: 'var(--fm-font-sans)',
          display: 'grid',
          gap: 'var(--fm-space-stack-l)',
          padding: 'var(--fm-space-inset-l)',
          borderRadius: 'var(--fm-radius-lg)',
          background: 'var(--fm-color-background)',
          color: 'var(--fm-color-foreground)',
        }}
      >
        {ROLE_GROUPS.map((group) => (
          <Section key={group.title} title={group.title} note={group.note}>
            <Demo group={group.title} />
          </Section>
        ))}
      </ThemeScope>
    </Stack>
  );
}
