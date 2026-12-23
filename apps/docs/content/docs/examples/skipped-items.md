---
# Live page: https://keyrove.pages.dev/docs/examples/skipped-items
title: Skipped items
description: Skip headings and unavailable items during keyboard navigation, and keep a grid's cells in their columns around skipped and disabled ones.
keywords: [skipped items, disabled elements, headings]
titleTag: Skipping disabled items and headings — keyrove
group: Examples
order: 17
---

Add `data-keyrove-skip` to pass over an item during navigation while keeping
its position in the sequence. Try the arrows here: focus skips the headings.

<div data-demo="skip" data-demo-label="file finder"></div>

The headings keep `data-keyrove-item` and add `data-keyrove-skip`. Removing
`data-keyrove-item` also excludes a heading from a list, but in a grid it
shifts the positions of later cells. A skipped cell keeps its slot, and so does
a [disabled one](#disabled-elements).

Skipping does not remove an item's native <kbd class="kbd">Tab</kbd> stop; set its tabindex as
needed. An explicit `focusKeys` mapping can still reach a skipped target;
see [configuration differences](/docs/attributes-and-options#configuration-differences).

## Hidden items

A hidden or inert item that is not skipped does not block the arrows: a move
tries to focus it and, when it refuses, passes over it to the next item it
would reach. Skipping hidden items is still recommended. A move then never
tries to focus them, which saves time on a long run such as a collapsed branch
of many rows, and typeahead and roving initialization pass over them too.
Without `skip`, `initRovingTabindex` can leave the tab stop on a hidden item,
and <kbd class="kbd">Tab</kbd> then passes over the group.

An item removed from the DOM needs no `skip`, since it is no longer an item. A
tree that unmounts a closed folder's rows, like the
[tree view's React version](/docs/examples/tree-view#in-react-flattened-rows),
has nothing to skip.

## Disabled elements

Anything carrying the `disabled` attribute is passed over automatically, with no
`data-keyrove-skip` needed. So is a control a `<fieldset disabled>` disables,
since it matches `:disabled`:

```html
<button data-keyrove-item tabindex="0">Rename</button>
<button data-keyrove-item disabled>Delete</button>
<button data-keyrove-item tabindex="0">Duplicate</button>
```

In a grid, a disabled cell keeps its slot, so the blocked dates of a calendar
leave the other dates in their columns. A disabled cell hidden with
`display: none` keeps one too, though it takes no place on screen, so leave it
out of the group's items. A disabled item inside another cell, such as one in a
[nested root](/docs/examples/nested-roots#the-outer-group-still-sees-the-inner-items),
also takes a slot of its own, as an enabled one does. In a list, a disabled item
leaves the sequence and doesn't count toward a
[page jump](/docs/examples/basic#page-length), while a skipped one does.

Native `disabled` behavior applies only to supported form controls. For a `<li>`
or `<div>`, use `aria-disabled="true"` with `data-keyrove-skip` instead. keyrove
does not write ARIA states or prevent your activation handlers from running.

To keep an `aria-disabled` control reachable by arrow keys, as the APG toolbar
and menu patterns recommend, leave out `data-keyrove-skip`. In a
[roving group](/docs/examples/roving-tabindex), pass
[`eligible`](/docs/api#initrovingtabindex-root-options) to
`initRovingTabindex` so the tab stop starts on a control that works:

```ts
initRovingTabindex(toolbar, { eligible: ':not([aria-disabled="true"])' });
```

## <kbd class="kbd">Home</kbd> and <kbd class="kbd">End</kbd>

<kbd class="kbd">Home</kbd> and <kbd class="kbd">End</kbd> respect skipping too:
they land on the first and last _navigable_ items, not on a leading heading or a
trailing separator.

If every item is skipped, no move lands anywhere. Arrows pressed from outside
the group keep their browser default, and keys pressed from a focused item are
consumed without moving. Typeahead behaves the same way. In a
[roving group](/docs/examples/roving-tabindex), `initRovingTabindex` still
gives the first skipped item the tab stop, so <kbd class="kbd">Tab</kbd> reaches a toolbar whose
controls are all unavailable for now. See [the edge rules](/docs/api#edges-and-looping).
