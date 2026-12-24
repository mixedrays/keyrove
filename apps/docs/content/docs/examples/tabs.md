---
# Live page: https://keyrove.pages.dev/docs/examples/tabs
title: Tabs
description: Build a tab list where the arrow keys wrap and select, Tab returns to the selected tab, and your widget supplies the ARIA roles and panels.
keywords: [tabs, tab list, tabpanel, aria-selected, roving tabindex]
titleTag: Accessible tabs with keyboard navigation — keyrove
group: Widget examples
order: 23.5
---

This tab list combines horizontal navigation, looping and roving tabindex.
The widget supplies the ARIA roles, the panels, selection and click handling.

- <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> move between tabs,
  wrap at the ends and select the tab they land on.
- <kbd class="kbd">Home</kbd> and <kbd class="kbd">End</kbd> select the first
  and last tabs.
- <kbd class="kbd">Tab</kbd> goes to the panel, and
  <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> back to the selected
  tab.

<div data-demo="tabs" data-demo-label="product information"></div>

```ts
import {
  followFocus,
  type GroupOptions,
  initRovingTabindex,
  keyRove,
} from '@mixedrays/keyrove';

const tabs = document.querySelector<HTMLElement>('#product-tabs')!;

const config: GroupOptions = {
  items: '[role="tab"]',
  orientation: 'horizontal',
  loop: true,
  rovingTabindex: true,
  preferred: '[aria-selected="true"]',
};

const select = (selected: Element) => {
  for (const tab of tabs.querySelectorAll('[role="tab"]')) {
    const panel = document.getElementById(tab.getAttribute('aria-controls')!)!;

    tab.setAttribute('aria-selected', String(tab === selected));
    panel.hidden = tab !== selected;
  }
};

tabs.addEventListener('keydown', (e) =>
  keyRove(e, { ...config, onMove: ({ to }) => select(to) }),
);

tabs.addEventListener('focusin', (e) => followFocus(e, config));
tabs.addEventListener('focusout', (e) => followFocus(e, config));

tabs.addEventListener('click', (e) => {
  const tab = (e.target as Element).closest<HTMLElement>('[role="tab"]');
  if (!tab) return;

  tab.focus();
  select(tab);
});

initRovingTabindex(tabs, config);
```

## The pieces

- **The markup.** `role="tablist"` and an `aria-label` on the container,
  `role="tab"`, `aria-selected` and `aria-controls` on each button, and
  `role="tabpanel"` and `aria-labelledby` on each panel, as the
  [APG tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) asks.
  keyrove writes none of it. These panels hold only text, so each has
  `tabindex="0"` to be reachable; leave it out of a panel that starts with a
  link or a field.
- **Navigation.** The [options](/docs/attributes-and-options#which-to-reach-for) find the
  tabs by role, so the markup needs no `data-keyrove-*` attributes. The arrows
  [follow the text direction](/docs/examples/horizontal-lists#right-to-left),
  and <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> still scroll the
  page. <kbd class="kbd">PageUp</kbd> and <kbd class="kbd">PageDown</kbd> move
  between tabs; add `keys: { pageUp: 'none', pageDown: 'none' }` to `config`
  to [leave them to the browser](/docs/examples/custom-keys) too.
- **The listener.** It sits on the tab list, not on an element around the
  panels, so an arrow pressed in a panel never moves to a tab.
- **Selection.** `onMove` runs after each move, and `select` updates
  `aria-selected` and shows the matching panel. Selection follows focus because
  this widget asks it to; [the two are separate states](/docs/introduction#focused-current-and-selected-items).
- **One tab stop.** `initRovingTabindex` gives the selected tab `tabindex="0"`
  and the others `-1`. `followFocus` moves the stop with focus, and
  `preferred` returns it to the selected tab when focus leaves. See
  [returning to the selected item](/docs/examples/roving-tabindex#returning-to-the-selected-item).
- **The mouse.** The click handler selects the tab. It also focuses it, because
  Safari doesn't focus a clicked button.

When other code selects a tab, such as a route change, call
`initRovingTabindex(tabs, config)` after `select`. While focus is outside the
tab list, it moves the stop to the newly selected tab.

## Manual activation

Selecting on every move suits panels that are already on the page. When showing
a panel takes a request, let the arrows move focus only, and leave selection to
<kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> or a click. Replace
the keydown listener above with one that has no `onMove`:

```ts
tabs.addEventListener('keydown', (e) => keyRove(e, config));
```

The browser turns <kbd class="kbd">Enter</kbd> and
<kbd class="kbd">Space</kbd> on a `<button>` into a click, so the click handler
covers all three. Tabs built from other elements need a key handler, like the
listbox's [`pick`](/docs/examples/listbox#the-pieces).

Focus can now be on a tab that isn't selected. <kbd class="kbd">Tab</kbd> from
there still goes to the selected tab's panel, and
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> back lands on the
selected tab.

## Vertical tabs

For tabs stacked in a column, set `orientation: 'vertical'` in `config` and
`aria-orientation="vertical"` on the tab list. <kbd class="kbd">↑</kbd> and
<kbd class="kbd">↓</kbd> then move between tabs. keyrove doesn't read the ARIA
attribute, so set both.
