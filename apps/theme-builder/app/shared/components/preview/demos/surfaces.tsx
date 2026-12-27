import { Card } from '@fmmenchi/ui/card';
import { CardTitle } from '@fmmenchi/ui/card-title';
import { Field } from '@fmmenchi/ui/field';
import { Input } from '@fmmenchi/ui/input';

import { Row } from './row';

export function SurfacesDemo() {
  return (
    <>
      {/* A CARD AND A FIELD ARE BOTH BLOCKS, so they line up on their first line: the
          card's title and the field's label. */}
      <Row align="start" gap="m">
        <Card style={{ flexBasis: '18rem' }}>
          <CardTitle level={3}>A raised surface</CardTitle>
          <p style={{ margin: 0 }}>
            Body text on the card, and{' '}
            <span style={{ color: 'var(--fm-color-muted-foreground)' }}>
              muted text beside it
            </span>
            .
          </p>
        </Card>
        {/* The focus ring is the pair that has to clear 3:1 on EVERY surface, so it is
            shown on the card and on the page, not just once. */}
        <Field label="Tab here for the ring" style={{ flexBasis: '14rem' }}>
          <Input defaultValue="focus me" />
        </Field>
      </Row>

      {/* ITS OWN ROW: a link is one line of running text, and beside two blocks there
          was no height for it to sit at that did not read as an accident. */}
      <Row>
        <a href="#preview" style={{ color: 'var(--fm-color-link)' }}>
          A link on the page
        </a>
      </Row>
    </>
  );
}
