import { Checkbox } from '@fmmenchi/ui/checkbox';
import { ChoiceField } from '@fmmenchi/ui/choice-field';
import { Field } from '@fmmenchi/ui/field';
import { Input } from '@fmmenchi/ui/input';
import { Switch } from '@fmmenchi/ui/switch';

import { Row } from './row';

export function FormControlsDemo() {
  return (
    <>
      {/* THE THREE FIELDS TOGETHER AND TOPPED, because the invalid one is taller than
          its neighbours: it carries a message underneath. */}
      <Row align="start" gap="m">
        {/* `label` and `error` are PROPS here rather than child components, which is
            the composition `Field` documents — and `disabled` belongs to the INPUT,
            because that is the thing the platform disables. `Field` has no such prop
            and should not: a label does not become unusable. */}
        <Field label="At rest" style={{ flexBasis: '14rem' }}>
          <Input defaultValue="Ada Lovelace" />
        </Field>
        <Field
          label="Invalid"
          invalid
          error="That is not an email address."
          style={{ flexBasis: '14rem' }}
        >
          <Input defaultValue="not an email" />
        </Field>
        <Field label="Disabled" style={{ flexBasis: '14rem' }}>
          <Input defaultValue="locked" disabled />
        </Field>
      </Row>

      {/* THE CHOICES GET THEIR OWN ROW because their anatomy is the other way round —
          control beside label, not label above control. In one row with the fields
          there is no alignment that suits both: level with the labels they float above
          their neighbours' inputs, level with the inputs they sit under the labels. */}
      <Row gap="m">
        {/* THE CONTROL GOES INSIDE. Without a child `ChoiceField` renders its label
            and nothing else — seen on the page as the words "A checkbox" with no box
            beside them, which is exactly the "stray box" its own docs warn about, in
            reverse. */}
        <ChoiceField label="A checkbox">
          <Checkbox defaultChecked />
        </ChoiceField>
        {/* `Switch` has no own props at all — its state IS `checked` and its name IS
            `name` (ADR-0013) — so `ChoiceField` supplies the words, which is what the
            switch's own docs send you to when a bare `<label>` will not do. Without a
            label of its own it sat next to the checkbox's, reading as its toggle. */}
        <ChoiceField label="A switch">
          <Switch defaultChecked />
        </ChoiceField>
      </Row>
    </>
  );
}
