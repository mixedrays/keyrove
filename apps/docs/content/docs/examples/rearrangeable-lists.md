---
# Live page: https://keyrove.pages.dev/docs/examples/rearrangeable-lists
title: Rearrangeable lists
description: Reorder items and move them between lists, while focus and the roving tab stop stay on the item that moved.
keywords:
  [rearrangeable listbox, reorder, dual list, transfer list, captureFocus]
titleTag: Rearrangeable lists that keep focus — keyrove
group: Widget examples
order: 24
---

Moving the focused item with `append` or `before`, or rendering it again,
drops focus to `<body>`. Call `captureFocus` before the move and the function
it returns after it, and focus stays on the item, which takes the tab stop of
the list it is now in. The widget supplies the moves themselves: the keys,
the clicks and the DOM changes.

Arrow to a tool, then press <kbd class="kbd">Alt</kbd>+<kbd class="kbd">↑</kbd>
or <kbd class="kbd">Alt</kbd>+<kbd class="kbd">↓</kbd> to move it up or down.
<kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> or a click moves it
to the other list. Focus stays on the tool each time, and
<kbd class="kbd">Tab</kbd> and <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>
still reach each list once.

<div data-demo="rearrange" data-demo-class="grid-cols-2 gap-3" data-demo-label="customize toolbar"></div>

```ts
import {
  captureFocus,
  followFocus,
  initRovingTabindex,
  keyRove,
  matchesCombo,
} from '@mixedrays/keyrove';

const editor = document.querySelector<HTMLElement>('#customize-toolbar')!;
const lists = editor.querySelectorAll('ul');

const move = (place: () => void) => {
  const restore = captureFocus(editor);
  place();
  for (const list of lists) initRovingTabindex(list);
  restore();
};

const reorder = (e: KeyboardEvent) => {
  const up = matchesCombo(e, 'alt+ArrowUp');
  if (!up && !matchesCombo(e, 'alt+ArrowDown')) return null;

  const row = (e.target as Element).closest('li');
  const sibling = up ? row?.previousElementSibling : row?.nextElementSibling;
  if (!row || !sibling) return null;

  e.preventDefault();
  move(() => (up ? sibling.before(row) : sibling.after(row)));

  return row;
};

editor.addEventListener('keydown', (e) => keyRove(e) || reorder(e));
editor.addEventListener('focusin', (e) => followFocus(e));

editor.addEventListener('click', (e) => {
  const row = (e.target as Element).closest('li');
  const other = [...lists].find((list) => list !== row?.parentElement);
  if (row && other) move(() => other.append(row));
});
```

## The pieces

- **Two groups.** Each `<ul>` is a [root](/docs/examples/nested-roots) with
  its own roving tab stop, and one `keydown` listener on the wrapper serves
  both, since `keyRove` finds the group from the focused item.
- **The move.** `captureFocus(editor)` records the focused tool before its
  row moves. `initRovingTabindex` then repairs each list: the list the tool
  left gives its stop to its first tool when the tool took the stop with it.
  `restore()` finds the tool again, in whichever list now holds it, gives it
  that list's stop and focuses it.
- **The keys.** `reorder` uses `matchesCombo` for
  <kbd class="kbd">Alt</kbd>+<kbd class="kbd">↑</kbd> and
  <kbd class="kbd">Alt</kbd>+<kbd class="kbd">↓</kbd>. Bindings match their
  modifiers exactly, so `keyRove` leaves these presses alone and `reorder`
  runs after it. At either end of a list, `reorder` returns `null` and the
  press goes to the browser.
- **The clicks.** <kbd class="kbd">Enter</kbd> and
  <kbd class="kbd">Space</kbd> click a focused button, so one `click` listener
  moves the tool for the keyboard and the pointer alike. `followFocus` moves
  the stop to a clicked tool.

## A re-rendered item

A framework that renders the item again, as a new element, can't hand the
restore the element it focused. Without anything else to go on, `restore()`
looks for an element with the old item's `id`. Pass a `find` function to
match on something else, such as a key in a data attribute:

```ts
restore((old) =>
  editor.querySelector(`[data-tool="${old.getAttribute('data-tool')}"]`),
);
```

`find` receives the item that held focus, and returns its element now or an
element inside it to focus. The
[roving setup](/docs/roving-setup#after-removing-the-focused-item) shows
where to call `restore` in React, Vue and Svelte.

## When focus moved on

If focus is somewhere else by the time `restore` runs, such as in a dialog
the move opened, the restore leaves it there and writes no `tabindex`. If the
item isn't found, or can't take focus, focus goes to its neighbour in the list
it left, as after a [removal](/docs/api#capturefocus-root-options).
