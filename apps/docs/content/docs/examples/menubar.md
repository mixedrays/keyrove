---
# Live page: https://keyrove.pages.dev/docs/examples/menubar
title: Menubar
description: Move along a menubar and through its submenus with the arrow keys, cross from one submenu to the next item, and return to the item that opened it.
keywords: [menubar, submenu, application menu, aria-haspopup, aria-expanded]
titleTag: Accessible menubar with submenus and arrow keys — keyrove
group: Widget examples
order: 23.4
---

A menubar is a horizontal group, and each of its submenus is a vertical one.
Call `keyRove` for the group that holds focus, then again for the menubar when
the submenu has no use for the key. The widget supplies the ARIA roles, opening,
closing and what each item does.

- <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> move between _File_,
  _Edit_ and _View_, also from inside a submenu. If a submenu was open, the next
  one opens.
- <kbd class="kbd">↓</kbd>, <kbd class="kbd">Enter</kbd>,
  <kbd class="kbd">Space</kbd> or a click opens a submenu at its first item.
  <kbd class="kbd">↑</kbd> opens it at the last.
- <kbd class="kbd">Escape</kbd>, or picking an item, closes the submenu and
  returns focus to the item that opened it.
- <kbd class="kbd">Tab</kbd> closes the submenu and leaves the menubar. A press
  outside closes it too.

<div data-demo="menubar" data-demo-label="note menubar"></div>

```ts
import {
  followFocus,
  initRovingTabindex,
  keyRove,
  type KeyRoveOptions,
  matchesCombo,
  rove,
} from '@mixedrays/keyrove';

const menubar = document.querySelector<HTMLElement>('#note-menubar')!;

const opened = () =>
  menubar.querySelector<HTMLElement>('[aria-expanded="true"]');
const submenuOf = (item: Element) => item.nextElementSibling as HTMLElement;

const show = (shown: Element | null) => {
  for (const item of menubar.querySelectorAll('[aria-haspopup]')) {
    item.setAttribute('aria-expanded', String(item === shown));
    submenuOf(item).hidden = item !== shown;
  }
};

const config: KeyRoveOptions = {
  root: '[role="menubar"], [role="menu"]',
  items: ':scope > [role="none"] > [role="menuitem"]',
  loop: true,
  rovingTabindex: true,
  onMove: ({ to }) => {
    if (opened() && !to.closest('[role="menu"]')) show(to);
  },
};

const open = (item: Element, end: 'home' | 'end') => {
  show(item);
  rove(submenuOf(item), end, config);
};

const close = (options?: FocusOptions) => {
  opened()?.focus(options);
  show(null);
};

menubar.addEventListener('keydown', (e) => {
  if (e.repeat && e.key === 'Enter') e.preventDefault();

  const move =
    keyRove(e, config) ||
    keyRove(e, { ...config, root: '[role="menubar"]', from: opened() });
  if (move) return;

  const item = (e.target as Element).closest('[aria-haspopup]');
  const down = matchesCombo(e, 'ArrowDown');

  if (item && (down || matchesCombo(e, 'ArrowUp'))) {
    e.preventDefault();
    open(item, down ? 'home' : 'end');
  } else if (opened() && matchesCombo(e, 'Escape')) {
    e.preventDefault();
    close();
  } else if (matchesCombo(e, 'Tab, shift+Tab')) {
    close();
  }
});

menubar.addEventListener('click', (e) => {
  const item = (e.target as Element).closest('[role="menuitem"]');
  if (!item) return;

  const isParent = item.hasAttribute('aria-haspopup');
  if (isParent && !submenuOf(item).contains(document.activeElement)) {
    open(item, 'home');
  } else {
    close();
  }
});

menubar.addEventListener('focusin', (e) => followFocus(e, config));
menubar.addEventListener('focusout', (e) => {
  const next = e.relatedTarget as Node | null;
  if (next && !menubar.contains(next)) show(null);
});

document.addEventListener('pointerdown', (e) => {
  if (!menubar.contains(e.target as Node)) close({ preventScroll: true });
});

menubar.addEventListener('mousedown', (e) => e.preventDefault());

initRovingTabindex(menubar, config);
for (const submenu of menubar.querySelectorAll('[role="menu"]')) {
  initRovingTabindex(submenu, config);
}
```

## The pieces

- **The markup.** `role="menubar"` and `aria-label` on the list,
  `aria-haspopup="menu"` and `aria-expanded` on each item with a submenu, and
  `role="menu"` on the submenu right after it, as the
  [APG menubar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) asks.
  `role="none"` hides the list items between them. keyrove writes none of these,
  and positioning the submenus is up to your styles.
- **The groups.** `root` makes the menubar and every submenu a
  [group of its own](/docs/examples/nested-roots#the-nearest-root-wins), found
  by role. One listener serves them all. This code handles one level of submenus.
- **Orientation is an attribute.** Options apply to every group the listener
  serves, so `orientation: 'horizontal'` would turn the submenus sideways too.
  `data-keyrove-orientation="horizontal"` on the menubar configures only the
  menubar. The same goes for `keys`: rebind a move in one group with a
  [`*-key` attribute](/docs/api#keys) on that group.
- **One tab stop.** `initRovingTabindex` gives the menubar one, on the item last
  used, and `followFocus` moves it when closing a clicked submenu focuses its item. The
  submenus' own stops are out of reach while they're `hidden`, and
  <kbd class="kbd">Tab</kbd> closes them first.
- **Picking an item.** Run the item's action after `close()`, so an action that
  moves focus, such as opening a search field, keeps it.

Held <kbd class="kbd">Enter</kbd>, presses with the mouse and the ways a menu
closes work as in the
[menu button](/docs/examples/menu-button#closing-the-menu), including the
`[hidden]` rule your CSS needs when it gives the submenus a `display` value.

## Why `items` is scoped

A submenu sits inside the menubar, so `'[role="menuitem"]'` would match its
items as the menubar's own. With _File_ open, <kbd class="kbd">→</kbd> would go
to _New note_ instead of _Edit_. In a selector passed to `items`,
[`:scope`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:scope)
is the group's root, so each group gets the items directly under it.

While a submenu is `hidden` the wider selector seems to work, since hidden items
refuse focus and the move passes over them.

## Crossing to the next submenu

<kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> do nothing in a vertical
submenu, so the first `keyRove` returns `null` for them. The second call names
the menubar as the `root` and starts [`from`](/docs/api#from-and-focus) the item
whose submenu is open: from _Redo_, <kbd class="kbd">→</kbd> goes to _View_. It
reads the menubar's direction, so the arrows swap in a
[right-to-left](/docs/examples/horizontal-lists#right-to-left) menubar with no
extra code.

`onMove` then opens the submenu of the item it landed on, and leaves focus on
the item, as the APG pattern recommends. <kbd class="kbd">↓</kbd> enters it.

## Why not `enter` and `exit`

[`enter` and `exit`](/docs/examples/nested-roots#getting-in) move between an item
and a group **inside** it. In this markup the submenu is the item's sibling, so
`enter` on _File_ finds no group, and `exit` in its submenu has no item around it
and goes to the nearest one after it, _Edit_. `open` and `close` make both moves
instead.
