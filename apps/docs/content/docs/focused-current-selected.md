---
# Live page: https://keyrove.pages.dev/docs/focused-current-selected
title: Focused, current and selected items
description: Keep the focused, current and selected items separate, so a widget can select as it moves, wait for Enter, or navigate while focus stays in a field.
keywords:
  [
    focused item,
    current item,
    selected item,
    aria-selected,
    aria-activedescendant,
    selection follows focus,
  ]
group: Guide
order: 2.1
---

An item can be focused, current or selected. These are three separate states:

| State    | What it means                                  | Who keeps it                                                                  |
| -------- | ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Focused  | It has browser focus, so it receives the keys. | The browser. keyrove moves it.                                                |
| Current  | The next move starts from it.                  | The focused item is the current one, unless you keep your own and pass it in. |
| Selected | The user chose it, such as a listbox's value.  | You, in `aria-selected` or your own state. keyrove never changes it.          |

They can be in three different places. In a combobox, focus is in the text
field, the current item is the option the arrows have reached, and the selected
item is the value chosen before.

Start with focus, and add a state when the widget needs it. In the code below,
`select` and `setCurrent` stand for your own functions.

## Move focus only

A menu, a toolbar or a plain list has no other state to keep. The focused item
is the current one:

```ts
import { keyRove } from '@mixedrays/keyrove';

const list = document.querySelector<HTMLElement>('#list')!;
list.addEventListener('keydown', (e) => keyRove(e));
```

The [basic list](/docs/examples/basic) and [menu button](/docs/examples/menu-button)
work this way.

## Select as focus moves

In tabs or a radio group, arrowing to an item selects it. Select in `onMove`,
which runs after each move:

```ts
list.addEventListener('keydown', (e) =>
  keyRove(e, { onMove: ({ to }) => select(to) }),
);
```

A click is not a move, so select in a click handler too. This suits a selection
that is cheap and easy to undo; otherwise, wait for the user to choose. See
[tabs](/docs/examples/tabs) and
[selection that follows focus](/docs/examples/listbox#selection-that-follows-focus)
in a listbox.

## Select when the user chooses

In most listboxes the arrows leave the selection alone, and
<kbd class="kbd">Enter</kbd> or <kbd class="kbd">Space</kbd> makes it. Handle
those keys when `keyRove` returns `null`:

```ts
list.addEventListener('keydown', (e) => {
  if (keyRove(e) || !matchesCombo(e, 'Space, Enter')) return;

  const option = (e.target as Element).closest('[role="option"]');
  if (!option) return;

  e.preventDefault();
  select(option);
});
```

With one tab stop, `preferred` can
[return <kbd class="kbd">Tab</kbd> to the selected item](/docs/examples/roving-tabindex#returning-to-the-selected-item).
The [listbox](/docs/examples/listbox) has the complete widget.

## Show the current item

To preview the item the user is on, or show its details, save it as focus moves.
In a [roving group](/docs/roving-setup), `followFocus` returns it after an arrow
move, a click or `element.focus()`:

```ts
list.addEventListener('focusin', (e) => {
  const item = followFocus(e);
  if (item) setCurrent(item);
});
```

When only keyboard moves matter, or the group has no roving tab stop, save `to`
from `onMove` instead. Either way you hold a copy: changing it moves nothing,
and the next move still starts from the focused item. The
[theme picker](/docs/examples/current-item) previews the current theme and keeps
the selected one until the user chooses.

## Keep focus in a field

In a combobox or a command palette, focus stays in the text field and only the
current item moves. Keep that item yourself and pass it as `from`, with
`focus: false`:

```ts
let current: Element | null = null;

palette.addEventListener('keydown', (e) =>
  keyRove(e, {
    from: current,
    focus: false,
    fieldEdges: true,
    onMove: ({ to }) => {
      current = to;
    },
  }),
);
```

keyrove reports each move without moving focus or writing `tabindex`, and
`fieldEdges` lets <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> out of
the field. Point the field's `aria-activedescendant` at the current item, so
screen readers announce it. See the
[command palette](/docs/examples/command-palette) for the whole widget and
[`from` and `focus`](/docs/api#from-and-focus) for the exact rules.
