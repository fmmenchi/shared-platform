import { Separator } from '@fmmenchi/ui/separator';

/**
 * THE EMOJI ARE LABELLED, and they were `aria-hidden` one commit ago. Both are right,
 * in their own case, and the case changed when the words went: while "love" and
 * "coffee" were written out the emoji duplicated them, so announcing "love, red heart"
 * said each fact twice and hiding them was correct. Carrying the meaning ALONE they are
 * content — hidden, the line would be read as "Built by @fmmenchi with and", which is
 * not a sentence.
 *
 * So `role="img"` and a label each. The label is the WORD the emoji replaced, not a
 * description of the picture: "love", not "yellow heart" — a reader wants the sentence,
 * not the glyph.
 */
export function AppFooter() {
  return (
    <footer
      style={{
        display: 'grid',
        gap: 'var(--fm-space-stack-s)',
        padding: 'var(--fm-space-inset-m)',
        color: 'var(--fm-color-muted-foreground)',
        fontSize: 'var(--fm-text-sm)',
      }}
    >
      <Separator />
      <p style={{ margin: 0, maxWidth: 'var(--fm-size-prose)' }}>
        Built by{' '}
        <a href="https://github.com/fmmenchi">
          <code>@fmmenchi</code>
        </a>{' '}
        with{' '}
        <span role="img" aria-label="love">
          💛
        </span>{' '}
        and{' '}
        <span role="img" aria-label="coffee">
          ☕
        </span>
      </p>
    </footer>
  );
}
