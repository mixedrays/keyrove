---
# Live page: https://keyrove.pages.dev/docs/examples/listbox
title: Listbox
description: Build a single-select listbox with keyboard navigation, typeahead, roving tabindex and explicit selection, while your widget supplies the ARIA roles.
keywords: [listbox, single select, aria-selected, typeahead, roving tabindex]
titleTag: Accessible listbox with keyboard navigation — keyrove
group: Widget examples
order: 23
---

This single-select listbox combines navigation, roving tabindex and typeahead.
The widget supplies ARIA roles, selection and click handling. The arrows move
focus and leave the selection alone, since
[the two are separate states](/docs/focused-current-selected).

<kbd class="kbd">Tab</kbd> into it and arrow around, type a first letter to
jump, then press <kbd class="kbd">Enter</kbd> to pick. <kbd class="kbd">Space</kbd> also selects
when typeahead is inactive; wait 500 ms after typing to use it. Clicking picks
too. <kbd class="kbd">Tab</kbd> away and back, and focus returns to the
selected option.

<div data-demo="listbox" data-demo-label="assignee"></div>

```ts
import {
  createTypeahead,
  followFocus,
  keyRove,
  matchesCombo,
} from '@mixedrays/keyrove';

const listbox = document.querySelector<HTMLElement>('#assignee')!;
const typeahead = createTypeahead();
const config = { preferred: '[aria-selected="true"]' };

const select = (option: Element) => {
  for (const each of listbox.querySelectorAll('[role="option"]')) {
    each.setAttribute('aria-selected', String(each === option));
  }
};

const pick = (e: KeyboardEvent) => {
  if (!matchesCombo(e, 'Space, Enter')) return null;

  const option = (e.target as Element).closest('[role="option"]');
  if (!option) return null;

  e.preventDefault();
  select(option);

  return option;
};

listbox.addEventListener('keydown', (e) => {
  keyRove(e) || typeahead(e) || pick(e);
});

listbox.addEventListener('focusin', (e) => followFocus(e, config));
listbox.addEventListener('focusout', (e) => followFocus(e, config));

listbox.addEventListener('click', (e) => {
  const option = (e.target as Element).closest('[role="option"]');
  if (option) select(option);
});
```

The readout tells selection from focus movement by its verb:
<kbd class="kbd">↓</kbd> from _Ada Lovelace_ reads _next → Alan Turing_, and
<kbd class="kbd">Enter</kbd> then reads _selected → Alan Turing_.

## The pieces

