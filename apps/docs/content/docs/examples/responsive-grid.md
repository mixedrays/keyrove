---
# Live page: https://keyrove.pages.dev/docs/examples/responsive-grid
title: Responsive grid
description: Move through a responsive CSS grid or wrapping layout with the arrow keys and one tab stop, reading the column count from the layout on each keypress.
keywords:
  [
    responsive grid,
    css grid,
    flex-wrap,
    breakpoints,
    column count,
    roving tabindex,
    month picker,
  ]
titleTag: Keyboard navigation for a responsive grid — keyrove
group: List and grid examples
order: 15
---

Set `data-keyrove-cols="auto"` on the grid container to read its column count
from CSS on each keypress that could move. Navigation then follows layout
changes without copying breakpoints into JavaScript. A wrapping layout without
grid tracks, such as a `flex-wrap` row, works too; see
[wrapping layouts](#wrapping-layouts).

```html title="Markup"
<div id="months" data-keyrove-cols="auto">
  <button data-keyrove-item>January</button>
  <button data-keyrove-item>February</button>
  …
</div>
```

```ts title="The call"
import { keyRove } from '@mixedrays/keyrove';

const months = document.querySelector<HTMLElement>('#months')!;
months.addEventListener('keydown', (e) => keyRove(e));
```

Or, where the markup is not yours, as an option:

```ts
keyRove(e, { items: 'button', cols: 'auto' });
```

## A month picker with one tab stop

This picker adds [roving tabindex](/docs/examples/roving-tabindex) to the
responsive grid, so its 12 buttons share one <kbd class="kbd">Tab</kbd> stop. A
[container query](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries)
lays them out in two, four or six columns. The picker supplies the buttons, their
ARIA and selection.

Drag the corner of the dashed frame or narrow the window, then try the keys:

- <kbd class="kbd">Tab</kbd> enters at _January_. Press it again, or
  <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>, to leave. Coming back
  lands on the month you left.
- <kbd class="kbd">↓</kbd> from _January_ moves to _July_ with six columns, to
  _May_ with four and to _March_ with two.
- <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> or a click selects a
  month. The arrows leave the selection alone.

<div data-demo="responsive" data-demo-label="month picker"></div>

```ts
import {
  followFocus,
  type GroupOptions,
  initRovingTabindex,
  keyRove,
} from '@mixedrays/keyrove';

const months = document.querySelector<HTMLElement>('#months')!;

const config: GroupOptions = {
  items: 'button',
  cols: 'auto',
  rovingTabindex: true,
};

months.addEventListener('keydown', (e) => keyRove(e, config));
months.addEventListener('focusin', (e) => followFocus(e, config));

months.addEventListener('click', (e) => {
  const selected = (e.target as Element).closest('button');
  if (!selected) return;

  selected.focus();
  for (const month of months.querySelectorAll('button')) {
    month.setAttribute('aria-pressed', String(month === selected));
  }
});

initRovingTabindex(months, config);
```

The markup with its `<style>` and this script are the whole picker.

- **`keyRove`** moves focus and the tab stop. It counts the columns on each
  press, so a resize needs no listener, and focus and the tab stop stay on their
  month. It leaves <kbd class="kbd">Tab</kbd>, <kbd class="kbd">Enter</kbd> and
  <kbd class="kbd">Space</kbd> to the browser. Keys pressed outside `#months`
  never reach the listener.
- **`initRovingTabindex`** gives _January_ `tabindex="0"` and the others `-1`.
  The markup has no `tabindex`, so each button is still a tab stop if the script
  doesn't run. Call it again
  [after a render](/docs/roving-setup#after-rendering) that may change the
  buttons.
- **`followFocus`** moves the tab stop when focus arrives another way, such as a
  click or `element.focus()`. Without it, <kbd class="kbd">Tab</kbd> would return
  to the month the arrows last reached.
- **The click handler** is the picker's own. The browser turns
  <kbd class="kbd">Enter</kbd> and <kbd class="kbd">Space</kbd> on a `<button>`
  into a click, so it covers all three. It also focuses the month, because
  Safari 16 and earlier don't focus a clicked button, even one with a
  `tabindex`. `followFocus` then moves the tab stop.

`cols: 'auto'` needs the grid container as the root, here the listener's element,
and one button per cell in DOM order. See [what auto counts](#what-auto-counts)
for spanning items and other layouts it can't follow.

To return <kbd class="kbd">Tab</kbd> to the selected month instead of the last
focused one, use
[`preferred`](/docs/examples/roving-tabindex#returning-to-the-selected-item) with
`'[aria-pressed="true"]'`. For the same setup in React, Vue or Svelte, use this
`config` in the [roving setup](/docs/roving-setup#in-react-vue-and-svelte)
components.

### What the picker supplies

keyrove moves focus and writes `tabindex`. It doesn't make the picker accessible
by itself:

- **A name and a state.** `role="group"` with an `aria-label` names the set, and
  `aria-pressed` says which month is selected. keyrove writes neither. Don't use
  `aria-selected` here: ARIA doesn't support it on a button.
- **A hint about the arrows.** `role="group"` doesn't tell a screen reader that
  arrow keys move between the months, and <kbd class="kbd">Tab</kbd> reaches only
  one of them. Say so in text near the picker, or build it as a widget people
  already use with the arrows, such as a [listbox](/docs/examples/listbox) or a
  [radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/), with all of
  that widget's roles and keys.
- **Two visible states.** Focus and selection can be on different months, so each
  needs its own look. The stylesheet marks the selected month and keeps the
  browser's focus ring.

## Counted on every keypress

`auto` reads the root's computed `grid-template-columns` during each call, or,
where that has no tracks to count, the positions of the items on the first
line. No resize listener or observer is needed to keep the count current.

Only a press that could move reads the layout: an arrow, Home/End, a page key,
or a key a move is bound to. Any other key, and a focus key, reads none, so
typing into typeahead never asks the browser for the layout.

## The stylesheet owns the breakpoints

The picker's wrapper declares itself a container with
`container-type: inline-size`; the grid inside sets `--cols` and lays itself out with
`grid-template-columns: repeat(var(--cols), minmax(0, 1fr))`; each `@container`
rule changes the property and nothing else. Add a breakpoint, or move one, and
navigation follows without a JavaScript edit.

The query measures the wrapper's width, so the grid also adapts when placed in a
sidebar. The wrapper is the query container because an element cannot query its
own size.

## When the count is implicit

A grid built on `repeat(auto-fill, minmax(8rem, 1fr))` never states a count;
the browser decides how many tracks fit. `auto` needs nothing more for it: the
computed value lists the tracks the browser made, so they are counted the same
way.

## What auto counts

- On a CSS grid, the root must be the grid container, with one item per cell
  in DOM order. Each item must span one track. Spanning items, subgrids and
  row wrappers do not match this navigation model, including when `items`
  selects descendants.
- Named lines, such as `[full-start]`, are not counted as columns.
- If the computed value does not resolve to a list of pixel track sizes — a
  flex container, a block of inline-block items, or a grid that is not laid
  out — `auto` counts the items on the first line instead; see
  [wrapping layouts](#wrapping-layouts). Where nothing is laid out at all, as
  in jsdom, that count is one and the group navigates as a list.

## Wrapping layouts

A `flex-wrap` row, or inline-block items in a block container, has no track
list, so `auto` counts the items laid out on the first line: from the first
item, every item that starts above the first item's bottom edge. Items of
different heights centered on one line (`align-items: center`) count as that
line. Only the first line is measured, plus one item, so the cost grows with
the column count rather than with the group.

```html
<div data-keyrove-cols="auto" style="display: flex; flex-wrap: wrap">
  <button data-keyrove-item>…</button>
  …
</div>
```

The count follows the layout. A card gallery whose cards wrap by width folds
by however many fit, without a stylesheet stating the number. Some outcomes
follow from it:

- A single-line flex row is a one-row grid of all its items, so its next and
  previous keys are <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd>, and
  <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> are row moves with
  nowhere to go. For a toolbar, use `data-keyrove-orientation="horizontal"`
  rather than `auto`.
- A `flex-direction: column` root stacks its items, so its first line holds
  one and it stays a list.
- The item sequence is document order. `flex-direction: row-reverse`,
  `wrap-reverse` and `order` change only what is on screen, so the fold no
  longer matches it.
- An item with no box, such as one with `display: none`, ends the count: it
  takes no place on screen but keeps one in the sequence. Leave hidden items
  out of a wrapping group's items, with `items` or by removing the item
  attribute.
- The first line is counted from the first item, skipped and disabled items
  included, as both keep their place in the fold.

## When the first line is not representative

Where the first line holds a different number of items from the rest, such as
a wide featured card at the start, count the columns yourself and copy the
count in right before the call. Here the stylesheet publishes it as `--cols`:

```ts
months.addEventListener('keydown', (e) => {
  months.setAttribute(
    'data-keyrove-cols',
    getComputedStyle(months).getPropertyValue('--cols'),
  );
  keyRove(e);
});
```

keyrove reads the attribute fresh on every keypress, so refreshing it in the
same handler is all the synchronization this needs. If something else needs
the attribute between keypresses, such as a test asserting on it, a
`ResizeObserver` on the container can make the same copy whenever the size
changes.

The [month picker](#a-month-picker-with-one-tab-stop) sets `cols` as an option,
which overrides the attribute. There, pass the count to the call instead:
`keyRove(e, { ...config, cols })`.
