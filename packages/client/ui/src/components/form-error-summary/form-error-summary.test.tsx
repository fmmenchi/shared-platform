import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { userEvent as browser } from 'vitest/browser';
import { FormErrorSummary } from './form-error-summary.component.js';
import { FormInput } from '../form-input/form-input.component.js';
import { UiProvider } from '../../i18n/provider.js';
import { renderUi } from '../../test/render.js';
import { expectNoA11yViolations } from '../../test/axe.js';
import type {
  UseFormErrors,
  UseFormField,
} from '../../form/form-adapter.types.js';

/** A hand-rolled "library": the point is that both levels are the app's. */
function useDemoForm() {
  const [values, setValues] = useState({ email: '', password: '' });
  const [submitted, setSubmitted] = useState(false);

  const errors: Record<string, string[]> = {};
  if (submitted) {
    if (values.email === '') errors.email = ['Email is required.'];
    if (values.password.length < 8) {
      errors.password = ['At least 8 characters.', 'Must contain a digit.'];
    }
  }

  const field: UseFormField = (name) => ({
    control: {
      name,
      onChange: (e) =>
        setValues((v) => ({
          ...v,
          [name]: (e.target as HTMLInputElement).value,
        })),
    },
    errors: errors[name],
  });
  const formErrors: UseFormErrors = () => errors;

  return { field, formErrors, errors, setSubmitted };
}

function DemoForm({ onValid = vi.fn() }: { onValid?: () => void }) {
  const { field, formErrors, errors, setSubmitted } = useDemoForm();
  return (
    <UiProvider
      adapters={{
        i18n: { locale: 'en' },
        form: { field: field, errors: formErrors },
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
          if (Object.keys(errors).length === 0) onValid();
        }}
      >
        <FormErrorSummary
          labelFor={(n) => ({ email: 'Email', password: 'Password' })[n] ?? n}
        />
        <FormInput name="email" label="Email" />
        <FormInput name="password" label="Password" />
        <button type="submit">Create account</button>
      </form>
    </UiProvider>
  );
}

