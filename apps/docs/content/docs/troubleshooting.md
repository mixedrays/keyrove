---
# Live page: https://keyrove.pages.dev/docs/troubleshooting
title: Troubleshooting
description: Find out why a key does nothing, focus lands on the wrong item, or Tab stops in the wrong place, starting from what keyRove returns.
keywords: [troubleshooting, debugging, arrow keys not working, focus lost]
titleTag: Fixing keyboard navigation that doesn't work — keyrove
group: Guide
order: 3.6
---

Start with what `keyRove` returns:

```ts
list.addEventListener('keydown', (e) => console.log(keyRove(e)));
```

- **Nothing is logged:** the listener never heard the key. Attach it to an
  element that contains the items, and check that focus is inside it.
- **`null`:** keyrove [left the key alone](#the-key-is-left-alone).
- **`to: null`:** the key was consumed, but
  [focus had nowhere to go](#the-key-is-consumed-but-focus-stays).
- **`to` is an element:** focus moved. If it's the wrong one, see
  [the wrong item](#focus-lands-on-the-wrong-item).

## The key is left alone

- **The group has no items.** Check that the `items` selector matches inside the
  root, or that the items carry `data-keyrove-item`.
- **The items can't take focus.** Give each one a `tabindex`, or use an element
  that has focus natively, such as a button.
- **Focus isn't on an item.** Only arrows and [focus keys](/docs/examples/focus-keys)
  enter a group. <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd> and the
  page keys work once an item has focus.
- **The binding is a character.** Bindings are
  [codes](/docs/examples/custom-keys#codes-not-keys): `KeyJ`, not `j`.
- **A modifier is held.** `KeyJ` doesn't match
  <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">J</kbd>. Matching is
  [exact](/docs/api#combos).
- **The default was replaced.** A binding takes the arrow's place. List both to
  keep it: [`ArrowDown, KeyJ`](/docs/examples/custom-keys#several-keys-for-one-move).
- **Focus is in a text field,** a select or editable content. They
  [keep their keys](/docs/examples/editable-targets).
- **Focus is in a nested root.** Only that root's bindings
  [apply there](/docs/examples/nested-roots#getting-back-out).
- **Another handler ran first** and called `preventDefault()`. Log
  `e.defaultPrevented` before the call.
- **A screen reader took the key.** In browse mode the arrows read the page and
  never reach it. Give the widget its role, such as `listbox` or `menu`, so the
  screen reader passes them on.

## The key is consumed, but focus stays

- **The list ends there.** Add [`data-keyrove-loop`](/docs/examples/looping-lists)
  to wrap.
- **No other item can take focus.** They have no `tabindex`, or they are all
  [skipped, disabled or hidden](/docs/examples/skipped-items).
- **A [focus key](/docs/examples/focus-keys#item-or-not) names an element that
  can't take focus.** A panel needs `tabindex="-1"`.

## Focus lands on the wrong item

- **Another root is nearer.** The group belongs to the
  [nearest root](/docs/api#roots) at or above the focused element, even one
  above your listener.
- **An outer list walks into an inner one.** A nested root's items are
  [part of the outer order](/docs/examples/nested-roots#the-outer-group-still-sees-the-inner-items).
  Use sibling roots to keep them apart.
- **The column count is off.** `data-keyrove-cols` has to match the layout. Use
  [`auto`](/docs/examples/responsive-grid) when the layout changes.
- **CSS changed the order.** Moves follow DOM order, so `order` and
  `row-reverse` change the screen, not the sequence.

## Tab stops in the wrong place

- **<kbd class="kbd">Tab</kbd> visits every item.** That is the default. Use
  [roving tabindex](/docs/examples/roving-tabindex) for one stop.
- **<kbd class="kbd">Tab</kbd> skips the group.** No item has `tabindex="0"`.
  Call [`initRovingTabindex`](/docs/api#initrovingtabindex-root-options) after
  each render that may change the items.
- **The group has two stops.** Your framework is writing `tabindex` too.
  [Let keyrove own it](/docs/roving-setup#let-keyrove-own-the-tab-stop).
- **<kbd class="kbd">Tab</kbd> returns to an old item after a click.** Attach
  [`followFocus`](/docs/api#followfocus-event-options) to `focusin`.

## Focus is lost after a change

Removing, moving or re-rendering the focused item drops focus to `<body>`. Wrap
the change in [`captureFocus`](/docs/api#capturefocus-root-options).

## Typeahead finds nothing

- **Only the last letter counts.** The handler is being created on every press
  or render. [Create it once](/docs/examples/typeahead#why-a-factory).
- **A letter moves focus instead.** It is bound to a move, and `keyRove` runs
  first.
- **The label starts with something else,** such as an icon's text. Name it with
  [`data-keyrove-typeahead`](/docs/examples/typeahead#when-the-text-is-not-the-label).

If none of this helps, open an
[issue](https://github.com/mixedrays/keyrove/issues) with the markup, the
handler call and what `keyRove` returned.
