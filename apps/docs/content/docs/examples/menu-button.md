---
# Live page: https://keyrove.pages.dev/docs/examples/menu-button
title: Menu button
description: Open a dropdown menu from a button at its first or last item, move through it with the arrow keys, and return focus to the button when it closes.
keywords:
  [menu button, dropdown menu, actions menu, aria-haspopup, aria-expanded]
titleTag: Accessible menu button with keyboard navigation — keyrove
group: Widget examples
order: 23.3
---

Show the menu, then call `rove(menu, 'home', config)` to move focus to its first
item, or `rove(menu, 'end', config)` to move it to the last. The widget supplies
the ARIA roles, opening, closing and what each item does.

- <kbd class="kbd">↓</kbd>, <kbd class="kbd">Enter</kbd>,
  <kbd class="kbd">Space</kbd> or a click on _File actions_ opens the menu at
  _Rename_. <kbd class="kbd">↑</kbd> opens it at _Move to trash_.
- <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> move between items and
  wrap at the ends.
- <kbd class="kbd">Escape</kbd>, or picking an item, closes the menu and returns
  focus to the button.
- <kbd class="kbd">Tab</kbd> closes the menu and moves on through the page. A
  press outside closes it too.

<div data-demo="menu-button" data-demo-label="file actions"></div>

```ts
import {
  initRovingTabindex,
  keyRove,
  matchesCombo,
  rove,
} from '@mixedrays/keyrove';

const file = document.querySelector<HTMLElement>('#file')!;
const button = document.querySelector<HTMLElement>('#file-button')!;
const menu = document.querySelector<HTMLElement>('#file-menu')!;

const config = {
  items: '[role="menuitem"]',
  loop: true,
  rovingTabindex: true,
};

const setOpen = (isOpen: boolean) => {
  menu.hidden = !isOpen;
  button.setAttribute('aria-expanded', String(isOpen));
};

const open = (end: 'home' | 'end') => {
  setOpen(true);
  rove(menu, end, config);
};

const close = (options?: FocusOptions) => {
  button.focus(options);
  setOpen(false);
};

button.addEventListener('click', () => {
  if (menu.hidden) open('home');
  else close();
});

button.addEventListener('keydown', (e) => {
  const down = matchesCombo(e, 'ArrowDown');
  if (!down && !matchesCombo(e, 'ArrowUp')) return;

  e.preventDefault();
  open(down ? 'home' : 'end');
});

menu.addEventListener('keydown', (e) => keyRove(e, config));

menu.addEventListener('click', (e) => {
  const item = (e.target as Element).closest('[role="menuitem"]');
  if (item) close();
});

file.addEventListener('keydown', (e) => {
  if (e.repeat && e.key === 'Enter') e.preventDefault();
  if (menu.hidden) return;

  if (matchesCombo(e, 'Escape')) {
    e.preventDefault();
    close();
  } else if (matchesCombo(e, 'Tab, shift+Tab')) {
    close();
  }
});

file.addEventListener('focusout', (e) => {
  const next = e.relatedTarget as Node | null;
  if (next && !file.contains(next)) setOpen(false);
});

document.addEventListener('pointerdown', (e) => {
  const target = e.target as Node;
  if (menu.hidden || button.contains(target) || menu.contains(target)) return;

  close({ preventScroll: true });
});

file.addEventListener('mousedown', (e) => e.preventDefault());

initRovingTabindex(menu, config);
```

## The pieces

- **The markup.** `aria-haspopup="menu"` and `aria-expanded` on the button,
  `role="menu"` and `aria-labelledby` on the menu, and `role="menuitem"` on each
  item, as the
  [APG menu button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)
  asks. `aria-controls` is optional there. keyrove writes none of these, and
  positioning the menu is up to your styles.
- **Navigation.** The [options](/docs/attributes-and-options#which-to-reach-for) find the
  items by role, and `loop` [wraps](/docs/examples/looping-lists) at the ends.
  To reach an item by typing its label, chain
  [`createTypeahead(config)`](/docs/examples/typeahead) after `keyRove`.
- **Opening.** Show the menu before calling `rove`, since a hidden item can't
  take focus. [`rove`](/docs/api#rove-element-action-options) focuses the item
  and moves the menu's tab stop to it.
- **One tab stop.** `initRovingTabindex` gives the first item `tabindex="0"` and
  the others `-1`. Call it again if the items change. See
  [roving tabindex](/docs/examples/roving-tabindex).
- **Enter and Space.** The browser turns both into a click on a `<button>`, so
  the click handlers cover them, on the button and on the items. Opening the
  menu from `keydown` as well would handle one press twice. A held
  <kbd class="kbd">Enter</kbd> keeps clicking, so the `e.repeat` check stops it
  from opening the menu and then picking its first item.
- **Picking an item.** Run the item's action after `close()`. An action that
  moves focus, such as opening a rename field, then keeps it.

## Closing the menu

`hidden` takes the closed menu's items out of the tab order. A menu that is only
transparent or off screen would leave its tab stop reachable. A `display` value
in your CSS, such as `grid` or `flex`, overrides `hidden` and keeps the menu on
screen, so pair it with this rule:

```css
#file-menu[hidden] {
  display: none;
}
```

Where focus goes depends on how the menu closes:

- **<kbd class="kbd">Escape</kbd>, an item or the button** return focus to the
  button.
- **<kbd class="kbd">Tab</kbd>** isn't prevented. `close` focuses the button
  first, so the browser moves on from there:
  <kbd class="kbd">Tab</kbd> to what follows the button, and
  <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> to what precedes it.
- **A press outside** closes the menu on `pointerdown`, before the browser moves
  focus for the press. Pressing a text field still focuses the field.
  `preventScroll` keeps the page still, so the pressed element stays under the
  pointer when the button is out of view.
- **Focus moved by other code** stays where it went. The `focusout` handler
  hides the menu without focusing the button. It ignores a `null`
  [`relatedTarget`](https://developer.mozilla.org/en-US/docs/Web/API/FocusEvent/relatedTarget),
  which names no element that focus went to.

Preventing `mousedown` keeps focus where it is during a press on the button or
the menu. Without it, a press on the menu's padding would take focus off the
items, and the keys would stop working.
[Safari doesn't focus a clicked button](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus),
so there a press on the button could move focus outside, closing the menu just
before the click opens it again.

The `keydown` and `focusout` listeners sit on the element around both the button
and the menu. Moving focus between the two doesn't close the menu, and
<kbd class="kbd">Escape</kbd> works from either.

## Resuming where the user left off

The tab stop stays on the item the user last moved to with the keyboard, also
while the menu is closed. To reopen the menu there, focus the item
`initRovingTabindex` returns, which is the one holding the stop. Replace
the button's `click` listener above with this one:

```ts
button.addEventListener('click', () => {
  if (!menu.hidden) return close();

  setOpen(true);
  const stop = initRovingTabindex(menu, config) as HTMLElement | null;
  stop?.focus();
});
```

The cast is there because the stop is typed as an `Element`, which has no
`focus` method. <kbd class="kbd">↓</kbd> and <kbd class="kbd">↑</kbd> still open
the menu at its first and last items.

The APG pattern opens at the first item on <kbd class="kbd">Enter</kbd> and
<kbd class="kbd">Space</kbd>, so keep `rove` unless people often return to the
same item.
