import type { ReactNode } from 'react';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useRouteError,
  type ClientLoaderFunctionArgs,
  type LinksFunction,
  type MetaFunction,
} from 'react-router';

import stylesheet from '../styles.css?url';
import { currentHost } from './host/current-host';
import { AppShell } from './components/shell/app-shell';
import { RouteError } from './components/shell/route-error';
import { BOOT_SCRIPT } from './components/shell/scheme-choice';
import { UiAdapters } from './components/shell/ui-adapters';
import { readDeclarations } from './state/theme/declarations.server';
import { WizardStores } from './state/stores/wizard-stores';

export const meta: MetaFunction = () => [
  { title: 'Theme builder — @fmmenchi/ui' },
  {
    name: 'description',
    content:
      'Seven brand colours become a whole theme: ramps, semantic roles, and a preset the Nx generator installs.',
  },
];

/**
 * No webfont, and that is a decision rather than an omission. `--fm-font-sans`
 * defaults to a system stack and an app is meant to override it; loading one here
 * would put a font in front of the tokens this app exists to show, and whatever a
 * person built would then look different in their own product.
 */
export const links: LinksFunction = () => [
  { rel: 'stylesheet', href: stylesheet },
  /*
   * THE SAME MARK AS THE BLOG, copied verbatim from `dev-blog` rather than redrawn:
   * one identity across the sites, and a second drawing of one glyph is a second
   * thing to keep in step. It is an SVG, so it is one file at every size.
   *
   * `.ico` stays beside it for the browsers and crawlers that ask for `/favicon.ico`
   * by convention without reading the document at all.
   */
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
];

/**
 * THE TOKENS THE APP WAS BUILT WITH, read once, at build time: the app is static, so
 * what this returns is written into `index.html` and no server runs afterwards.
 *
 * At the ROOT because the preview rail is a region of the shell, above every route.
 */
export function loader() {
  return readDeclarations();
}

/** The host decides: what was built in, or the tokens the person has installed. */
export function clientLoader({ serverLoader }: ClientLoaderFunctionArgs) {
  return currentHost().reference(() => serverLoader<typeof loader>());
}
clientLoader.hydrate = true as const;

/**
 * NEVER AGAIN. The tokens do not change while the page is open, and a changed query
 * re-runs every loader: opening the preview or switching scheme would hand the stores a
 * new object, and rebuild every palette memoised on it.
 */
export function shouldRevalidate() {
  return false;
}

/**
 * THE DOCUMENT, AND NOTHING THAT READS DATA OR THE ADDRESS. It is rendered once at build
 * time, for no route in particular, and it wraps the error page too — where there is no
 * data. The shell is in `App`, which only renders with both.
 */
export function Layout({ children }: { readonly children: ReactNode }) {
  return (
    // `suppressHydrationWarning` because `BOOT_SCRIPT` has already put `data-theme`
    // on this element by the time React compares it with what the server sent — and
    // the server, which does not know the choice, sent none. The mismatch is the
    // design, not a defect; see `shell/scheme-choice.ts`.
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* BEFORE THE STYLESHEET, and inline: the theme has to be decided before
            anything paints, or a person who chose dark sees a light page for a
            frame. A module script or a deferred one runs after first paint; only an
            inline classic script runs here. What it does is one line, kept in step
            with the hook by `tests/scheme-choice.spec.tsx`. */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** What the static page shows until the tokens have arrived. */
export function HydrateFallback() {
  return (
    <p style={{ padding: 'var(--fm-space-inset-l)' }}>
      Reading the design system&rsquo;s tokens…
    </p>
  );
}

export default function App() {
  return (
    <UiAdapters>
      <WizardStores declarations={useLoaderData<typeof clientLoader>()}>
        <AppShell>
          <Outlet />
        </AppShell>
      </WizardStores>
    </UiAdapters>
  );
}

export function ErrorBoundary() {
  return (
    <UiAdapters>
      <RouteError error={useRouteError()} />
    </UiAdapters>
  );
}
