import type { ReactNode } from 'react';

import { Cluster } from '../../components/cluster';

/**
 * ONE ROW OF A SECTION, and its `align` is a statement about ANATOMY rather than a
 * taste knob — which is why it is a prop here and was a constant before.
 *
 * `center` is for single-line things: a badge beside a button belongs on the button's
 * centreline, and topped instead it floats above the text it sits next to.
 *
 * `start` is for BLOCKS with structure inside them — a card, a labelled field. Those
 * have a first line of their own, and a reader lines a row of them up by it: three
 * labels on one line means three inputs on the next. Centred, a field carrying an
 * error message is taller than its neighbours, so every label lands at a different
 * height and the row lines up on nothing anybody can see. That is what it did.
 *
 * `gap` IS THE OTHER HALF OF THE SAME QUESTION, and it is measured rather than
 * chosen: proximity only groups things when the space BETWEEN groups is larger than
 * the space INSIDE one. Two `ChoiceField`s in a row came out at 8px between them and
 * 8px from each control to its own label — identical, so proximity said nothing and
 * the switch read as the checkbox's toggle. `m` is 1rem against that 0.5rem: the
 * smallest gap on the scale that actually separates them.
 *
 * A row of one family's chips keeps `s`, because those ARE one group — a solid badge
 * and its soft twin want to look like a pair, and spacing them apart would be undoing
 * on screen what the section says in words.
 *
 * AND NEVER BOTH IN ONE ROW. There is no alignment that suits a card and a bare link
 * at once — level with the card's title the link reads deliberate, level with
 * anything else it is stranded mid-air. Mixed anatomy is two rows, not a compromise
 * between them.
 */
export function Row({
  align = 'center',
  gap = 's',
  children,
}: {
  readonly align?: 'center' | 'start';
  readonly gap?: 's' | 'm';
  readonly children: ReactNode;
}) {
  return (
    <Cluster align={align} gap={gap}>
      {children}
    </Cluster>
  );
}
