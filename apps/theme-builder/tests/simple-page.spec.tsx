import { completeTheme } from '@fmmenchi/theme';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { formatHex } from 'culori';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Simple from '../app/routes/simple/route';
import { modeOf, useModeLink } from '../app/shared/logic/url/mode';
import { readDeclarations } from '../app/shared/logic/theme/declarations.server';
import { useBases } from '../app/shared/state/bases-store';
import { hydrateDeclarations } from '../app/shared/state/declarations';
import { useBuiltTheme } from '../app/shared/state/use-built-theme';
import { useRamp } from '../app/shared/state/ramp-store';
import { useRoleOverrides } from '../app/shared/state/role-overrides';
import { WizardStores } from '../app/shared/state/wizard-stores';
import { UiAdapters } from '../app/shell/ui-adapters';
import { REFERENCE_BASES } from './reference';

/**
 * THE SIMPLE MODE IS THE EXPERT ONE WITH THE DEFAULTS FILLED IN (ADR-0033 §2): the same
 * stores, so nothing is lost by changing mode and nothing in the theme goes unmentioned.
 */
const serialized = readDeclarations();

interface Stores {
  bases: ReturnType<typeof useBases>;
  ramp: ReturnType<typeof useRamp>;
  dark: ReturnType<typeof useRoleOverrides>;
  built: ReturnType<typeof useBuiltTheme>;
}

/** The page over the wizard's own stores, which a test may change as the steps do. */
function openPage(): () => Stores {
  const seen: { current: Stores | null } = { current: null };

  function Probe() {
    seen.current = {
      bases: useBases(),
      ramp: useRamp(),
      dark: useRoleOverrides('dark'),
      built: useBuiltTheme(),
    };
    return null;
  }

  render(
    <MemoryRouter initialEntries={['/simple']}>
      <UiAdapters>
        <WizardStores declarations={serialized}>
          <Simple />
          <Probe />
        </WizardStores>
      </UiAdapters>
    </MemoryRouter>,
  );

  return () => {
    if (!seen.current) throw new Error('The probe never rendered.');
    return seen.current;
  };
}

const pick = (family: string, colour: string) =>
  fireEvent.change(screen.getByLabelText(family), {
    target: { value: colour },
  });
const discardButton = () =>
  screen.queryByRole('button', { name: 'Discard the expert changes' });