- **The markup.** `role="listbox"` on the list, `role="option"` and
  `aria-selected` on every item, `aria-label` on the widget. This is what makes
  it a listbox to assistive technology, and keyrove neither reads nor writes
  any of it: roles and states are
  [left to you](/docs/introduction#what-it-leaves-to-you) because what they
  should say depends on the widget.
- **Navigation.** `data-keyrove-item` on every option and `keyRove` first in
  the chain. The arrows, <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd>
  and the page keys come with the [basic list](/docs/examples/basic), and they
  are the keys the
  [APG listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)
  asks for. A listbox does not wrap, so there is no `data-keyrove-loop`.
- **One tab stop.** `data-keyrove-roving-tabindex` on every option,
  `tabindex="0"` on the selected one and `-1` on the rest, so
  <kbd class="kbd">Tab</kbd> treats the whole list as one control.
  [Roving tabindex](/docs/examples/roving-tabindex) is the arrangement the APG
  describes for a composite widget, and keyrove carries the stop from here on.
  Options rendered from data can leave the `tabindex` out and have
  `initRovingTabindex` set the stop from the selection instead:
  `initRovingTabindex(listbox, { initial: listbox.querySelector('[aria-selected="true"]') })`.
- **Returning to the selection.** `followFocus` on `focusout`, with
  `preferred` naming the selected option, returns the stop to it each time
  focus leaves the list, so <kbd class="kbd">Tab</kbd> back in lands on the
  selection, as the APG listbox pattern asks, rather than on the option you
  last arrowed to. See
  [returning to the selected item](/docs/examples/roving-tabindex#returning-to-the-selected-item).
- **Typeahead.** `createTypeahead()` second in the chain, after navigation and
  before the widget's own keys, so a letter jumps and a bound key never becomes
  typing. See [typeahead](/docs/examples/typeahead).
- **Picking.** `pick` runs after navigation and typeahead. It uses
  `matchesCombo` for exact <kbd class="kbd">Space</kbd>/<kbd class="kbd">Enter</kbd> matching, so <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Space</kbd> remains
  unhandled. It returns `null` for other keys, allowing another handler to
  follow it. Typeahead consumes <kbd class="kbd">Space</kbd> while you're typing a label;
  after the 500 ms reset, `pick` handles it.
- **The mouse.** `followFocus` updates the roving stop on `focusin`, including
  focus from clicks or code. The click handler then selects the option.

## Selection that follows focus

To select each option as keyboard navigation or typeahead focuses it, pass
`onMove` to both handlers. Replace the keydown chain above with:

```ts
const onMove = ({ to }: { to: Element }) => select(to);

const typeahead = createTypeahead({ onMove });

listbox.addEventListener('keydown', (e) => {
  keyRove(e, { onMove }) || typeahead(e);
});
```

Use selection on focus for cheap, reversible changes such as filtering or
sorting. Keep explicit selection when it submits a form or loads a page.
`onMove` covers these handlers' moves; the separate click, `focusin` and
`focusout` listeners still handle pointer selection and the tab stop.

## Range selection with Shift

A multi-select listbox extends its selection with
<kbd class="kbd">Shift</kbd>. Add `aria-multiselectable="true"` and
`data-keyrove-extend` to the list. <kbd class="kbd">Shift</kbd>+<kbd class="kbd">↓</kbd>
and <kbd class="kbd">Shift</kbd>+<kbd class="kbd">↑</kbd> then move as the
plain arrows do, and <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Home</kbd>,
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">End</kbd> and their
<kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Shift</kbd> forms go to the ends.
Each of those moves reports `extend: true`.

```html
<ul
  id="assignee"
  role="listbox"
  aria-label="Assignees"
  aria-multiselectable="true"
  data-keyrove-extend
>
  <li
    role="option"
    aria-selected="false"
    data-keyrove-item
    data-keyrove-roving-tabindex
    tabindex="0"
  >
    Ada Lovelace
  </li>
  <li
    role="option"
    aria-selected="false"
    data-keyrove-item
    data-keyrove-roving-tabindex
    tabindex="-1"
  >
    Alan Turing
  </li>
  <li
    role="option"
    aria-selected="false"
    data-keyrove-item
    data-keyrove-roving-tabindex
    tabindex="-1"
  >
    Grace Hopper
  </li>
</ul>
```

The widget keeps the anchor: the option last toggled. Replace `select` and the
keydown and click listeners above with these, and have `pick` call `toggle`
instead of `select`:

```ts
let anchor: Element | null = null;

const toggle = (option: Element) => {
  anchor = option;
  option.setAttribute(
    'aria-selected',
    String(option.getAttribute('aria-selected') !== 'true'),
  );
};

const selectTo = (option: Element) => {
  const options = [...listbox.querySelectorAll('[role="option"]')];
  const [first, last] = [
    options.indexOf(anchor ?? option),
    options.indexOf(option),
  ].sort((a, b) => a - b);

  options.forEach((each, i) => {
    each.setAttribute('aria-selected', String(i >= first && i <= last));
  });
};

const onMove = ({ to, extend }: { to: Element; extend: boolean }) => {
  if (extend) selectTo(to);
};

listbox.addEventListener('keydown', (e) => {
  keyRove(e, { onMove }) || typeahead(e) || pick(e);
});

listbox.addEventListener('click', (e) => {
  const option = (e.target as Element).closest('[role="option"]');
  if (!option) return;

  if (e.shiftKey) selectTo(option);
  else toggle(option);
});
```

A move without <kbd class="kbd">Shift</kbd> reports `extend: false` and leaves
the selection alone. <kbd class="kbd">Shift</kbd>+click is the click
handler's: the browser focuses the clicked option, `followFocus` moves the
tab stop to it, and the handler reads `e.shiftKey` to extend from the anchor.
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Space</kbd> and
<kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">A</kbd> are activation keys, so
they belong in `pick` too. See
[extending with Shift](/docs/api#extending-with-shift) for every key.

## Variations

- **Multi-select.** Add `aria-multiselectable="true"` to the list and make
  `pick` toggle the focused option's `aria-selected` instead of moving a single
  selection. Nothing about navigation changes, and the stop returns to the
  first selected option. Try the
  [issue label picker](/docs/examples/current-item#multiple-selected-items).
- **A grid of options.** `data-keyrove-cols` adds
  [grid navigation](/docs/examples/grid). For an ARIA grid, use `role="grid"`
  with rows and cells (`role="row"` and `role="gridcell"`) and implement
  selection for those cells. The key handler chain can stay the same.
- **A preview.** To show the option being arrowed over apart from the selected
  one, keep [both as your own state](/docs/examples/current-item).
- **`aria-activedescendant`.** The other listbox model keeps focus on the
  container and names the current option with `aria-activedescendant`. Pass
  that option as `from` with `focus: false`; see
  [a list that holds focus itself](/docs/examples/command-palette#a-list-that-holds-focus-itself).
