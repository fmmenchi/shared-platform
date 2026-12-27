import type { Config } from '@react-router/dev/config';

export default {
  // STATIC (ADR-0033 §4): the generator serves these files itself, and a page on its own
  // needs no server either. The root loader runs once, at build time.
  ssr: false,
} satisfies Config;
