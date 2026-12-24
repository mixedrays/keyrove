---
# Live page: https://keyrove.pages.dev/docs/examples/current-item
title: Current and selected items
description: Move focus without changing the selection. Preview a theme before applying it, or select several labels on an issue.
keywords:
  [current item, selected item, aria-selected, multi-select, onMove, preview]
titleTag: Current and selected items in a listbox — keyrove
group: Widget examples
order: 23.2
---

The current item is where the next arrow starts, and the selected item is the
one the user chose. They are [separate from each other and from
focus](/docs/focused-current-selected), so a widget can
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

## Multiple selected items

An issue can have several labels, but only one label is current.
_Documentation_ and _Help wanted_ start selected.

- Use <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> to move between
  labels. The check marks stay put.
- Press <kbd class="kbd">Space</kbd> or <kbd class="kbd">Enter</kbd> to
  toggle the current label, or click a label to toggle it.
- Hold <kbd class="kbd">Shift</kbd> and use the arrows,
  <kbd class="kbd">Home</kbd> or <kbd class="kbd">End</kbd> to select a
  range. Reverse direction to shrink it.
- <kbd class="kbd">Shift</kbd>+click selects through the label you click.
  <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Space</kbd> selects through
  the current label.
- <kbd class="kbd">Tab</kbd> away and back to return to the first selected
  label. If you clear every label, you return to the last one you focused.

<div data-demo="multi-select" data-demo-label="issue labels" data-demo-class="select-none"></div>

```ts
import { followFocus, keyRove, matchesCombo } from '@mixedrays/keyrove';

const labels = document.querySelector<HTMLElement>('#issue-labels')!;
const selected = '[aria-selected="true"]';
let anchor: Element | null = null;

const pick = (label: Element, extend: boolean) => {
  if (!extend) {
    anchor = label;
    label.setAttribute('aria-selected', String(!label.matches(selected)));
    return;
  }

  anchor ??= labels.querySelector(selected) ?? label;
  const options = [...labels.querySelectorAll('[role="option"]')];
  const [first, last] = [options.indexOf(anchor), options.indexOf(label)].sort(
    (a, b) => a - b,
  );
  options.forEach((each, i) => {
    each.setAttribute('aria-selected', String(i >= first && i <= last));
  });
};

const follow = (e: FocusEvent) => followFocus(e, { preferred: selected });
labels.addEventListener('focusin', follow);
labels.addEventListener('focusout', follow);
labels.addEventListener('click', (e) => {
  const label = (e.target as Element).closest('[role="option"]');
  if (label) pick(label, e.shiftKey);
});

labels.addEventListener('keydown', (e) => {
  const move = keyRove(e);
  if (move?.extend && move.to) {
    anchor ??= move.from;
    pick(move.to, true);
  }
  if (move || !matchesCombo(e, 'Space, Enter, Shift+Space')) return;

  const label = (e.target as Element).closest('[role="option"]');
  if (!label) return;
  e.preventDefault();
  if (!e.repeat) pick(label, e.shiftKey);
});
```

`data-keyrove-extend` makes [moves with Shift](/docs/api#extending-with-shift)
report `extend: true`. The picker replaces the selection with the range
between the anchor and the current label. Toggling a label makes it the new
anchor.

If you start a range before toggling a label, the first move with
<kbd class="kbd">Shift</kbd> anchors it where focus started.
<kbd class="kbd">Shift</kbd>+click or
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Space</kbd> uses the first
selected label as the initial anchor.
