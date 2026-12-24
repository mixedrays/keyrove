---
# Live page: https://keyrove.pages.dev/docs/examples/editable-targets
title: Editable targets
description: Mix keyboard navigation with text fields, selects and sliders. Editable controls keep their native keys while the arrows move between the rows around them.
keywords:
  [
    text fields,
    form controls,
    editable elements,
    ime composition,
    one-time code,
    otp input,
  ]
titleTag: Keyboard navigation with input fields — keyrove
group: Examples
order: 21
---

Movement bindings leave editable fields their native keys. Arrows can move a
caret or change a value, and letter bindings do not capture typed text. Modified
focus shortcuts are the [exception](#the-one-exception), and a group can let
the arrows [leave a text field at its edge](#leaving-a-field-at-its-edge).

Arrow between the demo's rows, then <kbd class="kbd">Tab</kbd> into a control. Text fields keep their
editing behavior, _Font size_ keeps its slider keys, and <kbd class="kbd">↓</kbd> on the checkbox
moves to the next row. The readout shows navigation in indigo and keys left to
the browser in gray.

<div data-demo="editable" data-demo-label="settings"></div>

```ts
import { keyRove } from '@mixedrays/keyrove';

document
  .querySelector('#settings')
  .addEventListener('keydown', (e) => keyRove(e));
```

No extra configuration is needed. A row remains the current item while focus
is inside one of its controls. When navigation resumes, it starts from that row.

## Which elements are editable

The test is on the event's target and its ancestors:

- a `textarea` or a `select`;
- a `[contenteditable]` element and everything inside it, except a
  `contenteditable="false"` island, which opts back out;
- an `input` of any type other than `button`, `checkbox`, `color`, `file`,
  `image`, `reset` and `submit`.

A field inside an open shadow root, such as a web component's input, counts
too: the test also starts from the element the press began on, before the
event was retargeted to the shadow host. A closed shadow root hides its field.

The input list is drawn by what the bound keys do natively. Arrows move a
caret in a text field, step a `number`, slide a `range` and move between
`radio` buttons; on a checkbox or a button they do nothing, so navigating from
one takes nothing away. That is why <kbd class="kbd">↓</kbd> on
_Email notifications_ moves rows while <kbd class="kbd">↓</kbd> on _Font size_
nudges the slider.

## By target, not by key

The target determines whether movement keys are handled. In a text field,
`ctrl+ArrowRight` still moves by word and `KeyJ` still types "j", even when
those combos are bound to navigation. `keyRove` returns `null`, so any handler
chained after it also receives the event.

## The one exception

A [focus key](/docs/examples/focus-keys) with <kbd class="kbd">Ctrl</kbd>, <kbd class="kbd">Alt</kbd> or <kbd class="kbd">Meta</kbd> can move focus
from an editable field. Bare keys and <kbd class="kbd">Shift</kbd>-only combinations remain available
for typing. A press with <kbd class="kbd">AltGr</kbd> held counts as typing too, even where Windows
reports it as <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Alt</kbd>. Choose shortcuts carefully: <kbd class="kbd">Alt</kbd>+letter can still type
accented characters on macOS.

[Typeahead](/docs/examples/typeahead) never captures typing inside a field.

## Leaving a field at its edge

A search input in a toolbar keeps <kbd class="kbd">←</kbd> and
<kbd class="kbd">→</kbd> for its caret, so the arrows stop there until the
user presses <kbd class="kbd">Tab</kbd>. Add `data-keyrove-field-edges` to the
root, or pass `fieldEdges: true`, to let a bare arrow leave a text field once
the caret reaches the edge of its text.

- <kbd class="kbd">→</kbd> lands in _Find_ with the caret at the end of its
  text, and <kbd class="kbd">→</kbd> again moves on to _Replace_.
- <kbd class="kbd">←</kbd> lands back at the start of the text, and
  <kbd class="kbd">←</kbd> again moves on to _Italic_.
- From inside the text, the arrows move the caret first and leave at its ends.
- <kbd class="kbd">Tab</kbd> into _Find_ selects its text, and the first arrow
  only collapses the selection, as in any field.

<div data-demo="field-edges" data-demo-class="flex flex-wrap items-center gap-1" data-demo-label="formatting toolbar"></div>

```ts
import { keyRove } from '@mixedrays/keyrove';

document
  .querySelector('#formatting')
  .addEventListener('keydown', (e) => keyRove(e));
```

- <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> leave a text input or
  a `textarea` only when nothing is selected and the caret is at the end they
  point to. The ends follow the field's own direction, so in a right-to-left
  field <kbd class="kbd">←</kbd> leaves from the end of the text.
- <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> leave a single-line
  input from anywhere, as in a grid of inputs, and stay in a `textarea`.
- An arrow the group doesn't bind stays: <kbd class="kbd">↑</kbd> in this
  horizontal toolbar still moves the caret.
- An arrow with a modifier stays, so <kbd class="kbd">Shift</kbd>+arrows still
  select text. So do <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd>,
  <kbd class="kbd">PageUp</kbd>, <kbd class="kbd">PageDown</kbd> and letter
  bindings.
- `email`, `number` and `date` inputs, selects, sliders, radio buttons and
  editable content keep every arrow.
- A move onto a text field puts its caret at the end the move pointed to, so
  passing the field takes one extra press.

The [API reference](/docs/api#editable-targets) has the full table.

## One-time code fields

For most forms, use a single `<input autocomplete="one-time-code">`: Chrome's
[one-time code guide](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/sms-otp-form)
warns that a field per digit breaks autofill in many browsers and hinders
pasting. If your design needs a field per digit, `data-keyrove-field-edges` with
a horizontal orientation moves <kbd class="kbd">←</kbd> and
<kbd class="kbd">→</kbd> between the fields, and `rove(code, 'next')` moves on
after a digit.

- Type a digit to fill the field and move to the next one. Typing in a filled
  field replaces its digit.
- <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> move between fields.
- <kbd class="kbd">Backspace</kbd> deletes the field's digit. With no digit
  before the caret, it moves back and deletes the previous one.
- Paste a code, such as "123 456", into any field to fill them all.

<div data-demo="one-time-code" data-demo-class="flex gap-1.5" data-demo-label="verification code"></div>

```ts
import { keyRove, rove } from '@mixedrays/keyrove';

const code = document.querySelector<HTMLElement>('#code')!;
const fields = Array.from(code.querySelectorAll('input'));

const digitsIn = (text: string) =>
  text.normalize('NFKC').replace(/\D/g, '').slice(0, fields.length);

const enter = (field: HTMLInputElement, text: string) => {
  const digits = digitsIn(text);
  const start = digits.length < fields.length ? fields.indexOf(field) : 0;
  const filled = fields.slice(start, start + digits.length);

  field.value = digitsIn(field.value).charAt(0);
  if (!filled.length) return;

  filled.forEach((each, i) => (each.value = digits[i]));
  filled.at(-1)!.focus();
  rove(code, 'next');
};

const onInput = (e: Event) => {
  const field = e.target as HTMLInputElement;
  const { isComposing, data } = e as InputEvent;
  if (!isComposing) enter(field, data ?? field.value);
};

code.addEventListener('input', onInput);
code.addEventListener('compositionend', onInput);

code.addEventListener('paste', (e) => {
  e.preventDefault();
  enter(e.target as HTMLInputElement, e.clipboardData?.getData('text') ?? '');
});

code.addEventListener('keydown', (e) => {
  if (keyRove(e) || e.isComposing) return;

  const field = e.target as HTMLInputElement;
  if (e.key !== 'Backspace' || field.selectionEnd !== 0) return;

  e.preventDefault();
  const previous = rove(code, 'prev')?.to as HTMLInputElement | null;
  if (previous) previous.value = '';
});
```

keyrove moves focus between the fields. The widget supplies the rest:

- **Entering text.** `enter` keeps the digits and drops everything else. A full
  code fills from the first field, and a shorter one from the field it was
  entered in. `data` is what was just typed. An event without it counts the whole
  value, which covers a code the browser fills in.
- **Input methods.** Text being composed is left alone until `compositionend`,
  and `normalize` turns full-width digits into plain ones.
- **No `maxlength`.** The browser
  [may cut the text](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#attr-fe-maxlength)
  to that length, so `maxlength="1"` could keep only the first digit of an
  autofilled code. It could also block typing over a digit.
- **Labels.** The group has a name, and so does each field, such as _Digit 1_.
- **Direction.** A code reads left to right on a right-to-left page too.
  `dir="ltr"` on the group keeps the fields in that order, with
  <kbd class="kbd">→</kbd> moving to the next one.
- **Submitting.** Join the values with
  `fields.map((field) => field.value).join('')`.

## While an input method composes

While `isComposing` is true, keyrove leaves every key to the input method,
including modified focus shortcuts. This lets users navigate candidates and
finish entering text.

## Rows as tab stops

Each row here carries `tabindex="0"` so it can be focused apart from its
control, which is what lets a row be the position before
<kbd class="kbd">Tab</kbd> reaches the control inside. It also doubles the tab
stops. Put [roving tabindex](/docs/examples/roving-tabindex) on the rows and
the list costs one stop, with the controls keeping theirs. Or make the controls
the items, `<input data-keyrove-item type="checkbox">`, and the rule reads the
same way round: the checkboxes navigate, the text fields do not.
