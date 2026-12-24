---
# Live page: https://keyrove.pages.dev/docs/examples/command-palette
title: Command palette
description: Move a current item through a filtered list while focus stays in the search field, with aria-activedescendant naming it for screen readers.
keywords:
  [
    command palette,
    combobox,
    autocomplete,
    aria-activedescendant,
    virtual focus,
  ]
titleTag: Command palette keyboard navigation — keyrove
group: Widget examples
order: 23.7
---

In a command palette, focus has to stay in the field so the user can keep
typing, and only the [current item](/docs/introduction#focused-current-and-selected-items)
moves. Pass your current item as `from` with `focus: false`, and `keyRove`
reports where each arrow goes without moving focus. The widget supplies the
ARIA roles, the filter, and what a command does.

- Type to filter. The first match becomes the current command.
- <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> move through the
  matches and wrap at the ends.
- <kbd class="kbd">Enter</kbd> or a click runs the command.
- <kbd class="kbd">←</kbd>, <kbd class="kbd">→</kbd>,
  <kbd class="kbd">Home</kbd> and <kbd class="kbd">End</kbd> still move the
  caret.

<div data-demo="command-palette" data-demo-label="editor commands"></div>

```ts
import { keyRove, matchesCombo, rove } from '@mixedrays/keyrove';
import { runCommand } from './commands';

const palette = document.querySelector<HTMLElement>('#palette')!;
const input = palette.querySelector('input')!;
const list = palette.querySelector('ul')!;
const commands = list.querySelectorAll('li');

let current = list.querySelector('[aria-selected="true"]');

const setCurrent = (command: Element | null) => {
  current?.setAttribute('aria-selected', 'false');
  command?.setAttribute('aria-selected', 'true');
  command?.scrollIntoView({ block: 'nearest' });
  input.setAttribute('aria-activedescendant', command?.id ?? '');
  current = command;
};

palette.addEventListener('keydown', (e) => {
  const move = keyRove(e, {
    from: current,
    focus: false,
    fieldEdges: true,
    loop: true,
    onMove: ({ to }) => setCurrent(to),
  });

  if (move || !current || e.isComposing || !matchesCombo(e, 'Enter')) return;

  e.preventDefault();
  runCommand(current.id);
});

input.addEventListener('input', () => {
  const query = input.value.trim().toLowerCase();

  for (const command of commands) {
    command.hidden = !command.textContent.toLowerCase().includes(query);
  }
  setCurrent(rove(palette, 'home', { focus: false })?.to ?? null);
});

list.addEventListener('mousedown', (e) => e.preventDefault());

list.addEventListener('click', (e) => {
  const command = (e.target as Element).closest('li');
  if (!command) return;

  setCurrent(command);
  runCommand(command.id);
});
```

`runCommand` stands for your own code.

## The pieces

- **The markup.** `role="combobox"` and `aria-controls` on the field,
  `role="listbox"` on the list, and an `id` and `role="option"` on each
  command, as the
  [APG combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
  asks. The commands have no `tabindex`, since they never take focus.
- **`from`.** The item the move starts from. keyrove keeps no copy, so pass the
  latest one on each press. With `null`, or an item that has left the list,
  <kbd class="kbd">↓</kbd> enters at the first command and
  <kbd class="kbd">↑</kbd> at the last.
- **`focus: false`.** The move is reported to `onMove` and in the result, and
  nothing on the page changes. Skipped, disabled, hidden and inert items are
  passed over, so the filter only has to set `hidden`.
- **`fieldEdges: true`.** Lets <kbd class="kbd">↑</kbd> and
  <kbd class="kbd">↓</kbd> leave the field. Every other key stays with it. See
  [leaving a field at its edge](/docs/examples/editable-targets#leaving-a-field-at-its-edge).
- **The listener.** It sits on the element around the field and the list, so it
  hears keys from the field and finds the commands. Group settings written as
  attributes go on that element too.
- **`setCurrent`.** `aria-activedescendant` tells screen readers which command
  is current. Focus normally scrolls an item into view, so call
  `scrollIntoView` yourself, and style the item from `aria-selected`, since it
  never matches `:focus`.
- **The first match.** `rove` with `'home'` and `focus: false` returns the first
  command an arrow could reach.
- **The mouse.** Preventing the default of `mousedown` keeps focus in the field
  when a command is clicked.

## More keys

A field keeps every key but the arrows, chords such as
<kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">N</kbd> included. Match the ones
you want and call `rove`, which makes the same moves by name:

```ts
const step = (e: KeyboardEvent) => {
  const action = matchesCombo(e, 'PageDown')
    ? 'pageDown'
    : matchesCombo(e, 'PageUp')
      ? 'pageUp'
      : null;
  if (!action) return null;

  e.preventDefault();

  return rove(palette, action, {
    from: current,
    focus: false,
    onMove: ({ to }) => setCurrent(to),
  });
};
```

The same call moves through a mention or emoji picker opened from a `textarea`
or editable content, where `fieldEdges` leaves <kbd class="kbd">↑</kbd> and
<kbd class="kbd">↓</kbd> to the text.

## A list that holds focus itself

A listbox can work the same way with no field: put `tabindex="0"` and
`aria-activedescendant` on the list, and pass `from` and `focus: false`.
`fieldEdges` isn't needed, and <kbd class="kbd">Home</kbd>,
<kbd class="kbd">End</kbd> and the page keys work too, once there is a current
item.

```ts
listbox.addEventListener('keydown', (e) =>
  keyRove(e, {
    from: current,
    focus: false,
    onMove: ({ to }) => setCurrent(to),
  }),
);
```

Prefer real focus where it can move, as in the
[listbox](/docs/examples/listbox) with one roving tab stop. Browsers scroll to
the focused item and style it for you, and screen reader support for
`aria-activedescendant` is less even.

## What still moves focus

`focus: false` covers the moves through the items. A
[focus key](/docs/examples/focus-keys), [exit and enter](/docs/api#exit-and-enter),
[Tab redirects](/docs/examples/tab-redirects), typeahead and `treeBranch`
still move focus.
