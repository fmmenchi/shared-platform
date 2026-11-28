import type { Config } from '@docusaurus/types';

/**
 * Single-instance docs site over the co-located `docs/`. Workspace docs (ADRs,
 * architecture, styling…) are edited here directly; per-package docs live in each
 * package's `docs/` folder and are assembled under `docs/<category>/` (one folder per
 * `doc:` tag) by the `@fmmenchi/nx-docusaurus` sync-docs executor (build/serve depend on it).
 */
const config: Config = {
  title: 'shared-platform',
  url: 'https://fmmenchi.github.io',
  baseUrl: '/shared-platform/',
  favicon: 'img/favicon.svg',
  // Every in-site link must resolve — a broken cross-package link fails the build.
  onBrokenLinks: 'throw',
  // Lightning CSS, not the default cssnano: cssnano's postcss-calc cannot parse the channel
  // keywords of the tokens' relative colours (`calc(l + 0.4)`, ADR-0032) and logs a
  // warning per ramp step. Only the CSS minimizer: the rest of `faster` is a bundler swap.
  future: { faster: { lightningCssMinimizer: true } },
  markdown: {
    // .md stays CommonMark (docs prose with <placeholders> and {braces} must
    // not be parsed as JSX); .mdx opts into MDX explicitly.
    format: 'detect',
    hooks: { onBrokenMarkdownLinks: 'warn' },
    // ```mermaid fences render as diagrams. Added for ADR-0033, whose
    // architecture and handoff are graphs: a module diagram written as prose is
    // a diagram the reader has to draw themselves.
    mermaid: true,
  },
  themes: ['@docusaurus/theme-mermaid'],
  i18n: { defaultLocale: 'en', locales: ['en'] },
  presets: [
    [
      'classic',
      {
        docs: {
          path: 'docs',
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
        },
        blog: false,
        theme: { customCss: './src/css/custom.css' },
      },
    ],
  ],
  themeConfig: {
    // Default follows the OS; the toggle stays and the visitor's choice is persisted.
    colorMode: { respectPrefersColorScheme: true },
    navbar: {
      title: 'shared-platform',
      logo: { alt: 'shared-platform', src: 'img/favicon.svg' },
      items: [
        {
          // Deployed alongside the site by the Docs workflow (build/storybook).
          href: 'https://fmmenchi.github.io/shared-platform/storybook/',
          label: 'Storybook',
          position: 'right',
        },
        {
          href: 'https://github.com/fmmenchi/shared-platform',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
  },
};

export default config;
