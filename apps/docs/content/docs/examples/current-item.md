---
# Live page: https://keyrove.pages.dev/docs/examples/current-item
title: Current and selected items
description: Track the current item as focus moves and keep the selected one separately, so arrowing can preview a choice before Enter makes it.
keywords: [current item, selected item, aria-selected, onMove, preview]
titleTag: Separate the current item from the selected one — keyrove
group: Widget examples
order: 23.2
---

The current item is where the next arrow starts, and the selected item is the
one the user chose. They are [separate from each other and from
focus](/docs/introduction#focused-current-and-selected-items), so a widget can
combine them as it needs. This theme picker keeps both as its own state: it
previews the current theme and applies the selected one.

- <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> change the theme being
  previewed. The one in use stays.
- <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> or a click puts
  the current theme in use.
- <kbd class="kbd">Tab</kbd> away without choosing, and the preview returns to
  the theme in use.

<div data-demo="current-item" data-demo-label="theme"></div>

```ts
import { followFocus, keyRove, matchesCombo } from '@mixedrays/keyrove';

const themes = document.querySelector<HTMLElement>('#themes')!;
const config = { preferred: '[aria-selected="true"]' };

let current = themes.querySelector('[aria-selected="true"]')!;

const setCurrent = (theme: Element) => {
  current = theme;
  document.querySelector('#previewed-theme')!.textContent = theme.textContent;
};

const setSelected = (theme: Element) => {
  for (const each of themes.querySelectorAll('[role="option"]')) {
    each.setAttribute('aria-selected', String(each === theme));
  }
  document.querySelector('#used-theme')!.textContent = theme.textContent;
};

const follow = (e: FocusEvent) => {
  const theme = followFocus(e, config);
  if (theme) setCurrent(theme);
};

themes.addEventListener('focusin', follow);
themes.addEventListener('focusout', follow);

themes.addEventListener('keydown', (e) => {
  if (keyRove(e) || !matchesCombo(e, 'Space, Enter')) return;

  e.preventDefault();
  setSelected(current);
});

themes.addEventListener('click', (e) => {
  const theme = (e.target as Element).closest('[role="option"]');
  if (theme) setSelected(theme);
});
```

## The pieces

- **The current item.** `followFocus` moves the roving tab stop with focus and
  returns the item that now holds it. Saving that item covers the arrows, a
  click and `element.focus()` alike.
- **The selected item.** It lives in `aria-selected`, which only `setSelected`
  changes. keyrove never writes it.
- **Leaving the list.** `preferred` names the selected item, so `followFocus`
  gives it the tab stop back when focus leaves, and returns it. The preview
  ends there, and <kbd class="kbd">Tab</kbd> returns to the theme in use. Leave
  out the `focusout` listener to keep the current item instead.

`current` is a copy. Assigning to it doesn't move anything: the next arrow
still starts from the focused item. To move from code, call
[`rove`](/docs/api#rove-element-action-options) or `element.focus()`.

## Reading the current item from a move

When only keyboard moves matter, save the item in `onMove` and leave
`followFocus` out:

```ts
themes.addEventListener('keydown', (e) =>
  keyRove(e, { onMove: ({ to }) => setCurrent(to) }),
);
```

`onMove` also says how the move was made (`action`) and where it started
(`from`). `keyRove` returns the same object, so `keyRove(e)?.to` works too; it
is `null` when a key had nowhere to go.

## Which states you need

Start with focus and add a state when the widget needs it.

| The widget needs                                  | Do this                                                                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Focus that moves                                  | Call [`keyRove`](/docs/examples/basic). There is no other state to keep.                              |
| A current item, to preview it or show its details | Save what `followFocus` returns, or `to` from `onMove`.                                               |
| A selection that follows the current item         | [Select in `onMove`](/docs/examples/listbox#selection-that-follows-focus).                            |
| A selection made separately                       | Set it from <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> and clicks, as here.           |
| A current item while focus stays somewhere else   | Pass it as `from` with `focus: false`, as the [command palette](/docs/examples/command-palette) does. |