describe('the form level of the adapter', () => {
  it('renders NOTHING while the form is valid', () => {
    render(<DemoForm />);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('lists every message from every field after a failed submit', async () => {
    render(<DemoForm />);
    await browser.click(screen.getByRole('button', { name: 'Create account' }));

    const summary = await screen.findByRole('region', {
      name: 'There is a problem',
    });
    const items = [...summary.querySelectorAll('li')].map((n) => n.textContent);
    // three messages across two fields — the per-field view can only ever show
    // the one you happen to be standing on.
    expect(items).toEqual([
      'Email: Email is required.',
      'Password: At least 8 characters.',
      'Password: Must contain a digit.',
    ]);
  });

  it('takes focus when it appears, so the failure is announced at once', async () => {
    render(<DemoForm />);
    await browser.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() =>
      expect(
        screen.getByRole('region', { name: 'There is a problem' }),
      ).toHaveFocus(),
    );
  });

  it('takes focus again on a second failed submit, so it is never silent', async () => {
    render(<DemoForm />);
    await browser.click(screen.getByRole('button', { name: 'Create account' }));
    const summary = await screen.findByRole('region', {
      name: 'There is a problem',
    });
    await waitFor(() => expect(summary).toHaveFocus());

    // Move away, as a user reading and then retrying would.
    const email = screen.getByRole('textbox', { name: 'Email' });
    await browser.click(email);
    expect(email).toHaveFocus();

    // Submit again with the same errors: the COUNT does not change, so nothing
    // in the rendered output does either. Told nothing, a screen-reader user
    // cannot know the form was rejected a second time.
    await browser.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(summary).toHaveFocus());
  });

  it('does NOT take focus back while the user is typing a fix', async () => {
    render(<DemoForm />);
    await browser.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('region', { name: 'There is a problem' });

    // Fixing one field drops the error count — which is not the summary
    // appearing, and must not pull focus out of the input mid-word. It did:
    // with a library that revalidates as you type, the keystrokes after the
    // field became valid went nowhere and the value silently came up short.
    const email = screen.getByRole('textbox', { name: 'Email' });
    await browser.click(email);
    await browser.type(email, 'someone@example.com');

    expect(email).toHaveFocus();
    expect(email).toHaveValue('someone@example.com');
  });

  it('each entry moves focus to its field — the whole point of the list', async () => {
    render(<DemoForm />);
    await browser.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('region');

    await browser.click(
      screen.getByRole('link', { name: /Password: At least 8/ }),
    );
    expect(screen.getByRole('textbox', { name: 'Password' })).toHaveFocus();
  });

  it('uses labelFor, because a raw field name is a database column', async () => {
    render(<DemoForm />);
    await browser.click(screen.getByRole('button', { name: 'Create account' }));
    const summary = await screen.findByRole('region');
    expect(summary.textContent).toContain('Email:');
    expect(summary.textContent).not.toContain('email:');
  });

  it('throws by name when the adapter provides no errors hook', () => {
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const field: UseFormField = (name) => ({ control: { name } });
    expect(() =>
      render(
        <UiProvider
          adapters={{ i18n: { locale: 'en' }, form: { field: field } }}
        >
          <FormErrorSummary />
        </UiProvider>,
      ),
    ).toThrow(/provides no `errors`/);
    error.mockRestore();
  });

  describe('the order of the entries', () => {
    const formWith = (errorNames: string[], fields: string[]) => {
      const errors = Object.fromEntries(errorNames.map((n) => [n, ['x']]));
      const field: UseFormField = (name) => ({ control: { name } });
      return (
        <UiProvider
          adapters={{
            i18n: { locale: 'en' },
            form: { field, errors: () => errors },
          }}
        >
          <form>
            <FormErrorSummary labelFor={(name) => name} />
            {fields.map((name) => (
              <FormInput key={name} name={name} label={name} />
            ))}
          </form>
        </UiProvider>
      );
    };
    const entries = () =>
      screen.getAllByRole('listitem').map((n) => n.textContent?.split(':')[0]);

    // Libraries sort their keys for reasons of their own: `@hookform/resolvers`
    // does it by the LENGTH of the name.
    it('is the order of the fields, whatever order the library reports', () => {
      const fields = ['email', 'password', 'tos'];
      render(formWith(['tos', 'email', 'password'], fields));
      expect(entries()).toEqual(fields);
    });

    it('puts an error that belongs to no field after the ones that do', () => {
      render(formWith(['root', 'password', 'email'], ['email', 'password']));
      expect(entries()).toEqual(['email', 'password', 'root']);
    });

    it('follows the fields when they are reordered', () => {
      const { rerender } = render(formWith(['a', 'b'], ['a', 'b']));
      expect(entries()).toEqual(['a', 'b']);
      rerender(formWith(['a', 'b'], ['b', 'a']));
      expect(entries()).toEqual(['b', 'a']);
    });
  });

  describe('accessibility (axe)', () => {
    for (const { name, theme } of [
      { name: 'light', theme: undefined },
      { name: 'dark', theme: 'dark' },
    ] as const) {
      it(`no violations — summary shown / ${name}`, async () => {
        const { container } = renderUi(
          <div
            style={{
              background: 'var(--fm-color-background)',
              color: 'var(--fm-color-foreground)',
              padding: '1rem',
            }}
          >
            <DemoForm />
          </div>,
          { theme },
        );
        await browser.click(
          screen.getByRole('button', { name: 'Create account' }),
        );
        await screen.findByRole('region');
        await expectNoA11yViolations(container);
      });
    }
  });

  describe('what the review found', () => {
    const withErrors = (
      errors: Record<string, readonly string[]>,
      ui?: (summary: React.ReactNode) => React.ReactNode,
      locale = 'en',
    ) => {
      const summary = <FormErrorSummary labelFor={(n) => n} />;
      const field: UseFormField = (name) => ({ control: { name } });
      return render(
        <UiProvider
          adapters={{ i18n: { locale }, form: { field, errors: () => errors } }}
        >
          {ui ? ui(summary) : <form>{summary}</form>}
        </UiProvider>,
      );
    };

    it('speaks the heading in the app locale by default', () => {
      // The default was an English literal in the component — the only DS
      // default shipped outside a catalog — so an Italian app that did not
      // pass `heading` had the box that takes focus on failure announce
      // itself in English.
      withErrors({ email: ['Obbligatoria.'] }, undefined, 'it');
      expect(
        screen.getByRole('region', { name: "C'è un problema" }),
      ).toBeInTheDocument();
    });

    it('drops duplicate and blank messages, like the fields do', () => {
      // Two rules failing with the same sentence produced two <li> with the
      // same React key and a double announcement; a blank rendered "email: ".
      withErrors({ email: ['Required.', 'Required.', '   '] });
      expect(screen.getAllByRole('listitem')).toHaveLength(1);
    });

    it('says so when rendered outside a <form>', async () => {
      const warn = vi
        .spyOn(console, 'warn')
        .mockImplementation(() => undefined);
      withErrors({ email: ['Required.'] }, (summary) => <div>{summary}</div>);
      await waitFor(() => {
        expect(warn).toHaveBeenCalledWith(
          expect.stringContaining('not inside a <form>'),
        );
      });
      warn.mockRestore();
    });

    it('says so when the entries would read developer identifiers aloud', () => {
      const warn = vi
        .spyOn(console, 'warn')
        .mockImplementation(() => undefined);
      render(
        <UiProvider
          adapters={{
            i18n: { locale: 'en' },
            form: {
              field: (name) => ({ control: { name } }),
              errors: () => ({ created_at: ['Required.'] }),
            },
          }}
        >
          <form>
            <FormErrorSummary />
          </form>
        </UiProvider>,
      );
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('labelFor'));
      warn.mockRestore();
    });
  });
});