describe('the simple page', () => {
  let stores: () => Stores;
  afterEach(() => vi.restoreAllMocks());

  beforeEach(() => {
    stores = openPage();
  });

  it('opens on a theme that passes, with nothing to explain yet', () => {
    expect(screen.getByText('Both themes pass.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(discardButton()).toBeNull();
  });

  it('shows the fills `--primary` reports, in both themes', () => {
    pick('primary', '#ff5a5f');

    const completed = completeTheme(hydrateDeclarations(serialized), {
      primary: '#ff5a5f',
    });
    const rendered = (scheme: 'light' | 'dark') => {
      const fill = completed[scheme].fills.find((f) => f.role === 'primary');
      return formatHex(fill?.rendered);
    };

    const cells = screen.getAllByRole('cell').map((cell) => cell.textContent);
    expect(cells).toEqual(['#ff5a5f', rendered('light'), rendered('dark')]);
  });

  it('puts white on a coral when asked, and does not call it accessible', () => {
    pick('primary', '#ff5a5f');
    fireEvent.click(screen.getByRole('radio', { name: 'Prefer white' }));

    const { themes } = stores().built;
    for (const scheme of ['light', 'dark'] as const) {
      const { declarations } = themes?.[scheme] as {
        declarations: Record<string, string>;
      };
      expect(declarations['--fm-button-text']).toBe('apca');
    }
    expect(screen.queryByText('Both themes pass.')).toBeNull();
    expect(screen.getByText(/button text follows APCA/)).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Accessible' }));
    expect(screen.getByText('Both themes pass.')).toBeTruthy();
  });

  it('hands over the corners somebody chose, the same in both themes', () => {
    const corner = (scheme: 'light' | 'dark') =>
      stores().built.themes?.[scheme].declarations['--fm-radius-md'];
    expect([corner('light'), corner('dark')]).toEqual(['0.375rem', '0.375rem']);

    fireEvent.click(screen.getByRole('radio', { name: 'Soft' }));

    expect([corner('light'), corner('dark')]).toEqual(['0.75rem', '0.75rem']);
    expect(discardButton()).toBeNull();
  });

  it('hands over the fonts by name, and says nothing of one left alone', () => {
    const font = (scheme: 'light' | 'dark', which: string) =>
      stores().built.themes?.[scheme].declarations[`--fm-font-${which}`];
    expect(font('light', 'sans')).toBeUndefined();

    fireEvent.change(screen.getByLabelText('Text font'), {
      target: { value: 'Inter' },
    });

    for (const scheme of ['light', 'dark'] as const) {
      expect(font(scheme, 'sans')).toMatch(/^'Inter', ui-sans-serif/);
      expect(font(scheme, 'heading')).toBe('var(--fm-font-sans)');
    }
  });

  it('says what the app has to install for a font from the list', () => {
    expect(screen.queryByText(/npm install/)).toBeNull();

    fireEvent.change(screen.getByLabelText('Text font'), {
      target: { value: 'Inter' },
    });

    expect(screen.getByText(/npm install @fontsource\/inter/)).toBeTruthy();
  });

  it('goes back to the system font from the list', () => {
    // jsdom lays nothing out, and the list closes on a field that takes no room.
    vi.spyOn(Element.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    const field = screen.getByLabelText<HTMLInputElement>('Text font');
    const choose = (name: string) => {
      fireEvent.click(field);
      // By its text: jsdom shows no popover, so its rows have no accessible name.
      fireEvent.mouseDown(
        screen.getByText(name, { selector: '[role=option] *' }),
      );
    };

    choose('Inter');
    expect(field.value).toBe('Inter');

    choose('System font');
    expect(field.value).toBe('System font');
    expect(screen.queryByText(/npm install/)).toBeNull();
  });

  it('hands over nothing while a font is not one name', () => {
    fireEvent.change(screen.getByLabelText('Heading font'), {
      target: { value: 'Inter, Arial' },
    });

    expect(
      screen.getByText('Write one font name, such as Inter.'),
    ).toBeTruthy();
    expect(stores().built.themes).toBeNull();
  });

  it('names what the expert mode changed, and discards only that', () => {
    pick('primary', '#ff5a5f');
    act(() => {
      const { bases, ramp, dark } = stores();
      bases.setBases({ ...bases.bases, info: '#112233' });
      bases.setDarkBases({ ...bases.darkBases, primary: '#aabbcc' });
      ramp.setShape('light', { darkEnd: 0.3 });
      dark.setOverride('primary', 'var(--fm-palette-primary-800)');
    });

    const note = discardButton()?.parentElement?.textContent;
    for (const change of [
      'other brand colours',
      'the dark colours',
      'the darkest rung',
      'where some roles point',
    ]) {
      expect(note).toContain(change);
    }

    fireEvent.click(discardButton() as HTMLElement);

    expect(discardButton()).toBeNull();
    expect(stores().bases.bases).toEqual({
      ...REFERENCE_BASES,
      primary: '#ff5a5f',
    });
    expect(stores().bases.darkFollowsLight).toBe(true);
  });
});

describe('the mode', () => {
  it('is a fact about the path', () => {
    expect(modeOf('/simple')).toBe('simple');
    expect(modeOf('/simple/')).toBe('simple');
    expect(modeOf('/steps/palette')).toBe('expert');
  });

  it('changes without closing the preview', () => {
    let seen: string[] = [];
    function Probe() {
      const link = useModeLink();
      seen = [link('simple'), link('expert')];
      return null;
    }
    render(
      <MemoryRouter initialEntries={['/simple?preview=1&scheme=dark']}>
        <Probe />
      </MemoryRouter>,
    );
    expect(seen).toEqual([
      '/simple?preview=1&scheme=dark',
      '/steps/colours?preview=1&scheme=dark',
    ]);
  });
});
