---
# Live page: https://keyrove.pages.dev/docs/introduction
title: Introduction
description: Add keyboard navigation to lists, grids and trees with one keydown handler, then choose keys and options while native Tab behavior keeps working.
keywords:
  [
    keyboard navigation,
    getting started,
    focus management,
    tab order,
    stateless,
    current item,
    selection,
  ]
titleTag: Introduction to keyboard navigation — keyrove
group: Guide
order: 1
---

keyrove moves focus through lists, grids and trees. Mark the items you want to
navigate and pass `keydown` events to `keyRove`. It finds and focuses the next
item without rendering UI or wrapping your components.

```html title="Markup"
<ul id="menu">
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
  <li data-keyrove-item tabindex="0">Sent</li>
</ul>
```

```ts title="The call"
import { keyRove } from '@mixedrays/keyrove';

const menu = document.querySelector<HTMLElement>('#menu')!;
menu.addEventListener('keydown', (e) => keyRove(e));
```

```ts title="No attributes"
// Keep <li tabindex="0">, but select items without data-keyrove-item.
import { keyRove } from '@mixedrays/keyrove';

const menu = document.querySelector<HTMLElement>('#menu')!;
menu.addEventListener('keydown', (e) => keyRove(e, { items: 'li' }));
```

This list supports arrows, <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd> and page jumps. <kbd class="kbd">Tab</kbd> still visits each
item. You can [change the keys](#which-keys-move-focus) and configure the group
with [attributes, options, or both](#where-a-group-is-described).

## How it works

1. **Items** are the elements marked with `data-keyrove-item`, read in DOM
   order. An `items` option can select them instead.
2. **The root** is the nearest element at or above the event target marked with
   `data-keyrove-root`, or the listener's element if none is marked. It contains
   the items and carries the group's settings.
3. **The handler**, `keyRove(event)`, reads the key, finds the target item and
   focuses it. It calls `preventDefault()` for handled keys, so navigation does
   not also scroll the page. Unhandled keys keep their browser defaults.

## Nothing to keep in sync

`keyRove` is stateless: it keeps nothing between keypresses. On each keypress
it reads the items and settings from the current DOM and the options you pass.
Add or remove items, change an attribute or resize a responsive grid, and the
next keypress follows the change, with no navigation instance to create, update
or destroy.

Some helpers keep what their job needs. The handler from `createTypeahead`
keeps the typed characters until a pause, and
[roving tabindex](/docs/examples/roving-tabindex) writes `tabindex` to the
items.

## Focused, current and selected items

An item can be focused, current or selected. These are three separate states,
and they can be on three different items:

| State    | What it means                                  | Who keeps it                                                                  |
| -------- | ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Focused  | It has browser focus, so it receives the keys. | The browser. keyrove moves it.                                                |
| Current  | The next move starts from it.                  | The focused item is the current one, unless you keep your own and pass it in. |
| Selected | The user chose it, such as a listbox's value.  | You, in `aria-selected` or your own state. keyrove never changes it.          |

In a plain list, focus is the only state you need. Keep the others apart when
the widget calls for it:

- **[A menu](/docs/examples/menu-button)** or a toolbar needs focus only.
- **[Tabs](/docs/examples/tabs)** select each tab as focus reaches it.
- **[A listbox](/docs/examples/listbox)** moves focus with the arrows and selects
  on <kbd class="kbd">Enter</kbd>.
- **[A picker with a preview](/docs/examples/current-item)** shows the current
  item and keeps the selected one until the user chooses.
- **[A command palette](/docs/examples/command-palette)** or a combobox keeps
  focus in its field while the current item moves through the results. Pass that
  item as [`from` with `focus: false`](/docs/api#from-and-focus).

See [which states you need](/docs/examples/current-item#which-states-you-need)
for the code behind each choice.

## What it handles

| Feature              | Behavior                                                                                                                                                                                        | Example                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Lists                | <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> move one item in DOM order                                                                                                                    | [Basic list](/docs/examples/basic)                                             |
| Grids                | <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> move a row; <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> move a cell                                                                     | [Grid](/docs/examples/grid)                                                    |
| First and last items | <kbd class="kbd">Home</kbd>/<kbd class="kbd">End</kbd> jump to list ends or grid row ends; <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Home</kbd>/<kbd class="kbd">End</kbd> jump to grid ends | [Grid](/docs/examples/grid)                                                    |
| Page jumps           | <kbd class="kbd">PageUp</kbd>/<kbd class="kbd">PageDown</kbd> move 10 items or rows by default                                                                                                  | [Page length](/docs/examples/basic#page-length)                                |
| Horizontal lists     | <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> follow the text direction                                                                                                                     | [Horizontal lists](/docs/examples/horizontal-lists)                            |
| Looping              | Next/previous wrap at list ends                                                                                                                                                                 | [Looping lists](/docs/examples/looping-lists)                                  |
| Roving tabindex      | One tab stop follows focus within a group                                                                                                                                                       | [Roving tabindex](/docs/examples/roving-tabindex)                              |
| Skipped items        | Pass over items marked with `data-keyrove-skip` or `disabled`                                                                                                                                   | [Skipped items](/docs/examples/skipped-items)                                  |
| Nested groups        | Each group has its own keys, with optional enter and exit bindings                                                                                                                              | [Nested roots](/docs/examples/nested-roots)                                    |
| Focus shortcuts      | Focus an item or panel from anywhere under the listener                                                                                                                                         | [Focus keys](/docs/examples/focus-keys)                                        |
| Typeahead            | Add `createTypeahead()` to focus items by typing their labels                                                                                                                                   | [Typeahead](/docs/examples/typeahead)                                          |
| Trees                | Navigate visible rows; `treeBranch` handles <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd>, and your code opens and closes branches                                                          | [Tree view](/docs/examples/tree-view)                                          |
| Current item         | Move an item you track while focus stays in a field                                                                                                                                             | [Command palette](/docs/examples/command-palette)                              |
| Range selection      | <kbd class="kbd">Shift</kbd> with a default key makes the same move and reports `extend: true`                                                                                                  | [Range selection](/docs/examples/listbox#range-selection-with-shift)           |
| Fields in a group    | A bare arrow can leave a text field at the edge of its text                                                                                                                                     | [Leaving a field](/docs/examples/editable-targets#leaving-a-field-at-its-edge) |
| Tab redirects        | Name where <kbd class="kbd">Tab</kbd> and <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> go from an element                                                                            | [Tab redirects](/docs/examples/tab-redirects)                                  |
| Moves from code      | Call `rove(list, 'next')` from a button, gamepad or remote                                                                                                                                      | [`rove`](/docs/api#rove-element-action-options)                                |

Text fields, selects and editable content keep their editing keys. See
[editable targets](/docs/examples/editable-targets) for the rules and exceptions.

## Where a group is described

Use `data-keyrove-*` attributes in your markup or pass options to the handler.
Options are useful when the HTML comes from a component library or CMS:

```ts
import { keyRove } from '@mixedrays/keyrove';

const config = { items: '[role="menuitem"]', loop: true };
const menu = document.querySelector<HTMLElement>('#share')!;

menu.addEventListener('keydown', (e) => keyRove(e, config));
```

Options override attributes one setting at a time. For example,
`keyRove(e, { loop: true })` enables looping while reading items and key bindings
from the markup.

See [attributes and options](/docs/attributes-and-options) for the full mapping,
or [options in JavaScript](/docs/examples/javascript-options) for a complete demo.

## Which keys move focus

Lists use `ArrowDown` for next and `ArrowUp` for previous by default. Set
`data-keyrove-next-key` and `data-keyrove-prev-key` on the root to use other
`KeyboardEvent.code` values or combinations such as `mod+KeyJ`:

```html
<ul data-keyrove-next-key="KeyJ" data-keyrove-prev-key="KeyK">
  …
</ul>
```

Here, <kbd class="kbd">J</kbd> and <kbd class="kbd">K</kbd> move focus, and the arrows return to their browser defaults.
Each group can have different bindings. <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd>, <kbd class="kbd">PageUp</kbd> and <kbd class="kbd">PageDown</kbd> can also
be rebound with their own key attributes.

See [custom keys](/docs/examples/custom-keys) for examples and the
[API reference](/docs/api#keys) for defaults, syntax and precedence.

## <kbd class="kbd">Tab</kbd> still works

keyrove uses `element.focus()`, preserving the browser's focus styling,
scrolling and focus announcements. An item also counts as focused when a link,
button or other element inside it has focus.

With the default bindings, <kbd class="kbd">Tab</kbd>, <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>, <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> and <kbd class="kbd">Escape</kbd> keep their
usual behavior. Items with `tabindex="0"` remain ordinary tab stops, reachable
with both <kbd class="kbd">Tab</kbd> and the bound navigation keys.

For a single tab stop per group, use
[roving tabindex](/docs/examples/roving-tabindex). <kbd class="kbd">Tab</kbd> enters and leaves the
group, while the bound keys move between its items.

## What it leaves to you

- **Roles and ARIA.** Set the roles, labels and states your widget needs.
  keyrove does not write `role`, `aria-selected` or `aria-activedescendant`.
- **Selection and activation.** Keep the [selected item](#focused-current-and-selected-items), decide what clicks,
  <kbd class="kbd">Enter</kbd> and <kbd class="kbd">Space</kbd> do, and
  add your own handlers. They are unbound by default.
- **Initial tab stops.** Make items focusable in your markup. For a roving
  group, give one item `tabindex="0"` and the others `-1`, or call
  [`initRovingTabindex`](/docs/api#initrovingtabindex-root-options) after rendering.

The [listbox example](/docs/examples/listbox) combines navigation with roles,
selection and tab stops.

## Which function?

- **Arrows, <kbd class="kbd">Home</kbd>, <kbd class="kbd">End</kbd> and page keys in a group**: [`keyRove`](/docs/api#keyrove-event-options) on `keydown`.
- **A move without a keypress**, from an on-screen button or a gamepad: [`rove`](/docs/api#rove-element-action-options), which takes an action name such as `'next'` where `keyRove` takes the event.
- **A current item that moves while focus stays elsewhere**, as in a combobox or a [command palette](/docs/examples/command-palette): `keyRove` or `rove` with [`from` and `focus: false`](/docs/api#from-and-focus).
- **Typing a label to focus an item**: [`createTypeahead`](/docs/api#createtypeahead-options), called when `keyRove` returns `null`.
- **One tab stop for the group**: [`initRovingTabindex`](/docs/api#initrovingtabindex-root-options) after rendering and [`followFocus`](/docs/api#followfocus-event-options) on `focusin`. See the [complete roving setup](/docs/installation#complete-roving-setup), also [in React, Vue and Svelte](/docs/installation#in-react-vue-and-svelte).
- **Focus after the focused item moves or is removed**: [`captureFocus`](/docs/api#capturefocus-root-options) before the change, and the function it returns after the render. See [after removing the focused item](/docs/installation#after-removing-the-focused-item), [after moving it](/docs/installation#after-moving-the-focused-item) and [rearrangeable lists](/docs/examples/rearrangeable-lists).
- **<kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> in a tree**: [`treeBranch`](/docs/api#treebranch-event-options), called when `keyRove` returns `null`, with your code to open and close branches.
- **Your own keys**, such as <kbd class="kbd">Enter</kbd> or <kbd class="kbd">Space</kbd>: [`matchesCombo`](/docs/api#matchescombo-event-combo) in your handler.

## Framework support

`keyRove` accepts native keyboard events and compatible framework events,
including React's synthetic events. See
[`KeyRoveEvent`](/docs/api#keyroveevent) for the required shape.

[Installation](/docs/installation) shows setup in vanilla JavaScript, React,
Vue and Svelte. Start with the [basic list](/docs/examples/basic) to try it.
