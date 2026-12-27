---
# Live page: https://keyrove.pages.dev/docs/api
title: API reference
description: Reference for keyRove, rove, the typeahead and roving tabindex helpers, key bindings, focus behavior, data attributes and every exported TypeScript type.
keywords:
  [api reference, keyRove, rove, createTypeahead, treeBranch, typescript types]
group: Guide
order: 4
---

| Export                                                                   | Purpose                                           |
| ------------------------------------------------------------------------ | ------------------------------------------------- |
| [`keyRove(event, options?)`](#keyrove-event-options)                     | Handles a keydown and reports the focus move.     |
| [`options`](#options)                                                    | Configures the group in JavaScript.               |
| [`rove(element, action, options?)`](#rove-element-action-options)        | Moves focus by action name, without a keypress.   |
| [`createTypeahead(options?)`](#createtypeahead-options)                  | Creates a type-to-focus handler.                  |
| [`treeBranch(event, options)`](#treebranch-event-options)                | Opens, closes and climbs a tree on ← and →.       |
| [`matchesCombo(event, combo)`](#matchescombo-event-combo)                | Tests a key combination in your own handlers.     |
| [`initRovingTabindex(root, options?)`](#initrovingtabindex-root-options) | Initializes or repairs a group's roving tab stop. |
| [`followFocus(event, options?)`](#followfocus-event-options)             | Updates the roving tab stop as focus moves.       |
| [`captureFocus(root, options?)`](#capturefocus-root-options)             | Keeps focus on an item that moves or is removed.  |
| [`toggleTabIndex({ root, isActive })`](#toggletabindex-root-isactive)    | Deprecated. Sets one element's `tabindex`.        |
| [`data-keyrove-*`](#attributes)                                          | Configures items and roots in markup.             |
| [`KEYROVE_ATTR_*`](#constants)                                           | Constants for attribute names.                    |
| [Types](#types)                                                          | Event, configuration and result types.            |

## Which function?

- **Arrows, <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd> and page keys in a group**: [`keyRove`](#keyrove-event-options) on `keydown`.
- **A move without a keypress**, from an on-screen button or a gamepad: [`rove`](#rove-element-action-options), which takes an action name such as `'next'` where `keyRove` takes the event.
- **A current item that moves while focus stays elsewhere**, as in a combobox or a [command palette](/docs/examples/command-palette): `keyRove` or `rove` with [`from` and `focus: false`](#from-and-focus).
- **Typing a label to focus an item**: [`createTypeahead`](#createtypeahead-options), called when `keyRove` returns `null`.
- **One tab stop for the group**: [`initRovingTabindex`](#initrovingtabindex-root-options) after rendering and [`followFocus`](#followfocus-event-options) on `focusin`. See [roving setup](/docs/roving-setup) for vanilla JavaScript, React, Vue and Svelte.
- **Focus after the focused item moves or is removed**: [`captureFocus`](#capturefocus-root-options) before the change, and the function it returns after the render. See [after removing the focused item](/docs/roving-setup#after-removing-the-focused-item), [after moving it](/docs/roving-setup#after-moving-the-focused-item) and [rearrangeable lists](/docs/examples/rearrangeable-lists).
- **<kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> in a tree**: [`treeBranch`](#treebranch-event-options), called when `keyRove` returns `null`, with your code to open and close branches.
- **Your own keys**, such as <kbd class="kbd">Enter</kbd> or <kbd class="kbd">Space</kbd>: [`matchesCombo`](#matchescombo-event-combo) in your handler.

## keyRove(event, options?)

Handles one keydown: reads the event's `code`, finds the item the key resolves
to within the event's navigation root, focuses it, and calls `preventDefault()`.

```ts
import { keyRove } from '@mixedrays/keyrove';

list.addEventListener('keydown', (e) => keyRove(e));
```

| Parameter | Type                                | Required | Description                                                            |
| --------- | ----------------------------------- | -------- | ---------------------------------------------------------------------- |
| `event`   | [`KeyRoveEvent`](#keyroveevent)     | Yes      | The keydown. Native and framework events both qualify.                 |
| `options` | [`KeyRoveOptions`](#keyroveoptions) | No       | Group settings, `from`, `focus` and `onMove`; see [options](#options). |

Returns a [`MoveResult`](#moveaction-moveresult-move), or `null` when the key
is not keyrove's; see [return value](#return-value).

### Keys

Items form a sequence in DOM order. `next` and `prev` move one item. In a
grid, `cols` divides that sequence into rows, and `next-row`/`prev-row` move
one row in the same column, with an exception for a [short last row](#edges-and-looping).
Each move has a `*-key` attribute on the root.

In a list:

| Default key | Bound by                     | Moves                       |
| ----------- | ---------------------------- | --------------------------- |
| `ArrowDown` | `data-keyrove-next-key`      | Next item                   |
| `ArrowUp`   | `data-keyrove-prev-key`      | Previous item               |
| `Home`      | `data-keyrove-home-key`      | First navigable item        |
| `End`       | `data-keyrove-end-key`       | Last navigable item         |
| `PageDown`  | `data-keyrove-page-down-key` | Forward `page-length` items |
| `PageUp`    | `data-keyrove-page-up-key`   | Back `page-length` items    |

`data-keyrove-orientation` changes the next and prev defaults: `ArrowRight`
and `ArrowLeft` in a horizontal list, all four arrows in a `both` list. The
left and right arrows follow the [reading direction](#horizontal-groups-and-rtl).

In a grid (`data-keyrove-cols` above 1; defaults shown for LTR, the cell arrows
follow the [reading direction](#horizontal-groups-and-rtl)):

| Default key  | Bound by                     | Moves                              |
| ------------ | ---------------------------- | ---------------------------------- |
| `ArrowRight` | `data-keyrove-next-key`      | Next cell, flowing across row ends |
| `ArrowLeft`  | `data-keyrove-prev-key`      | Previous cell                      |
| `ArrowDown`  | `data-keyrove-next-row-key`  | Next row, usually the same column  |
| `ArrowUp`    | `data-keyrove-prev-row-key`  | Previous row, same column          |
| `Home`       | `data-keyrove-home-row-key`  | First navigable cell of the row    |
| `End`        | `data-keyrove-end-row-key`   | Last navigable cell of the row     |
| `ctrl+Home`  | `data-keyrove-home-key`      | First navigable cell of the grid   |
| `ctrl+End`   | `data-keyrove-end-key`       | Last navigable cell of the grid    |
| `PageDown`   | `data-keyrove-page-down-key` | Forward `page-length` rows         |
| `PageUp`     | `data-keyrove-page-up-key`   | Back `page-length` rows            |

Set a move's key attribute to replace its default binding. Set it to `none`
to disable the binding, for example `data-keyrove-page-down-key="none"`.
The replaced key returns to the browser unless another binding handles it.
See [custom keys](/docs/examples/custom-keys).

### Exit and enter

Bind `exit` on an inner root to leave it, or `enter` on the outer root to
focus a group inside the focused item. Neither action has a default key.

| Bound by                 | `keys` field | Moves                                                |
| ------------------------ | ------------ | ---------------------------------------------------- |
| `data-keyrove-exit-key`  | `exit`       | From inside a nested root to the group around it     |
| `data-keyrove-enter-key` | `enter`      | From the focused item into the root nested inside it |

```html
<ul data-keyrove-enter-key="Enter">
  <li data-keyrove-item tabindex="0">
    Build failed
    <div data-keyrove-root data-keyrove-exit-key="Escape">
      <button data-keyrove-item tabindex="0">Retry</button>
      <button data-keyrove-item tabindex="0">View logs</button>
    </div>
  </li>
</ul>
```

- **Exit** focuses the containing item in the outer group, the innermost where
  items nest. If none is eligible, it chooses the nearest eligible item after
  the root, then the nearest before it. It never exits beyond the listener's
  element.
- From inside a root that is itself an eligible item, exit focuses the root.
  From the root itself, it goes only to an item around it.
- **Enter** uses the first nested root inside the focused item, the innermost
  where items nest. It chooses that group's first navigable roving item with
  `tabindex="0"`, or its first navigable item. It does not try later roots if
  the first has no destination.
- Both exclude skipped and disabled items and items belonging to deeper roots.
- Each group keeps its own roving tab stop. A move updates an existing stop in
  the destination group, leaving the source group's stop in place. This lets
  enter return to the item last used in the inner group. Initialize each
  group's stop with [roving tabindex](/docs/examples/roving-tabindex).

When no destination is found, the key remains unhandled. This includes exit
from the listener's own group and enter on an item with no nested root. If a
chosen target cannot receive focus, the key is consumed with `to: null` and
`onMove` does not run, as with other focus moves.

The reported actions are `'exit'` and `'enter'`. See
[nested roots](/docs/examples/nested-roots#getting-back-out) for the demo.

### Combos

Every `*-key` value is a combo, or a list of them, matched by
[`matchesCombo`](#matchescombo-event-combo):

- Zero or more of `mod+`, `ctrl+`, `alt+`, `shift+`, `meta+`, in any order and
  any case, followed by a
  [`KeyboardEvent.code`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code).
  Whitespace around the parts is ignored.
- `mod` is `meta` on Apple platforms and `ctrl` elsewhere.
- `control`, `option`, `cmd` and `command` are accepted as aliases of `ctrl`,
  `alt` and `meta`.
- The code is the physical key, matched case-sensitively and unaffected by
  keyboard layout: `KeyJ` is the same key on QWERTY and AZERTY. The plus key
  itself is `Equal` or `NumpadAdd`, so `+` is always the separator.
- Matching is exact: every declared modifier must be held, and every undeclared
  one must not be. A bare `KeyJ` matches only while no modifier is held, so
  <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">J</kbd> keeps its browser
  default. A `ctrl+KeyJ` binding never fires on a plain
  <kbd class="kbd">J</kbd>.
- A comma separates the combos of a list, and a move answers to any of them:
  `data-keyrove-next-key="ArrowDown, KeyJ"` keeps the arrow and adds
  <kbd class="kbd">J</kbd>. No code contains a comma (the comma key is
  `Comma`), and whitespace around the commas is ignored. Each entry is matched
  on its own, so an empty entry or one naming an unknown modifier matches
  nothing and leaves the others working. A list is literal like any explicit
  binding: to keep the default key, name it.
- The defaults are exact combos too, apart from the Shift variants
  [extend](#extending-with-shift) adds. A modified
  <kbd class="kbd">PageDown</kbd> is left alone, and so are
  <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Home</kbd> and
  <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">End</kbd> in a list, which has
  no grid-wide scope for them.
- A combo naming an unknown modifier, or ending in a dangling `+`, matches
  nothing, not even a keydown with an empty `code`. An empty or blank value,
  or one of nothing but commas, is unset: an attribute leaves the move its
  default key, and a `keys` value leaves it to the attribute.
- `none`, trimmed and in any case, is not a combo. On its own it binds the move
  to no key; inside a list it is an entry that matches nothing. On a
  [focus key](#focus-keys) it is unset, since an element has no default key to
  free.

### Precedence

One keypress resolves to at most one action. The binding table is searched in
order, and the first match wins:

1. An element's own [focus key](#focus-keys).
2. The root's explicit `*-key` bindings.
3. The defaults of the moves left unbound.

An explicit binding wins over another action's default. For example,
`data-keyrove-next-key="Home"` makes <kbd class="kbd">Home</kbd> move to the next item instead of the
first. Replaced defaults are not restored elsewhere. `none` removes a move's
binding. Bindings for actions the layout does not support, such as row moves
in a list, are ignored.

### Roots

The root is the nearest ancestor of the event target carrying
`data-keyrove-root`, the target itself included, falling back to the element
the listener is attached to (`currentTarget`). A listener on `document` or
`window` falls back to `<html>`.

The search doesn't stop at the listener's element. If no root sits between the
target and the listener, a root above the listener wins, and its items become
the group, including any outside the listener. Settings can therefore sit on a
wrapper root while the listener is on an inner element. Moves between groups
stay inside the listener's element: [exit](#exit-and-enter),
[focus keys](#focus-keys) and [`followFocus`](#followfocus-event-options) look
for the group around a nested root or an item no further out than the
listener's element.

A listener on a shadow root falls back to the shadow root itself. It has no
attributes, so configure that group with [options](/docs/attributes-and-options),
or wrap the items in an element carrying `data-keyrove-root`. Reading
direction and the grid tracks `cols: 'auto'` counts are read from the host
element.

Items slotted into a web component are outside its shadow tree, so a listener
inside that tree doesn't find them by attribute. Put `data-keyrove-root` on the
component's host element or on a slotted wrapper around the items, or pass
`items` as a function that returns the slot's `assignedElements()`. With the
root on the host or a wrapper, pass that element to
[`initRovingTabindex`](#initrovingtabindex-root-options) and
[`captureFocus`](#capturefocus-root-options).

From a slotted item, the search goes up to the host, then from the listener's
element up through the shadow tree. If neither has a root, the host counts when
it is one. A root outside the host, such as one on the page around the
component, doesn't count.

- The root's attributes configure the group. They are read on every keypress,
  so changing one takes effect at once; see
  [responsive grid](/docs/examples/responsive-grid).
- Items are all elements under the root with `data-keyrove-item` enabled, in DOM
  order. This includes items in nested roots. Use sibling roots to keep
  attribute-selected sequences separate.
  With [roving tabindex](/docs/examples/roving-tabindex), each root keeps its
  own tab stop: a move onto a nested root's item moves that root's stop and
  leaves the outer group's in place.
- No move lands on a disabled item: one carrying `disabled` or matching
  `:disabled`, as a control inside a `<fieldset disabled>` does. A list leaves
  it out of the sequence. In a grid it keeps its place, so the cells after it
  stay in their columns, unless it has no cell of its own on screen; see
  [disabled elements](/docs/examples/skipped-items#disabled-elements).
- One delegated listener can serve several roots. Inside a
  [nested root](/docs/examples/nested-roots), only that root's movement
  bindings apply; unbound keys do not fall through to the outer group.
  [Focus keys](#focus-keys) can cross root boundaries, and
  [exit and enter](#exit-and-enter) move between a nested root and the group
  around it.
- An item counts as focused when focus is anywhere inside it
  (`:focus-within`), so an item wrapping a link or a button is still the
  position after <kbd class="kbd">Tab</kbd> lands on that inner control.
  Where items nest, the innermost one is the position, so a move from a
  `treeitem` inside another, or from a cell inside a row, starts there. Focus in
  a nested root counts, for the outer group, as focus on the item around that
  root.

### Consumed and untouched keys

`preventDefault()` is called for every key keyrove acts on, so the page does
not scroll while you move through a list. What happens to a bound key depends
on where focus is:

- **Focus inside an item of the group.** The key is consumed and focus moves.
  At the end of a list or the edge of a grid there is nowhere to go, and the
  key is still consumed: a group owns its bound keys up to its own boundary.
- **Nothing in the group focused.** Only the moves that can enter a group are
  consumed: the four directional moves and a [focus key](#focus-keys). In a
  roving group, a directional move lands on the item holding the tab stop, and
  the next one steps from it. Without a stop, next and next row land on the
  first navigable item that takes focus, prev and prev row on the last. If the
  stop is skipped or can't take focus, the move tries the items past it, then
  enters as if there were no stop. A directional move that finds no item to
  take focus is unhandled. A focus key lands on its element. <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd>, the row ends and the page moves act only
  once focus is inside an item; pressed here, they keep their browser default.
- **A group with no items.** Movement keys keep their browser defaults.
  Focus shortcuts can still reach elements that are not items.
- **[Exit and enter](#exit-and-enter).** Unhandled when no destination is found;
  consumed when a target is chosen, even if it cannot receive focus.

Give targets native focusability or a `tabindex`. If a move's target cannot
take focus, such as a hidden or inert element, the move passes over it and
tries the next one it would reach, the same way it passes over a skipped item.
The roving stop is put back on every item passed over, and `onMove` fires once,
for the item that took focus. When no target can take focus, the key is
consumed without moving if focus is in an item, and unhandled if it is outside
the group. A [focus key](#focus-keys) and
[exit and enter](#exit-and-enter) name a single destination, so they are
consumed without moving if it cannot take focus. An item whose own focus
handler sends focus on to an element outside it ends the move there, with
`to: null` (a `null` result for a directional key from outside the group) and
no `onMove`.

Unbound keys keep their browser behavior and remain available to your
handlers. <kbd class="kbd">Tab</kbd>, <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>, <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> and <kbd class="kbd">Escape</kbd> are unbound by default.
[Tab redirects](#tab-redirects) bind <kbd class="kbd">Tab</kbd> and
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> on the element that
carries them.
The [return value](#return-value) tells your handler whether keyrove consumed
the key. A key another handler already consumed is left alone.

### Edges and looping

At the ends of a list, next and prev are consumed without moving. Add
`data-keyrove-loop` to the root and they wrap instead: forward from the last
navigable item lands on the first, and back from the first lands on the last.
Only next/prev in lists loop; grids keep their boundaries. See
[looping lists](/docs/examples/looping-lists).

If a next-row move reaches a missing column in a short last row, it tries that
row's items from last to first, passing over skipped and disabled items and
those that refuse focus. If none can take focus, the key is consumed without
moving.

A page jump that would overshoot lands on the last (or first) navigable item
rather than doing nothing; in a grid that is the grid's last (or first)
navigable cell, whatever column the jump started in. A page jump never goes
back past its start, so one from a skipped item at the end is a consumed no-op.
The row ends are stricter: `Home` and `End` in a grid look only at the focused
row, so a row of nothing but skipped or disabled cells is a consumed no-op.

A skipped item is never a move's destination, including when every item is
skipped. Then no move has anywhere to land. From outside the group, the
directional keys are unhandled and keep their browser default. With focus
already inside an item, such as a skipped item the user clicked, a bound move
is a consumed no-op. The same holds when no item can take focus, as in a
focusable root of bare options with `aria-activedescendant`; navigate those with
[`from` and `focus: false`](#from-and-focus). Typeahead excludes skipped items the same way. In a
roving group, [`initRovingTabindex`](#initrovingtabindex-root-options) still
gives the first skipped item the stop, so <kbd class="kbd">Tab</kbd> reaches the group.

### Editable targets

Movement bindings do not run inside editable elements. Those elements keep
their caret, value and typing keys. Editable targets include:

- a `textarea` or a `select`;
- a `[contenteditable]` element and everything inside it, except a
  `contenteditable="false"` island, which opts back out;
- an `input` of any type other than `button`, `checkbox`, `color`, `file`,
  `image`, `reset` and `submit`. On those the bound keys do nothing natively,
  so navigating from them takes nothing away: a list of checkbox rows keeps
  its arrows.

The check starts from the element the press began on, so a field inside an
open shadow root counts, such as a web component's input under a listener
outside it. A closed shadow root hides its field, and the press reads as
coming from the shadow host. A component with a closed root has to keep its
keys itself, for example by stopping their propagation inside the root.

A [focus key](#focus-keys) with <kbd class="kbd">Ctrl</kbd>, <kbd class="kbd">Alt</kbd> or <kbd class="kbd">Meta</kbd> can run inside an editable
field. A press with <kbd class="kbd">AltGr</kbd> held counts as typing, so it stays in the field even
though Windows reports it as <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Alt</kbd>: typing € or @ never fires a `ctrl+alt+`
focus key. Outside a field, such a focus key still fires on the AltGr press.

When `isComposing` is true, no binding runs, including focus shortcuts. All
keys remain available to the input method.

Add `data-keyrove-field-edges` to the root, or pass `fieldEdges: true`, to let
a bare arrow leave a text field at the edge of its text. The press then goes
on as from any other item, and a key the group doesn't bind is still left to
the field.

| Field                                                        | ← and →                                                                  | ↑ and ↓ |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ | ------- |
| A `text`, `search`, `url`, `tel` or `password` input         | Leave when nothing is selected and the caret is at the end they point to | Leave   |
| A `textarea`                                                 | The same                                                                 | Stay    |
| Any other input, a `select` or a `[contenteditable]` element | Stay                                                                     | Stay    |

- The ends follow the field's own direction: in a right-to-left field,
  <kbd class="kbd">←</kbd> leaves at the end of the text and
  <kbd class="kbd">→</kbd> at the start.
- An arrow with any modifier stays, so <kbd class="kbd">Shift</kbd>+arrows
  still select text, even under [extend](#extending-with-shift). So do
  <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd>,
  <kbd class="kbd">PageUp</kbd>, <kbd class="kbd">PageDown</kbd> and every
  key other than the four arrows.
- An `email`, `number` or `date` input stays: the browser hides its caret, or
  its arrows change the value.
- A move onto a text field item puts its caret at the end the move pointed
  to: the end of the text after `next`, `nextRow`, `pageDown`, `end` or
  `endRow`, the start after the other moves. The same arrow pressed again
  moves on. [`rove`](#rove-element-action-options) leaves the caret alone.

See [editable targets](/docs/examples/editable-targets) for demos.

### Horizontal groups and RTL

Reading direction changes the default horizontal arrows. Moves still follow
DOM order. Direction comes from the nearest `dir` attribute; a missing `dir`
or `dir="auto"` falls back to computed style.

- `data-keyrove-orientation="horizontal"` on a list makes `ArrowRight` and
  `ArrowLeft` the next and prev defaults. Under RTL they swap, so a toolbar
  reads "forward" the way its text does. A grid ignores the attribute: its
  cell axis is already horizontal.
- `data-keyrove-orientation="both"` on a list keeps `ArrowDown` and `ArrowUp`
  and adds the left and right arrows, flipped the same way:

  | Move   | LTR                     | RTL                    |
  | ------ | ----------------------- | ---------------------- |
  | `next` | `ArrowDown, ArrowRight` | `ArrowDown, ArrowLeft` |
  | `prev` | `ArrowUp, ArrowLeft`    | `ArrowUp, ArrowRight`  |

- A grid's default cell arrows follow the reading direction the same way. Under
  RTL, DOM order renders right-to-left, so <kbd class="kbd">←</kbd> is the
  next cell; each arrow keeps moving focus the way it points. The row arrows
  never flip.

These rules apply to defaults only. An explicit binding is literal, never
flipped or remapped, and wins over orientation wherever both are set. The
default arrows it replaces go back to their browser behavior: both of them,
for a move in a `both` list. See
[horizontal lists](/docs/examples/horizontal-lists) for both directions at
work.

### Extending with Shift

Add `data-keyrove-extend`, or pass `extend: true`, for range selection: each
default key then also answers with <kbd class="kbd">Shift</kbd> held and
makes the same move. <kbd class="kbd">Shift</kbd>+<kbd class="kbd">↓</kbd>
moves to the next item as <kbd class="kbd">↓</kbd> does, following the
orientation and the reading direction like the plain arrow.

| Default key                    | Under extend, also                                                                |
| ------------------------------ | --------------------------------------------------------------------------------- |
| The arrows                     | The same arrows with <kbd class="kbd">Shift</kbd>                                 |
| `Home`, `End`                  | `shift+Home`, `shift+End`; in a list, also `ctrl+shift+Home` and `ctrl+shift+End` |
| `ctrl+Home`, `ctrl+End` (grid) | `ctrl+shift+Home`, `ctrl+shift+End`                                               |
| `PageUp`, `PageDown`           | `shift+PageUp`, `shift+PageDown`                                                  |

The result and `onMove` report `extend: true` for a move made with
<kbd class="kbd">Shift</kbd> held. keyrove keeps no anchor and changes no
selection, so the widget extends its selection from its own anchor to `to`,
here with its own `selectTo`:

```ts
keyRove(e, {
  extend: true,
  onMove: ({ to, extend }) => {
    if (extend) selectTo(to);
  },
});
```

- Explicit bindings stay literal and get no Shift variant. A `keys` entry or
  `*-key` attribute that names a `shift+` combo itself still reports
  `extend: true`.
- [Focus keys](#focus-keys), exit and enter, and [`rove`](#rove-element-action-options)
  report `extend: false`.
- <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> stays unbound, and
  in an [editable target](#editable-targets)
  <kbd class="kbd">Shift</kbd>+arrows still select text.
- Capitals typed with <kbd class="kbd">Shift</kbd> still reach
  [typeahead](#createtypeahead-options): no default key is a character.

See [range selection](/docs/examples/listbox#range-selection-with-shift) in
the listbox example.

### Focus keys

Set `data-keyrove-focus-key="ctrl+shift+KeyE"` on an element to focus it from
anywhere under the listener, including sibling and nested roots. A combo with
<kbd class="kbd">Ctrl</kbd>, <kbd class="kbd">Alt</kbd> or <kbd class="kbd">Meta</kbd> also works inside an editable field. Bare codes work outside
editable targets. The reported action is `'focus'`.

- Focus keys sit first in the [binding table](#precedence), so they win any
  collision with the root's bindings or the defaults. Two elements naming one
  combo resolve to the first in DOM order. The attribute scan excludes targets
  with an enabled `data-keyrove-skip` or a `disabled` attribute, and those
  matching `:disabled`, such as a control inside a `<fieldset disabled>`.
- The element need not be an item. An item stays in its group's order, so the
  arrows reach it too; any other element is reached by its key alone.
- On an item, the move happens in the item's own group: the nearest root above
  it, else the listener's element. An item that is itself a root belongs to
  the group above it. `from` is the item of that group holding focus. When focus
  was outside it, `from` is the item holding the roving tab stop, or `null`
  without one.
- On a non-item destination, `from` is `null` when jumping to it, and no
  roving stop moves. If focus is already inside it, `from` is that element.
  Make a panel its inner list's root so an arrow after the shortcut enters
  that list.
- Pressed while focus is already inside its element, the key is a consumed
  no-op, with `to: null`. From an item nested in another, the outer item's key
  moves focus out to it.
- The element has to be able to take focus. A panel usually needs
  `tabindex="-1"`, which also keeps it out of the
  <kbd class="kbd">Tab</kbd> order. On an element that cannot take focus, the
  key is the same consumed no-op.
- An item that carries `data-keyrove-roving-tabindex` takes its group's tab
  stop, as for an arrow move, from outside the group too: the item holding the
  stop drops to `tabindex="-1"` and the target takes `0`. When focus leaves an
  item of a nested group, that group keeps its own stop.

See [focus keys](/docs/examples/focus-keys) for the pattern at work.

### Tab redirects

Set `data-keyrove-tab-next` on an element to send <kbd class="kbd">Tab</kbd>
from it to the element a selector names, and `data-keyrove-tab-prev` to do the
same for <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>. The reported
action is `'tabNext'` or `'tabPrev'`.

```html
<dialog id="rename">
  <input id="file-name" data-keyrove-tab-prev="#save" />
  <button>Cancel</button>
  <button id="save" data-keyrove-tab-next="#file-name">Save</button>
</dialog>
```

- The attribute is read from the focused element, the one the press began on,
  so an element inside an open shadow root counts. It needs no
  `data-keyrove-item` and no root.
- The selector is resolved in the focused element's document or shadow root.
  Each match is tried in DOM order, and one that cannot take focus, such as a
  hidden, inert or disabled element, is passed over.
- A selector that matches nothing, or a blank one, leaves the key untouched,
  so a typo never stops <kbd class="kbd">Tab</kbd>. When every match refuses
  focus, the key is a consumed no-op, with `to: null`, and focus stays.
- Matching is exact: <kbd class="kbd">Tab</kbd> for `tab-next`,
  <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> for `tab-prev`.
  With <kbd class="kbd">Ctrl</kbd>, <kbd class="kbd">Alt</kbd> or
  <kbd class="kbd">Meta</kbd> held, the press is left to the browser.
- Redirects work from [editable targets](#editable-targets), since
  <kbd class="kbd">Tab</kbd> edits no text there. A press another handler
  already consumed is left alone, so a code editor that keeps
  <kbd class="kbd">Tab</kbd> calls `preventDefault()` first.
- From a roving item, when the item has no redirect of its own, the attribute
  is read from the root of its group, so one `tab-prev` on the root covers
  whichever item holds the stop.
- A target that is a roving item takes its group's stop, as an arrow move
  carries it. Any other target is focused with no `tabindex` written.
- `from` is the element focus left, and `extend` is `false`.

A redirect moves only <kbd class="kbd">Tab</kbd>: a click or a `focus()` call
can still take focus elsewhere. A loop of redirects needs a way out by
keyboard, such as <kbd class="kbd">Escape</kbd>, to meet
[WCAG 2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html).
See [Tab redirects](/docs/examples/tab-redirects) for modal dialogs, routes
and ends that change.

### Options

Use options to configure a group in JavaScript. `keyRove` reads them on each
call, falling back to attributes and defaults for omitted settings. The
options object is typed [`KeyRoveOptions`](#keyroveoptions). See
[configuration differences](/docs/attributes-and-options#configuration-differences)
for naming, scope and replacement rules.

```ts
keyRove(e); // attributes and defaults
keyRove(e, { loop: true }); // override looping only
keyRove(e, { items: '[role="menuitem"]' }); // override item lookup only
```

| Option           | Type                                                                  | Falls back to                  | Meaning                                                                                                                                                                                           |
| ---------------- | --------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`          | `string \| (root: Element) => Element[]`                              | `data-keyrove-item`            | The group's items: a selector run inside the root, or a function returning them. Elements carrying `disabled` or matching `:disabled` are never navigable.                                        |
| `root`           | `string`                                                              | `data-keyrove-root`            | Selector a [root](#roots) answers to, matched at or above the event's target.                                                                                                                     |
| `cols`           | `number \| 'auto'`                                                    | `data-keyrove-cols`            | Columns. Above 1 the group is a grid. `'auto'` counts the root's CSS grid tracks on every keypress that could move, or else the items on a wrapping layout's first line.                          |
| `loop`           | `boolean`                                                             | `data-keyrove-loop`            | Whether next/prev wrap at the ends. Lists only.                                                                                                                                                   |
| `orientation`    | `'horizontal' \| 'vertical' \| 'both'`                                | `data-keyrove-orientation`     | `'horizontal'` re-points a list's default arrows, and `'both'` gives next and prev the arrows of both axes; see [RTL](#horizontal-groups-and-rtl). The attribute is trimmed and read in any case. |
| `pageLength`     | `number`                                                              | `data-keyrove-page-length`     | Rows per page jump — items, in a list.                                                                                                                                                            |
| `extend`         | `boolean`                                                             | `data-keyrove-extend`          | Whether each default key also answers with Shift held, for range selection; see [extending with Shift](#extending-with-shift).                                                                    |
| `fieldEdges`     | `boolean`                                                             | `data-keyrove-field-edges`     | Whether a bare arrow leaves a text field at the edge of its text, and a move onto one places its caret; see [editable targets](#editable-targets).                                                |
| `keys`           | `Partial<Record<StrideAction \| BoundaryAction, KeyCombo \| 'none'>>` | the `*-key` attributes         | The [combo](#combos) or combos each move answers to: `{ next: 'ArrowDown, KeyJ' }`, or `'none'` for no key. Read move by move. Includes [`exit` and `enter`](#exit-and-enter).                    |
| `focusKeys`      | `Record<string, string \| Element>`                                   | `data-keyrove-focus-key`       | Combo, or a list of them, → element or a selector resolved within the listener's reach: `{ 'F6, ctrl+KeyE': '#panel' }`. Replaces the attribute scan rather than adding to it.                    |
| `tabNext`        | `(focused: Element) => Element \| string \| null`                     | `data-keyrove-tab-next`        | Where <kbd class="kbd">Tab</kbd> goes from the focused element: an element, a selector, or `null` for the browser's order. Replaces the attribute read. See [Tab redirects](#tab-redirects).      |
| `tabPrev`        | `(focused: Element) => Element \| string \| null`                     | `data-keyrove-tab-prev`        | The same for <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>.                                                                                                                             |
| `skip`           | `string \| (element: Element) => boolean`                             | `data-keyrove-skip`            | Which items a move passes over: a selector, or a predicate.                                                                                                                                       |
| `preferred`      | `string \| (item: Element) => boolean`                                | `data-keyrove-preferred`       | The item the roving stop returns to when focus leaves: a selector, or a predicate. See [`followFocus`](#followfocus-event-options).                                                               |
| `rovingTabindex` | `boolean`                                                             | `data-keyrove-roving-tabindex` | Whether the group carries one tab stop. One boolean for the group, where the attribute is read per item.                                                                                          |

`keys` falls back per action. `{ keys: { next: 'KeyJ' } }` changes only next;
other actions retain their attribute or default bindings. Empty, blank and
comma-only bindings fall back; `'none'` disables the binding.

A supplied `focusKeys` map, including `{}`, replaces the whole attribute scan.
Its targets bypass skip checks, but disabled targets remain excluded. Selector
targets resolve under the listener; element targets are used directly.

A supplied `tabNext` or `tabPrev` replaces the attribute read for its
direction, on the focused element and on a roving group's root alike. It is
called on each <kbd class="kbd">Tab</kbd> or
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> press with the
focused element. A selector it returns is resolved in that element's document
or shadow root.

Numeric `cols` and `pageLength` options are rounded down to whole numbers.
Values below 1 or `NaN` fall back to the attribute, then the default if the
attribute is invalid or below 1. Defaults are one column and ten items or rows
per page.

Supply computed values in the call, for example
`keyRove(e, { cols: columnsNow() })`. See
[when to use options](/docs/attributes-and-options#which-to-reach-for) and the
shared settings accepted by [`createTypeahead`](#createtypeahead-options).

### from and focus

A move starts from the focused item and moves focus. These two options change
that for a stride action: `next`, `prev`, the ends, the rows and the page
moves. They describe one call, so they have no attributes, and `rove` takes
them too.

| Option  | Type              | Default                                       | Meaning                                                                                                 |
| ------- | ----------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `from`  | `Element \| null` | The focused item, else the roving stop's item | The item the move starts from.                                                                          |
| `focus` | `boolean`         | `true`                                        | `false` reports the move to `onMove` and in the result, without moving focus or writing any `tabindex`. |

Together they move a [current item](/docs/focused-current-selected)
you keep yourself, while focus stays in a search field or on the list:

```ts
palette.addEventListener('keydown', (e) =>
  keyRove(e, {
    from: current,
    focus: false,
    fieldEdges: true,
    onMove: ({ to }) => setCurrent(to),
  }),
);
```

- With `from: null`, or an element that is not one of the group's items, there
  is no current item, and the move enters the group: `next` and `nextRow` at
  the first navigable item, `prev` and `prevRow` at the last.
  <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd>, the row ends and the
  page moves then keep their browser defaults, though `rove` can still make
  `home`, `end` and the page moves. The focused item and the roving stop are
  not consulted.
- With a current item, the group's bound keys are consumed at its edges too, as
  they are from a focused item.
- `focus: false` passes over skipped, disabled, `inert` and hidden items.
  Hidden items are found with
  [`checkVisibility`](https://developer.mozilla.org/en-US/docs/Web/API/Element/checkVisibility);
  where it is missing, in Safari before 17.4 and in jsdom, `skip` them
  yourself.
- `fieldEdges` lets <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> out of
  a single-line input; see [editable targets](#editable-targets).
- Each option works alone. `from` with focus on moves focus from an item of
  your choosing. `focus: false` without `from` reports where the focused item's
  move would go.
- [Focus keys](#focus-keys), [exit and enter](#exit-and-enter) and
  [Tab redirects](#tab-redirects) ignore both. So do `createTypeahead` and
  `treeBranch`.

See the [command palette](/docs/examples/command-palette) for a demo.

### options.onMove

Fired _after_ focus has moved, and only when it actually moved. A consumed key
with nowhere to go, at the end of a list or the edge of a grid, fires nothing,
and neither does a move where no target takes focus. With
[`focus: false`](#from-and-focus), it fires for a move that has an item to go
to, and focus stays where it was.

```ts
keyRove(e, {
  onMove: ({ action, from, to }) => console.log(action, from, to),
});
```

`action` is `'next'`, `'prev'`, `'home'`, `'end'`, `'pageUp'` or `'pageDown'`;
`'nextRow'`, `'prevRow'`, `'homeRow'` or `'endRow'` in a grid; `'exit'` or
`'enter'` between nested groups; `'focus'` for a shortcut; or `'tabNext'` or
`'tabPrev'` for a [Tab redirect](#tab-redirects). `to` is the element that
received focus. `extend` is `true` when <kbd class="kbd">Shift</kbd> was held on
a move in a group with [extend](#extending-with-shift) set, and `false` otherwise.

`from` is the group's item holding focus. When focus is on none of its items, it
is the item holding the group's roving tab stop, or `null` without one, so a
move that lands on the stop has the same item in `from` and `to`. For a focus
key, the group is the target's; on exit, it is the group being left. Three moves
differ:

- A stride action given the [`from`](#from-and-focus) option reports that item,
  or `null` if it is not one of the group's.
- A [focus key](#focus-keys) that jumps to a non-item reports `null`.
- A [Tab redirect](#tab-redirects) reports the element focus left.

### Return value

`keyRove` reports what it did with the key, so handlers compose:

- `null`: the key was not keyrove's and is untouched, browser default included.
  This includes a key another handler already consumed.
- `{ action, from, to, extend }`: the key was consumed. `to` is the newly
  focused element (with [`focus: false`](#from-and-focus), the item to make
  current), or `null` for a consumed no-op, where the group owns the key
  but there is nowhere left to go, or no target could take focus. A
  directional key from outside the group is consumed only when it lands. `extend` is
  as in [`onMove`](#options-onmove).

Chain handlers with `||` to pass only unhandled keys to the next one:

```ts
element.addEventListener('keydown', (e) => keyRove(e) || myOwnHandler(e));
```

The [listbox](/docs/examples/listbox) chains three handlers this way.

A key is already consumed when an earlier handler called `preventDefault()`
on the event. `keyRove` and typeahead return `null` for it without moving
focus, so a component and an app shell can both call keyrove on the same
bubbling event and focus moves once. keyrove never stops propagation, so
ancestor listeners still receive the event. In a `||` chain, `null` still
passes it to your next handler; check `e.defaultPrevented` there if your
handler should skip consumed keys too.

## rove(element, action, options?)

Moves focus by action name, without a keypress. Use it for on-screen next and
previous buttons, gamepads and remotes, or to focus a group's first item with
`rove(list, 'home')`.

```ts
import { rove } from '@mixedrays/keyrove';

nextButton.addEventListener('click', () => rove(results, 'next'));
prevButton.addEventListener('click', () => rove(results, 'prev'));
```

| Parameter | Type                                         | Required | Description                                                          |
| --------- | -------------------------------------------- | -------- | -------------------------------------------------------------------- |
| `element` | `Element \| ShadowRoot \| null \| undefined` | Yes      | Where to find the group, as described below. Nullish returns `null`. |
| `action`  | [`StrideAction`](#groupoptions-strideaction) | Yes      | The move to make, such as `'next'`, `'home'` or `'nextRow'`.         |
| `options` | [`KeyRoveOptions`](#keyroveoptions)          | No       | The same [options](#options) as `keyRove`; see below.                |

Returns a [`MoveResult`](#moveaction-moveresult-move), or `null` when there is
no move to make.

`action` is a [stride action](#groupoptions-strideaction): `'next'`, `'prev'`,
`'home'`, `'end'`, `'pageUp'` or `'pageDown'`, plus `'nextRow'`, `'prevRow'`,
`'homeRow'` and `'endRow'` in a grid. Key bindings do not affect it. To focus
a specific element, call `element.focus()`, and attach
[`followFocus`](#followfocus-event-options) to a roving group.

The group is found as for a keypress, with `element` as both target and
listener: the nearest [root](#roots) at or above `element`, else `element`
itself.

The move starts from the [`from`](#from-and-focus) option's item when you pass
one. Otherwise it starts from, in this order:

1. The focused item. The move matches its key exactly: same result, roving
   stop and `onMove`.
2. In a roving group, the item holding the tab stop. A button takes focus when
   pressed, so this lets repeated presses continue from the user's position.
   A move with nowhere to go from that item, such as `next` from the last one,
   focuses it, and so does a move that lands on it, such as `home` from the
   first.
3. Otherwise, the move enters the group. `home`, `next`, `nextRow` and
   `pageDown` go to the first navigable item; `end`, `prev`, `prevRow` and
   `pageUp` go to the last, so `next`, `prev`, `nextRow` and `prevRow` enter
   where their keys do. `homeRow` and `endRow` do nothing.

It accepts the same [options](#options) as `keyRove`, including `onMove`,
`from` and `focus`, and ignores `keys`, `focusKeys`, `tabNext`, `tabPrev`,
`extend` and `fieldEdges`.

It returns `{ action, from, to }`, as a keypress does (see
[Return value](#return-value)). `from` is the item the move started from, or
`null` when the move entered the group. A target that cannot take focus is
passed over for the next one, as for a keypress. `to` is `null` when there was
nowhere to go from a focused item, or no target could take focus. It returns
`null` when there is no move to make: no group, no item to enter, or a row
action in a list.

## createTypeahead(options?)

Builds a keydown handler that focuses items as their labels are typed.
Printable characters accumulate in a buffer, and focus jumps to the first
navigable item whose label starts with it. Case is ignored, and so are
accents and other combining marks: <kbd class="kbd">E</kbd> reaches _Émilie_,
and <kbd class="kbd">É</kbd> reaches _emilie_.

```ts
import { keyRove, createTypeahead } from '@mixedrays/keyrove';

const typeahead = createTypeahead();

list.addEventListener('keydown', (e) => keyRove(e) || typeahead(e));
```

| Parameter | Type                                                                  | Required | Description                                                     |
| --------- | --------------------------------------------------------------------- | -------- | --------------------------------------------------------------- |
| `options` | [`TypeaheadOptions`](#typeaheadoptions-typeaheadresult-typeaheadmove) | No       | The typeahead settings below, and the group settings it shares. |

Returns a keydown handler,
`(event: KeyRoveEvent, options?: TypeaheadOptions) => TypeaheadResult | null`.
Its [own options](#options-per-call) override the ones given here.

Chain it _after_ `keyRove`, as above, so a printable binding like `KeyJ`
navigates instead of entering the buffer. Create one handler per listener: the
buffer lives in the handler, which keeps `keyRove` itself stateless. See
[typeahead](/docs/examples/typeahead) for it at work.

| Option           | Type                            | Default    | Meaning                                                                                                                                  |
| ---------------- | ------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `label`          | `(item: Element) => string`     | —          | The text an item is matched by. Falls through to the attribute and then the item's text where it returns nothing.                        |
| `resetMs`        | `number`                        | `500`      | Milliseconds of typing silence after which the buffer clears.                                                                            |
| `matchMode`      | `'prefix' \| 'cycle'`           | `'prefix'` | `'cycle'` moves each single-character press to the next matching item after focus, wrapping, so repeats cycle; [see below](#cycle-mode). |
| `foldDiacritics` | `boolean`                       | `true`     | Ignore accents and other combining marks on both sides of the match. Turn it off where an accent tells two items apart.                  |
| `onMove`         | `(move: TypeaheadMove) => void` | —          | Fired after focus has moved, and only then; see [`keyRove`'s option](#options-onmove).                                                   |

It shares `items`, `root`, `skip` and `rovingTabindex` with `keyRove`, using
the same fallback rules. Pass one configuration to both handlers. An `onMove`
in it receives either handler's move, so type its argument
[`AnyMove`](#typeaheadoptions-typeaheadresult-typeaheadmove):

```ts
import { keyRove, createTypeahead, type AnyMove } from '@mixedrays/keyrove';

const config = {
  items: '[role="menuitem"]',
  loop: true,
  onMove: ({ action, to }: AnyMove) => console.log(action, to),
};
const typeahead = createTypeahead(config);

el.addEventListener('keydown', (e) => keyRove(e, config) || typeahead(e));
```

Typeahead ignores `preferred` and the movement options: `keys`, `cols`,
`loop`, `orientation` and `pageLength`. Item queries, skip predicates and
attribute fallbacks read the current DOM on each press. The
[complete roving setup](/docs/roving-setup) shows it
beside navigation, initialization and focus tracking.

Labels come from `label(item)`, then `data-keyrove-typeahead`, then
`textContent`. An empty value falls through to the next source. Text content
is trimmed and consecutive whitespace is collapsed. Skipped and disabled
items are excluded; a `skip` option replaces the attribute test.
Roots resolve [as in `keyRove`](#roots).

Bindings match the physical `e.code`; typeahead reads `e.key`, the character
the key produced in the user's layout. A press is buffered only when it is
typing:

- a single character, with none of <kbd class="kbd">Ctrl</kbd>,
  <kbd class="kbd">Alt</kbd> or <kbd class="kbd">Meta</kbd> held
  (<kbd class="kbd">Shift</kbd> is allowed; it is how capitals are typed, and
  so is <kbd class="kbd">AltGr</kbd>, even where Windows reports it as
  <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Alt</kbd>);
- not inside an [editable target](#editable-targets);
- a space only once the buffer holds a character, so the spacebar keeps
  scrolling and clicking.

The buffer clears after `resetMs` of silence, and whenever a press resolves to
a different root than the last one, so one delegated handler serves several
groups without carrying a prefix between them. There is no timer to clean up.
A space typed while the buffer holds characters is consumed, matched or not.
Any other character that matches nothing is left to its browser default but
stays in the buffer, so a mistyped prefix matches nothing more until the reset
clears it.

The handler follows the `keyRove` contract: `null` when the key was left
untouched or [already consumed](#return-value), which leaves the buffer
unchanged, and `{ action: 'typeahead', from, to }` when it was consumed, with
`to: null` when the match is already focused, no match can receive focus, or a
space typed mid-buffer matches nothing. A match that cannot receive focus is
passed over for the next one. `from` follows [`keyRove`'s rule](#options-onmove):
the group's focused item, else the item holding its roving tab stop, else
`null`.
`onMove` fires after focus has moved and only when it actually moved, so both
handlers can feed the same follow-focus logic. The roving tab stop moves with
the match, as for an arrow move.

### Options per call

Pass options to the handler to override the creation ones for that press, here
with an `onMove` that can change between presses:

```ts
const typeahead = createTypeahead({ items: 'button', resetMs: 800 });

list.addEventListener('keydown', (e) => typeahead(e, { onMove }));
```

Any option can be overridden, one at a time. An option left out or `undefined`
keeps the value given to `createTypeahead`, then falls back to the attribute
or the default. The buffer survives a change of options, so a multi-letter
match continues between calls. If `foldDiacritics` changes while the buffer
holds characters, those characters stay as they are.

In a component that builds its options while rendering, as in React, create
the handler once without options and pass the current ones on each call. See
[the React setup](/docs/roving-setup#in-react-vue-and-svelte).

### Cycle mode

With `matchMode: 'cycle'`, a buffer holding a single character searches from
the item after the focused one, in DOM order, and wraps past the last item.
Pressing that character again does not grow the buffer, so each press moves on
to the next item starting with it, whether or not the reset has passed in
between. A different character typed before the reset still refines the
prefix, and prefixes longer than one character match from the top as usual.
The trade-off is that a label opening with a doubled letter, such as _Aaron_,
cannot be found by typing "aa".

## treeBranch(event, options)

Handles a tree's <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> as the
[APG tree pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) defines
them, for the focused row. keyrove writes no ARIA and holds no state, so it
asks your `onToggle` to open or close a folder, and moves focus itself.

```ts
import { keyRove, createTypeahead, treeBranch } from '@mixedrays/keyrove';

const config = {
  items: '[role="treeitem"]',
  skip: '[hidden] [role="treeitem"]',
  rovingTabindex: true,
};
const typeahead = createTypeahead(config);

tree.addEventListener(
  'keydown',
  (e) =>
    keyRove(e, config) ||
    typeahead(e) ||
    treeBranch(e, { ...config, onToggle: toggle }),
);
```

| Parameter | Type                                                                      | Required | Description                                                       |
| --------- | ------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------- |
| `event`   | [`KeyRoveEvent`](#keyroveevent)                                           | Yes      | The keydown to handle.                                            |
| `options` | [`TreeBranchOptions`](#treebranchoptions-treebranchresult-treebranchmove) | Yes      | `onToggle`, the overrides below and the group settings it shares. |

Returns a [`TreeBranchResult`](#treebranchoptions-treebranchresult-treebranchmove),
or `null`.

| Key                      | Row           | Does                    | Returns                                       |
| ------------------------ | ------------- | ----------------------- | --------------------------------------------- |
| <kbd class="kbd">→</kbd> | closed folder | `onToggle(row, true)`   | `{ action: 'expand', from: row, to: null }`   |
| <kbd class="kbd">→</kbd> | open folder   | focuses its first child | `{ action: 'child', from: row, to }`          |
| <kbd class="kbd">←</kbd> | open folder   | `onToggle(row, false)`  | `{ action: 'collapse', from: row, to: null }` |
| <kbd class="kbd">←</kbd> | child row     | focuses its parent      | `{ action: 'parent', from: row, to }`         |
| any other                | —             | nothing                 | `null`                                        |

| Option     | Type                                     | Default                    | Meaning                                                                  |
| ---------- | ---------------------------------------- | -------------------------- | ------------------------------------------------------------------------ |
| `onToggle` | `(item: Element, open: boolean) => void` | —                          | Required. Opens or closes a folder: update `aria-expanded` and its rows. |
| `expanded` | `(item: Element) => boolean \| null`     | `aria-expanded`            | Whether a row is an open folder, a closed one or a leaf (`null`).        |
| `level`    | `(item: Element) => number`              | `aria-level`, then nesting | A row's depth.                                                           |
| `onMove`   | `(move: TreeBranchMove) => void`         | —                          | Fired after a move to a child or the parent, and only then.              |

The tree's shape comes from the markup the pattern already needs. A row with
`aria-expanded` is a folder, and its value says whether it is open. A row's
depth is its `aria-level`, or else one more than the `role="group"` elements
around it inside the root. Two rules on depth then cover nested and flat trees
alike:

- **First child:** the first navigable row after the folder that is deeper
  than it.
- **Parent:** the nearest navigable row before the row that is shallower than
  it.

Skipped and disabled rows are never chosen, so a skipped first child passes
the move to the next child, and a skipped parent passes it up to the next
ancestor. A child or parent that refuses focus is passed over in the same way.

It returns `null`, leaving the key to the browser, where there is nothing to
do: <kbd class="kbd">→</kbd> on a leaf, <kbd class="kbd">←</kbd> on a
top-level row that is not open, <kbd class="kbd">→</kbd> on an open folder
with no navigable child, a modified arrow, an
[editable target](#editable-targets), and a key
[already consumed](#return-value). The two arrows swap in right to left, as
they do in [horizontal groups](#horizontal-groups-and-rtl), and can't be
rebound.

Moves to a child or the parent go through the same path as `keyRove`'s: the
roving tab stop moves with focus, and `onMove` fires. An expand or a collapse
leaves focus on the row and fires no `onMove`. It shares `items`, `root`,
`skip` and `rovingTabindex` with `keyRove`, so spread one configuration into
both, and type a shared `onMove`
[`AnyMove`](#typeaheadoptions-typeaheadresult-typeaheadmove). See the
[tree view](/docs/examples/tree-view) for it at work.

## matchesCombo(event, combo)

Whether a keydown event matches a [combo](#combos), typed
[`KeyCombo`](#keycombo). This is the matcher behind every key check keyrove
makes, exported for your own handlers.

```ts
import { matchesCombo } from '@mixedrays/keyrove';

list.addEventListener('keydown', (e) => {
  if (matchesCombo(e, 'Escape')) closePanel();
  if (matchesCombo(e, 'mod+KeyK')) openPalette();
});
```

| Parameter | Type                            | Required | Description                                                      |
| --------- | ------------------------------- | -------- | ---------------------------------------------------------------- |
| `event`   | [`KeyRoveEvent`](#keyroveevent) | Yes      | The keydown to test.                                             |
| `combo`   | [`KeyCombo`](#keycombo)         | Yes      | A combo such as `'mod+KeyK'`, or a comma-separated list of them. |

Returns `true` when the event matches the combo, or any combo in the list.

Matching is exact, so `'Escape'` above rejects
<kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Escape</kbd>. A list matches any
of its combos, which saves writing the any-of by hand:

```ts
if (!matchesCombo(e, 'Space, Enter')) return null;
```

## initRovingTabindex(root, options?)

Initializes or repairs a [roving group's](/docs/examples/roving-tabindex) tab
stop. Call it after rendering, and again after a render that may replace items.
`keyRove` does not initialize the stop for you.

```ts
import { initRovingTabindex } from '@mixedrays/keyrove';

initRovingTabindex(list);
```

| Parameter | Type                                                                            | Required | Description                                                                                                |
| --------- | ------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| `root`    | `Element \| ShadowRoot \| null \| undefined`                                    | Yes      | The group's root. Nullish returns `null`.                                                                  |
| `options` | [`InitRovingTabindexOptions`](#rovingtabindexoptions-initrovingtabindexoptions) | No       | `items`, `root`, `skip`, `rovingTabindex` and `preferred`, plus `initial` and `eligible`, described below. |

Returns the item holding the stop, or `null`.

Only the root's own roving items participate: items marked with
`data-keyrove-roving-tabindex`, or those enabled by the options. Nested roots
keep their own stops; initialize them separately.

The stop is chosen in this order:

1. A valid `initial` item: one of the group's navigable roving items.
2. The [preferred item](#followfocus-event-options), while focus is outside
   the group. With focus inside, the stop stays with the user.
3. The first navigable roving item that already has `tabindex="0"` and is
   eligible or holds focus.
4. The first eligible navigable roving item.
5. The first navigable roving item.
6. With no navigable roving item, a skipped roving item, chosen as in steps
   3 to 5: the first that already has `tabindex="0"` and is eligible or holds
   focus, otherwise the first eligible one, otherwise the first.
   <kbd class="kbd">Tab</kbd> still reaches the group, but no move lands on
   that item, so keys pressed from it are consumed without moving. Once an
   item is navigable, the next call moves the stop to it.

Without `eligible`, every item is eligible. Disabled items never hold the
stop, and skipped items hold it only at step 6.
All other roving items get `-1`. Only changed attributes are written.

It returns `null` when every roving item is disabled, or the group has none.
Items that aren't roving items keep whatever `tabindex` they have.

It shares `items`, `root`, `skip`, `rovingTabindex` and `preferred` with the
other helpers, so you can pass the same configuration:

```ts
const config = { items: '[role="menuitem"]', rovingTabindex: true };

initRovingTabindex(menu, config);
menu.addEventListener('keydown', (e) => keyRove(e, config));
```

Use `initial` to choose a stop explicitly, such as a listbox's selected option:

```ts
initRovingTabindex(listbox, {
  initial: listbox.querySelector('[aria-selected="true"]'),
});
```

A valid `initial` overrides the preferred item and the existing stop. Pass it
for first setup or an intentional external selection change. Omit it on
routine renders to preserve the user's position. Null, skipped, disabled or non-roving items are ignored,
using the fallback order above. The
[complete roving setup](/docs/roving-setup) shows where
each call belongs.

Use `eligible` to keep a fresh stop off items that can't be used yet, such as
a toolbar's `aria-disabled` buttons. It takes a selector or a predicate:

```ts
initRovingTabindex(toolbar, { eligible: ':not([aria-disabled="true"])' });
```

Arrow keys still reach items that aren't eligible. A stop on one of them moves
to the first eligible item on the next call, unless focus is in it, so a stop
the user carried there stays while they're using it. `eligible` ranks items
only for `initRovingTabindex`; `initial` and the preferred item win over it.

## followFocus(event, options?)

Updates a roving group's tab stop as focus moves. Attach it to `focusin` so
the stop follows focus that keyrove did not move: clicks, programmatic focus
and <kbd class="kbd">Tab</kbd> entering a control inside an item. Returning
with <kbd class="kbd">Tab</kbd> then reaches the most recently focused item:

```ts
import { followFocus, keyRove } from '@mixedrays/keyrove';

list.addEventListener('keydown', (e) => keyRove(e));
list.addEventListener('focusin', (e) => followFocus(e));
```

Attach it to `focusout` as well to return the stop to a preferred item, such
as the selected option, each time focus leaves the group:

```ts
const config = { preferred: '[aria-selected="true"]' };

list.addEventListener('focusin', (e) => followFocus(e, config));
list.addEventListener('focusout', (e) => followFocus(e, config));
```

| Parameter | Type                                                                                                       | Required | Description                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `event`   | `Pick<KeyRoveEvent, 'target' \| 'currentTarget'> & { relatedTarget?: EventTarget \| null; type?: string }` | Yes      | The `focusin` or `focusout` event. React's `onBlur` counts as `focusout`; no `type` counts as `focusin`. |
| `options` | [`RovingTabindexOptions`](#rovingtabindexoptions-initrovingtabindexoptions)                                | No       | `items`, `root`, `skip`, `rovingTabindex` and `preferred`.                                               |

On `focusin`, it returns the item now holding the stop, or `null`.

- The item is found the way a keypress finds its position: the nearest
  [root](#roots) above the target, and the item of its group holding focus,
  the innermost where items nest. Focus on a control inside an item counts as
  focus on the item.
- Where that root's own items hold no focus, the group around it is asked,
  as far as the listener's element. That covers a panel that is a root and
  also an item of the group around it, and a control of a nested root that
  sits inside an outer item.
- The item takes the stop when it carries one and is not skipped, and every
  other roving item of its group gets `-1`. A nested group's stop is its own
  and is never touched.
- Only attributes that change are written. After one of keyRove's own moves,
  which has already carried the stop, the `focusin` it causes writes nothing.

It returns `null` when focus is in no item, or in one that carries no stop or
is skipped. An outer item doesn't take the stop for an item nested in it.

On `focusout`, each group that focus leaves gives its stop to its preferred
item. It returns the preferred item of the innermost group that focus left, or
`null` when none has one.

- The preferred item is the group's first navigable roving item that matches
  the `preferred` option, or carries `data-keyrove-preferred` when the option
  is left out. Skipped, disabled and non-roving matches, and a nested root's
  items, are passed over. With several matches, as in a multi-select
  listbox, the first in the item sequence wins.
- The walk starts at the nearest root above the target and goes outward, as
  far as the listener's element, while each root does not contain the
  event's `relatedTarget`. Focus moving between items, or from an item into a
  nested root inside the group, changes nothing.
- When `relatedTarget` is `null`, focus counts as leaving unless the root
  still holds it. A click on something that can't take focus returns the
  stop; the window losing focus, which leaves focus on the item, doesn't.
- A group with no preferred item keeps its stop, and focus never moves.

See the [complete roving setup](/docs/roving-setup) for
all the helpers wired together, and
[returning to the selected item](/docs/examples/roving-tabindex#returning-to-the-selected-item)
for a preferred item at work.

## captureFocus(root, options?)

Restores focus and the roving tab stop after a change moves, replaces or
removes the focused item. Call it before the change, and call the function it
returns once the DOM is updated:

```ts
import { captureFocus } from '@mixedrays/keyrove';

const restore = captureFocus(list, config);
otherList.append(item);
restore();
```

| Parameter | Type                                                                        | Required | Description                                                                     |
| --------- | --------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------- |
| `root`    | `Element \| ShadowRoot \| null \| undefined`                                | Yes      | The group's root, or the element a listener is attached to. Nullish is a no-op. |
| `options` | [`RovingTabindexOptions`](#rovingtabindexoptions-initrovingtabindexoptions) | No       | `items`, `root`, `skip` and `rovingTabindex`.                                   |

Returns the restore function:

```ts
type Restore = (find?: (item: Element) => Element | null) => Element | null;
```

`find` receives the item that held focus at capture, and returns its element
now, or an element inside it to focus. The restore returns the item now
holding the stop, or `null` when there was nothing to restore.

`captureFocus` writes nothing. It records the item holding focus and its
place in the item sequence:

- The item is found the way [`followFocus`](#followfocus-event-options)
  finds it: the nearest [root](#roots) above the focused element, and the item
  of its group holding focus. Focus on a control inside an item counts as
  focus on the item. Where focus is in a nested root's item, the item around it
  in each outer group is recorded too. An outer group with no such item, as when
  its `items` option leaves the nested root's items out, records the nested
  root's place in document order instead.
- With focus in no item of the group, such as on a toolbar button outside it,
  the item holding the group's stop is recorded instead.

### Finding the item again

The restore first looks for the recorded item:

1. The element `find` returns, when `find` is passed.
2. Without `find`, the recorded item while it is still in the document, as
   after a move.
3. Otherwise the element with the recorded item's `id` in the document or
   shadow root the item was in, as after a render that replaced it.

The group that now holds it is found from that element, the way
`followFocus` finds a focused item: the nearest root above it, then the groups
around it as far as `root`. An item moved to another list, or into or out of
a nested root, is restored in the group it is in now. Outside `root`, only
the nearest root above the element counts.

When the element is found:

- Focus still on the item or a control inside it, as after a move with
  `moveBefore()` or one that moved the other elements, stays where it is. The
  item takes its group's stop, so a list it moved into is left with one.
- Focus lost to `<body>` or nothing, on `root` or either group's root, or
  left on the old element when `find` returned a new one, is taken back. The
  item takes the stop and the element found takes focus. When `find` wasn't
  passed and focus was on a control inside the item, the item takes focus,
  not the control.
- Focus anywhere else, such as on a dialog or an item nested in this one,
  stays there, and nothing is written.
- With no item focused at capture, the item takes the stop and focus is left
  alone.

A skipped item takes focus but not the stop, as with `followFocus`. The group
the item left is not repaired: call
[`initRovingTabindex`](#initrovingtabindex-root-options) on it after the
render, as after any render.

### The neighbour rule

When no element is found, or the element can't take focus, being disabled or
hidden,
the restore reads the recorded group again and picks where to go:

1. The first navigable item after the recorded one that was in the group
   before the change, else the nearest such item before it. Skipped and
   disabled items are passed over.
2. When none of those items is left, as after a render that replaced every
   element, the navigable item now at the recorded item's old position, else
   the last navigable item.

That item takes the group's stop. It also takes focus when the recorded item
held focus and focus has since fallen to `<body>`, or to the root itself.
Focus anywhere else, such as on a dialog, a toolbar button or an item of
another group, stays where it is, and only the stop moves. An item that
refuses focus, or whose `focus` handler drops it, is passed over for the next.

An item's `focus` handler may send focus on, such as to a popup's search field.
Focus then stays where it was sent, and the item keeps the stop and is
returned. If focus went to another navigable item of the group, that item takes
the stop and is returned instead. If the handler also removed or disabled the
item, the stop goes to the nearest navigable item by the rule above. These
rules also apply when the element found again sends focus on.

Where a nested root's item is removed, the nested group restores its own stop
and the outer group's stop stays. Where the whole nested root goes, with or
without an outer item around it, the outer group restores instead: the nearest
one still in the document with a navigable item. A nested root that stays but
has no navigable item left restores nothing.

### When it returns null

The restore returns `null` and changes nothing when:

- no item was recorded: focus was in no item and the group had no stop;
- the item was found but focus moved somewhere else;
- the item wasn't found, and focus is on another item of the recorded group,
  which already holds or follows the stop;
- no navigable item is left to take the item's place.

The result is the same whether
[`initRovingTabindex`](#initrovingtabindex-root-options) repaired the stop
before the restore or not, so the restore can run before or after the
post-render repair. Call it after your framework updates the DOM; the
roving setup guide shows where in React, Vue and Svelte, after
[removing](/docs/roving-setup#after-removing-the-focused-item) or
[moving](/docs/roving-setup#after-moving-the-focused-item) the focused item.

## toggleTabIndex({ root, isActive })

> **Deprecated.** It will be removed in the next major version. For a roving
> group, [`initRovingTabindex`](#initrovingtabindex-root-options) keeps its
> one tab stop and [`followFocus`](#followfocus-event-options) moves it with
> focus. For a stop you manage yourself, set `element.tabIndex`.

Sets `tabindex` to `0` or `-1` on a single element.

```ts
import { toggleTabIndex } from '@mixedrays/keyrove';

toggleTabIndex({ root: firstItem, isActive: true });
```

| Parameter  | Type                           | Required | Description                               |
| ---------- | ------------------------------ | -------- | ----------------------------------------- |
| `root`     | `Element \| null \| undefined` | Yes      | The element to set. Nullish is a no-op.   |
| `isActive` | `boolean`                      | Yes      | `true` sets `tabindex="0"`, `false` `-1`. |

Returns nothing.

Descendant tab stops are left alone; roving tabindex only needs the item
itself to carry the stop. A nullish `root` is a no-op, so a query that found
nothing needs no guard.

## Attributes

The [options table](#options) maps these attributes to JavaScript;
[configuration differences](/docs/attributes-and-options#configuration-differences)
explains scope and replacement exceptions.

On an item:

| Attribute                      | Meaning                                                                                                                                                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-keyrove-item`            | Marks an element as navigable. It is the position whenever focus is anywhere inside it.                                                                                                        |
| `data-keyrove-skip`            | Passed over when moving; keeps its place in the sequence. A disabled element, carrying `disabled` or inside a `<fieldset disabled>`, is passed over without it, and keeps its place in a grid. |
| `data-keyrove-roving-tabindex` | Moves the `tabindex="0"` tab stop along with focus.                                                                                                                                            |
| `data-keyrove-preferred`       | The item the roving stop returns to when focus leaves the group, such as the selected option. See [`followFocus`](#followfocus-event-options).                                                 |
| `data-keyrove-focus-key`       | [Combo](#combos) that focuses this element from anywhere under the listener, e.g. `ctrl+shift+KeyE`. Works without `data-keyrove-item`, too.                                                   |
| `data-keyrove-typeahead`       | Label for [type-to-focus](#createtypeahead-options), when the item's own text is not it.                                                                                                       |
| `data-keyrove-tab-next`        | Selector for where <kbd class="kbd">Tab</kbd> goes from this element. Works on any element, and on a roving group's root for its items. See [Tab redirects](#tab-redirects).                   |
| `data-keyrove-tab-prev`        | Selector for where <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> goes from this element.                                                                                             |

On the root, read on every keypress:

| Attribute                    | Default                                                                         | Meaning                                                                                                                                                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-keyrove-root`          | —                                                                               | Marks the root explicitly, instead of the listener's element.                                                                                                                                                               |
| `data-keyrove-cols`          | `1`                                                                             | Column count; above 1 the group navigates as a grid. Values below 1 fall back to the default. `auto` counts grid tracks, or else first-line items, per keypress; see [responsive grid](/docs/examples/responsive-grid).     |
| `data-keyrove-page-length`   | `10`                                                                            | Items per page jump; rows, in a grid. Values below 1 fall back to the default.                                                                                                                                              |
| `data-keyrove-loop`          | —                                                                               | Next and prev wrap past the ends of a list. Grids never wrap. See [looping lists](/docs/examples/looping-lists).                                                                                                            |
| `data-keyrove-orientation`   | —                                                                               | `horizontal` re-points a list's next/prev defaults at `ArrowRight`/`ArrowLeft`, and `both` adds them to `ArrowDown`/`ArrowUp`. RTL-aware, trimmed and in any case. See [horizontal lists](/docs/examples/horizontal-lists). |
| `data-keyrove-extend`        | —                                                                               | Each default key also answers with Shift held, and the result reports `extend: true`. Enabled when bare or `"true"`. See [extending with Shift](#extending-with-shift).                                                     |
| `data-keyrove-field-edges`   | —                                                                               | A bare arrow leaves a text field at the edge of its text, and a move onto one places its caret. Enabled when bare or `"true"`. See [editable targets](#editable-targets).                                                   |
| `data-keyrove-next-key`      | `ArrowDown`; `ArrowRight` in a horizontal list or a grid; both in a `both` list | Next item; the next cell, in a grid. E.g. `KeyJ` or `ctrl+ArrowRight`.                                                                                                                                                      |
| `data-keyrove-prev-key`      | `ArrowUp`; `ArrowLeft` in a horizontal list or a grid; both in a `both` list    | Previous item.                                                                                                                                                                                                              |
| `data-keyrove-next-row-key`  | `ArrowDown`                                                                     | Next row, usually in the same column. Grid only.                                                                                                                                                                            |
| `data-keyrove-prev-row-key`  | `ArrowUp`                                                                       | Previous row, same column. Grid only.                                                                                                                                                                                       |
| `data-keyrove-home-key`      | `Home`; `ctrl+Home` in a grid                                                   | First item; the grid's first cell.                                                                                                                                                                                          |
| `data-keyrove-end-key`       | `End`; `ctrl+End` in a grid                                                     | Last item; the grid's last cell.                                                                                                                                                                                            |
| `data-keyrove-home-row-key`  | `Home`                                                                          | First cell of the focused row. Grid only.                                                                                                                                                                                   |
| `data-keyrove-end-row-key`   | `End`                                                                           | Last cell of the focused row. Grid only.                                                                                                                                                                                    |
| `data-keyrove-page-up-key`   | `PageUp`                                                                        | Page jump back.                                                                                                                                                                                                             |
| `data-keyrove-page-down-key` | `PageDown`                                                                      | Page jump forward.                                                                                                                                                                                                          |
| `data-keyrove-exit-key`      | —                                                                               | From inside this nested root to the group around it. See [exit and enter](#exit-and-enter).                                                                                                                                 |
| `data-keyrove-enter-key`     | —                                                                               | From the focused item into the root nested inside it.                                                                                                                                                                       |

The boolean attributes — `data-keyrove-item`, `data-keyrove-skip`,
`data-keyrove-preferred`, `data-keyrove-roving-tabindex`, `data-keyrove-root`,
`data-keyrove-loop`, `data-keyrove-extend` and `data-keyrove-field-edges` — are
enabled when bare or set to `"true"`; set one to `"false"` to disable it.

Every `*-key` attribute takes `none` as well as a combo, which leaves its move
with no key and its default key to the browser.

Horizontal default arrows reverse under RTL; see
[horizontal groups and RTL](#horizontal-groups-and-rtl).

### Attribute builders

`rootAttributes(options?)` and `itemAttributes(options?)` return plain objects
of `data-keyrove-*` attributes with string values and literal property names
in their types. Spread them into JSX or Svelte markup, use Vue's `v-bind`, or
apply them with `setAttribute`; see [framework examples](/docs/installation#react).

```ts
import { rootAttributes, itemAttributes } from '@mixedrays/keyrove';

rootAttributes({ cols: 3, loop: false, keys: { next: 'KeyJ, ArrowDown' } });
// {
//   'data-keyrove-root': 'true',
//   'data-keyrove-cols': '3',
//   'data-keyrove-loop': 'false',
//   'data-keyrove-next-key': 'KeyJ, ArrowDown'
// }

itemAttributes({ skip: false, rovingTabindex: true, typeahead: 'Inbox' });
// {
//   'data-keyrove-item': 'true',
//   'data-keyrove-skip': 'false',
//   'data-keyrove-roving-tabindex': 'true',
//   'data-keyrove-typeahead': 'Inbox'
// }
```

Both builders always emit their enabled marker, including when called with
no arguments. Booleans become `"true"` or `"false"`, numbers become strings,
and `undefined` fields are omitted. They do not set `tabindex`; give each item
a tab stop or [initialize roving tabindex](/docs/examples/roving-tabindex#setting-the-initial-tab-stop).

The root input shares its fields and types with `GroupOptions`. Move bindings
accept the same combos, comma-separated lists and `'none'`. Bindings are open
[`KeyCombo`](#keycombo) strings, as in `GroupOptions`; the builders do not
validate their spelling.
Per-item `skip`, `preferred` and `rovingTabindex` are booleans, unlike
group-wide selectors and settings. The public input and output types are:

```ts
type RootAttributeOptions = Pick<
  GroupOptions,
  | 'cols'
  | 'loop'
  | 'orientation'
  | 'pageLength'
  | 'extend'
  | 'fieldEdges'
  | 'keys'
>;

type ItemAttributeOptions = {
  skip?: boolean;
  preferred?: boolean;
  rovingTabindex?: boolean;
  focusKey?: KeyCombo;
  typeahead?: string;
  tabNext?: string; // a selector
  tabPrev?: string;
};

// RootAttributes and ItemAttributes name the returned object types.
```

`items`, the `root` selector, group-wide `skip`, `preferred` and
`rovingTabindex`, and `focusKeys` stay options; they have no corresponding
root attribute. `itemAttributes` takes `tabNext` and `tabPrev` as selectors,
but `rootAttributes` doesn't: on a roving group's root, set
`data-keyrove-tab-next` and `data-keyrove-tab-prev` directly.

For plain DOM code:

```ts
for (const [name, value] of Object.entries(rootAttributes({ loop: true }))) {
  list.setAttribute(name, value);
}
```

The builders have no DOM dependency and can run during server rendering.
Unused builders are tree-shaken away with the rest of the package's unused
exports.

### Constants

Every attribute name is exported as a constant, so markup built in JavaScript
need not hardcode strings. Drop `data-keyrove-`, upper-case the rest with `_`
for `-`, and prefix `KEYROVE_ATTR_`: `data-keyrove-next-row-key` is
`KEYROVE_ATTR_NEXT_ROW_KEY`.

```ts
import { KEYROVE_ATTR_ITEM } from '@mixedrays/keyrove';

const item = document.createElement('li');
item.setAttribute(KEYROVE_ATTR_ITEM, '');
item.tabIndex = 0;
```

## Types

```ts
import type {
  AnyMove,
  BoundaryAction,
  GroupOptions,
  KeyCombo,
  KeyRoveCode,
  KeyRoveEvent,
  KeyRoveOptions,
  Move,
  MoveAction,
  MoveResult,
  InitRovingTabindexOptions,
  ItemAttributeOptions,
  ItemAttributes,
  Options, // deprecated: the earlier name of KeyRoveOptions
  RootAttributeOptions,
  RootAttributes,
  RovingTabindexOptions,
  StrideAction,
  TreeBranchMove,
  TreeBranchOptions,
  TreeBranchResult,
  TypeaheadMove,
  TypeaheadOptions,
  TypeaheadResult,
} from '@mixedrays/keyrove';
```

### KeyRoveEvent

The required event shape. Native keyboard events and compatible framework
events, including React synthetic events, satisfy it.

```ts
type KeyRoveEvent = {
  code: KeyRoveCode;
  target: EventTarget | null;
  currentTarget: EventTarget | null;
  preventDefault: () => void;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
  getModifierState?: (key: 'AltGraph') => boolean;
  isComposing?: boolean;
  defaultPrevented?: boolean;
  key?: string;
  composedPath?: () => EventTarget[];
  nativeEvent?: { composedPath?: () => EventTarget[] };
};
```

The modifier flags, `getModifierState`, `isComposing`, `defaultPrevented`,
`key`, `composedPath` and `nativeEvent` are optional so a hand-built event
object still qualifies. A missing flag reads as "not held", a missing
`isComposing` as "not composing" and a missing `defaultPrevented` as not
[consumed](#return-value). An object of your own that bridges events must
forward them, or every press matches as unmodified and unconsumed. Only
[typeahead](#createtypeahead-options) reads `key`; an event without it
navigates but never typeaheads.

`getModifierState` is asked only about `'AltGraph'`, to tell a press that
types a character with <kbd class="kbd">AltGr</kbd> from a <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Alt</kbd> command: such a press is
typing, both in an [editable target](#editable-targets) and for typeahead.
Without it, <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Alt</kbd> always reads as a command. Combo matching does not read
it.

Only the [editable-target](#editable-targets) check reads the composed path,
to find the element the press began on. React's synthetic events have no
`composedPath` of their own, so the check reads `nativeEvent.composedPath()`
instead. Without either, it reads `target` alone, and a field inside a shadow
root reads as its host.

### KeyRoveCode

The `code` an event carries: the physical key, such as `KeyJ` or `ArrowDown`.
Any string is accepted; the union exists so editors complete the codes
keyrove binds by default. It does not validate. Bindings, which add modifiers
and lists, use [`KeyCombo`](#keycombo).

```ts
type KeyRoveCode =
  | 'ArrowUp'
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown'
  | (string & {});
```

### KeyCombo

A binding string: one [combo](#combos), such as `'KeyJ'` or
`'ctrl+ArrowDown'`, or a comma-separated list of them, such as
`'ArrowDown, KeyJ'`. It types the `keys` values, `focusKey` in the attribute
builders, and the second argument of
[`matchesCombo`](#matchescombo-event-combo). Where a move is bound, `'none'`
binds it to no key and returns the default key to the browser.

```ts
type KeyCombo = KeyRoveCode; // the same open string, in a binding's role

const next: KeyCombo = 'ArrowDown, ctrl+KeyJ';
const options: KeyRoveOptions = { keys: { next, pageDown: 'none' } };
```

Like `KeyRoveCode`, it accepts any string, including values read from
attributes or data, and does not validate the grammar.

### MoveAction, MoveResult, Move

```ts
type MoveAction =
  | 'home'
  | 'end'
  | 'homeRow' // grid only: first cell of the focused row
  | 'endRow' // grid only: last cell of the focused row
  | 'next' // +1 item in DOM order: a list item, or a grid cell
  | 'prev'
  | 'nextRow' // grid only: +1 row, shifts on a short last row
  | 'prevRow'
  | 'pageUp'
  | 'pageDown'
  | 'exit' // from a nested root to the group around it
  | 'enter' // from an item into the root nested inside it
  | 'focus' // an element's own data-keyrove-focus-key
  | 'tabNext' // Tab, sent where data-keyrove-tab-next says
  | 'tabPrev'; // Shift+Tab, sent where data-keyrove-tab-prev says

// what keyRove returns for a consumed keypress
type MoveResult = {
  action: MoveAction;
  from: Element | null;
  to: Element | null;
  extend: boolean; // Shift held on a stride action's key, in an extend group
};

// what onMove receives: a move that has somewhere to go
type Move = MoveResult & { to: Element };
```

### KeyRoveOptions

What [`keyRove`](#options) and [`rove`](#rove-element-action-options) take:
the group settings, [`from` and `focus`](#from-and-focus), and `onMove`.
`Options` is its earlier name, still
exported as the same type. It is deprecated and will be removed in the next
major version.

```ts
type KeyRoveOptions = GroupOptions & {
  from?: Element | null; // the item a stride starts from
  focus?: boolean; // false: report the move, leave focus alone
  onMove?: (move: Move) => void;
};

/** @deprecated Use KeyRoveOptions. */
type Options = KeyRoveOptions;
```

### GroupOptions, StrideAction

All group settings are optional; see [options](#options) for fallbacks.
`StrideAction` covers movement through the item sequence. It excludes `exit`,
`enter`, `focus`, `tabNext` and `tabPrev`. `BoundaryAction` names `exit` and `enter`, the moves
[across a nested root's boundary](#exit-and-enter), for typing a `keys` map.

```ts
type GroupOptions = {
  items?: string | ((root: Element) => Element[]);
  root?: string;
  cols?: number | 'auto'; // 'auto': the grid's tracks, else the first line's items
  loop?: boolean;
  orientation?: 'horizontal' | 'vertical' | 'both';
  pageLength?: number;
  extend?: boolean; // each default key also answers with Shift held
  fieldEdges?: boolean; // bare arrows leave a text field at its edges
  keys?: Partial<Record<StrideAction | BoundaryAction, KeyCombo | 'none'>>;
  focusKeys?: Record<string, string | Element>;
  tabNext?: (focused: Element) => Element | string | null;
  tabPrev?: (focused: Element) => Element | string | null;
  skip?: string | ((element: Element) => boolean);
  preferred?: string | ((item: Element) => boolean);
  rovingTabindex?: boolean;
};

type StrideAction = Exclude<
  MoveAction,
  BoundaryAction | 'focus' | 'tabNext' | 'tabPrev'
>;

type BoundaryAction = 'exit' | 'enter';
```

### TypeaheadOptions, TypeaheadResult, TypeaheadMove

What [`createTypeahead`](#createtypeahead-options) and its handler take, and
what the handler returns. The result has `MoveResult`'s shape with its own
action. `AnyMove` is any handler's move: type an `onMove` with it when one
object is passed to `keyRove`, `createTypeahead` and `treeBranch`.

```ts
type TypeaheadOptions = Pick<
  GroupOptions,
  'items' | 'root' | 'skip' | 'rovingTabindex' | 'preferred'
> & {
  label?: (item: Element) => string; // the text an item is matched by
  resetMs?: number; // buffer lifetime, default 500
  matchMode?: 'prefix' | 'cycle'; // how repeated characters match, default 'prefix'
  foldDiacritics?: boolean; // ignore accents and other marks, default true
  onMove?: (move: TypeaheadMove) => void;
};

type TypeaheadResult = {
  action: 'typeahead';
  from: Element | null;
  to: Element | null; // null: the match is already focused, or a mid-buffer space matches nothing
};

// what onMove receives: a move that actually happened
type TypeaheadMove = TypeaheadResult & { to: Element };

// what an onMove shared by every handler receives
type AnyMove = Move | TypeaheadMove | TreeBranchMove;
```

### TreeBranchOptions, TreeBranchResult, TreeBranchMove

What [`treeBranch`](#treebranch-event-options) takes and returns. The result
has `MoveResult`'s shape with the tree's own actions.

```ts
type TreeBranchOptions = Pick<
  GroupOptions,
  'items' | 'root' | 'skip' | 'rovingTabindex' | 'preferred'
> & {
  onToggle: (item: Element, open: boolean) => void; // opens or closes a folder
  expanded?: (item: Element) => boolean | null; // over aria-expanded
  level?: (item: Element) => number; // over aria-level and nesting
  onMove?: (move: TreeBranchMove) => void;
};

type TreeBranchResult = {
  action: 'expand' | 'collapse' | 'child' | 'parent';
  from: Element | null;
  to: Element | null; // null after an expand or a collapse, or when the target refused focus
};

// what onMove receives: a move that actually happened
type TreeBranchMove = TreeBranchResult & {
  action: 'child' | 'parent';
  to: Element;
};
```

### RovingTabindexOptions, InitRovingTabindexOptions

What [`followFocus`](#followfocus-event-options),
[`captureFocus`](#capturefocus-root-options) and
[`initRovingTabindex`](#initrovingtabindex-root-options) take: the group
settings that decide which elements are the group's roving items and which
one the stop returns to, and for `initRovingTabindex`, the item to give the
stop and the items a fresh stop goes to first.

```ts
type RovingTabindexOptions = Pick<
  GroupOptions,
  'items' | 'root' | 'skip' | 'rovingTabindex' | 'preferred'
>;

type InitRovingTabindexOptions = RovingTabindexOptions & {
  initial?: Element | null; // the item to hold the stop, when it can
  eligible?: string | ((item: Element) => boolean); // the items a fresh stop goes to first
};
```
