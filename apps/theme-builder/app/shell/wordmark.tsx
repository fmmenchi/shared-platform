/**
 * THE BLOG'S OWN WORDMARK, and its treatment rather than an approximation of it: mono,
 * bold, with the `.com` in the accent — which is `--fm-color-primary` here and
 * `text-primary-mark` there, the same ROLE either side. So it follows the theme being built,
 * like everything else in this chrome.
 *
 * It is a link to nothing yet: this app has no home page, and an anchor to `/` would
 * land on a redirect to step one, which is a logo that quietly restarts your work.
 */
export function Wordmark() {
  return (
    <span
      style={{
        fontFamily: 'var(--fm-font-mono)',
        fontSize: 'var(--fm-text-base)',
        fontWeight: 'var(--fm-font-weight-bold)',
      }}
    >
      fabiomenchicchi
      <span style={{ color: 'var(--fm-color-primary-mark)' }}>.com</span>
    </span>
  );
}
