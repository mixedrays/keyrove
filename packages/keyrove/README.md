# @mixedrays/keyrove

[![npm](https://img.shields.io/npm/v/@mixedrays/keyrove?color=4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove)
[![npm downloads](https://img.shields.io/npm/dm/@mixedrays/keyrove?color=4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove)
[![minzipped size](https://img.shields.io/bundlejs/size/%40mixedrays%2Fkeyrove?color=4f46e5&label=minzipped%20size)](https://bundlejs.com/?q=%40mixedrays%2Fkeyrove)
[![dependencies](https://img.shields.io/badge/dependencies-0-4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove?activeTab=dependencies)
[![types](https://img.shields.io/npm/types/@mixedrays/keyrove?color=4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove)
[![license](https://img.shields.io/npm/l/@mixedrays/keyrove?color=4f46e5)](https://github.com/mixedrays/keyrove/blob/main/LICENSE)

Framework-agnostic arrow-key navigation and roving tabindex for lists, responsive grids and trees. Automatically detect CSS grid columns as layouts change.

**[Documentation](https://keyrove.pages.dev)** ·
[Installation](https://keyrove.pages.dev/docs/installation) ·
[Examples](https://keyrove.pages.dev/docs/examples) ·
[API reference](https://keyrove.pages.dev/docs/api) ·
[Troubleshooting](https://keyrove.pages.dev/docs/troubleshooting) ·
[Changelog](https://github.com/mixedrays/keyrove/blob/main/packages/keyrove/CHANGELOG.md)

```sh
pnpm add @mixedrays/keyrove
```

keyrove moves DOM focus and renders no UI. It has no runtime dependencies.

## Usage

Mark navigable elements with `data-keyrove-item`, give them a tab stop, and pass
the container's keydown event to `keyRove`.

```html
<ul id="menu">
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
  <li data-keyrove-item tabindex="0">Sent</li>
</ul>
```

```ts
import { keyRove } from '@mixedrays/keyrove';

const menu = document.querySelector<HTMLElement>('#menu')!;
menu.addEventListener('keydown', (e) => keyRove(e));
```

To configure the same list without item attributes, pass an `items` selector.
Keep `tabindex="0"` on the list items:

```ts
menu.addEventListener('keydown', (e) => keyRove(e, { items: 'li' }));
```

`keyRove` accepts native keyboard events and compatible framework events,
including React's synthetic events:

```tsx
<ul onKeyDown={(e) => keyRove(e)}>
  {items.map((item) => (
    <li key={item.id} data-keyrove-item tabIndex={0}>
      {item.label}
    </li>
  ))}
</ul>
```

The [installation guide](https://keyrove.pages.dev/docs/installation) shows vanilla JavaScript, React, Vue
and Svelte.

Items with `tabindex="0"` are each a tab stop. For one stop per group, follow
[roving setup](https://keyrove.pages.dev/docs/roving-setup).

## Features

- **[Lists](https://keyrove.pages.dev/docs/examples/basic) and [grids](https://keyrove.pages.dev/docs/examples/grid):** move by item,
  row, ends or pages. Lists can [loop](https://keyrove.pages.dev/docs/examples/looping-lists), and a grid can
  [count its columns](https://keyrove.pages.dev/docs/examples/responsive-grid) from the layout.
- **[Trees](https://keyrove.pages.dev/docs/examples/tree-view):** navigate visible rows, and handle ← and →
  with `treeBranch` while your widget opens and closes branches.
- **[Focused, current and selected items](https://keyrove.pages.dev/docs/focused-current-selected):** three separate states, so a
  widget can select as it moves, wait for Enter, or keep focus in a
  [search field](https://keyrove.pages.dev/docs/examples/command-palette) while the current item moves.
- **[Custom keys](https://keyrove.pages.dev/docs/examples/custom-keys):** bind moves to physical keys with
  exact modifiers, list several keys per move, or switch a move off with `none`.
- **[Horizontal and right-to-left lists](https://keyrove.pages.dev/docs/examples/horizontal-lists):** default
  arrows follow the text direction.
- **[Roving tabindex](https://keyrove.pages.dev/docs/examples/roving-tabindex):** one tab stop per group that
  follows focus, and focus restored after an item moves or is removed.
- **[Typeahead](https://keyrove.pages.dev/docs/examples/typeahead):** find items by label, ignoring case and
  accents.
- **[Skipped items](https://keyrove.pages.dev/docs/examples/skipped-items):** pass over headings and disabled
  items.
- **[Nested roots](https://keyrove.pages.dev/docs/examples/nested-roots):** groups with their own keys under
  one listener, with keys to enter and exit.
- **[Focus keys](https://keyrove.pages.dev/docs/examples/focus-keys):** shortcuts that focus an item or panel
  from anywhere under the listener.
- **[Tab redirects](https://keyrove.pages.dev/docs/examples/tab-redirects):** name where Tab goes from an
  element, such as back to the start of a dialog.
- **[Text fields](https://keyrove.pages.dev/docs/examples/editable-targets):** fields keep their editing keys,
  and arrows can leave them at the edge of the text.
- **[Range selection](https://keyrove.pages.dev/docs/examples/listbox#range-selection-with-shift):** Shift with
  a default key makes the same move and reports `extend: true`.

Roles, ARIA, selection and activation stay with your widget.

## Exports

| Export                                                                                                     | Purpose                                                           |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| [`keyRove(event, options?)`](https://keyrove.pages.dev/docs/api#keyrove-event-options)                     | Handles a keydown and reports the focus move.                     |
| [`rove(element, action, options?)`](https://keyrove.pages.dev/docs/api#rove-element-action-options)        | Moves focus by action name, such as `'next'`, without a keypress. |
| [`createTypeahead(options?)`](https://keyrove.pages.dev/docs/api#createtypeahead-options)                  | Creates a type-to-focus handler.                                  |
| [`treeBranch(event, options)`](https://keyrove.pages.dev/docs/api#treebranch-event-options)                | Opens, closes and climbs a tree on ← and →.                       |
| [`matchesCombo(event, combo)`](https://keyrove.pages.dev/docs/api#matchescombo-event-combo)                | Tests a key combination in your own handlers.                     |
| [`initRovingTabindex(root, options?)`](https://keyrove.pages.dev/docs/api#initrovingtabindex-root-options) | Initializes or repairs a group's roving tab stop.                 |
| [`followFocus(event, options?)`](https://keyrove.pages.dev/docs/api#followfocus-event-options)             | Updates the roving tab stop as focus moves.                       |
| [`captureFocus(root, options?)`](https://keyrove.pages.dev/docs/api#capturefocus-root-options)             | Keeps focus on an item that moves or is removed.                  |
| [`rootAttributes`, `itemAttributes`](https://keyrove.pages.dev/docs/api#attribute-builders)                | Build the attributes with type checking.                          |
| [`KEYROVE_ATTR_*`](https://keyrove.pages.dev/docs/api#constants)                                           | Constants for attribute names.                                    |
| [Types](https://keyrove.pages.dev/docs/api#types)                                                          | Event, configuration and result types.                            |

`toggleTabIndex` and the `Options` type are deprecated, and will be removed in
the next major version.

`keyRove` returns `null` for a key it left alone, and `{ action, from, to, extend }`
for one it consumed, with `to: null` when focus had nowhere to go. Handlers
therefore chain with `||`:

```ts
import { createTypeahead, keyRove } from '@mixedrays/keyrove';

const typeahead = createTypeahead();

menu.addEventListener('keydown', (e) => keyRove(e) || typeahead(e));
```

Pass `onMove` to run code after each move. See the
[return value](https://keyrove.pages.dev/docs/api#return-value) for the exact rules.

## Attributes and options

Describe a group with attributes, options or both. Options override attributes
one setting at a time, and an omitted option falls back to its attribute, then
the default. Some differ in
[scope and what they replace](https://keyrove.pages.dev/docs/attributes-and-options#configuration-differences).

| Attribute                      | Option           | On   | Default     | Meaning                                                                                                                           |
| ------------------------------ | ---------------- | ---- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `data-keyrove-item`            | `items`          | item | —           | Marks an element as navigable. As an option: a selector run inside the root, or `(root) => Element[]`.                            |
| `data-keyrove-skip`            | `skip`           | item | —           | Passed over when moving; stays in the DOM order. As an option: a selector or `(element) => boolean`.                              |
| `data-keyrove-roving-tabindex` | `rovingTabindex` | item | —           | Moves the `tabindex="0"` tab stop with focus. As an option: one boolean for the whole group.                                      |
| `data-keyrove-preferred`       | `preferred`      | item | —           | The item the roving stop returns to when focus leaves the group. As an option: a selector or `(item) => boolean`.                 |
| `data-keyrove-root`            | `root`           | root | —           | Marks the navigation root explicitly, instead of using the listener's element. As an option: the selector a root answers to.      |
| `data-keyrove-cols`            | `cols`           | root | `1`         | Column count; above 1 the group navigates as a grid. `auto` counts CSS grid tracks, else the first line's items, per keypress.    |
| `data-keyrove-page-length`     | `pageLength`     | root | `10`        | Items per page jump — whole rows in a grid.                                                                                       |
| `data-keyrove-next-key`        | `keys.next`      | root | axis arrow  | Combo for the next item — the next cell, in a grid. E.g. `KeyJ` or `ctrl+ArrowRight`.                                             |
| `data-keyrove-prev-key`        | `keys.prev`      | root | axis arrow  | Combo for the previous item.                                                                                                      |
| `data-keyrove-next-row-key`    | `keys.nextRow`   | root | `ArrowDown` | Combo for the next row, usually in the same column. Grids only.                                                                   |
| `data-keyrove-prev-row-key`    | `keys.prevRow`   | root | `ArrowUp`   | Combo for the previous row. Grids only.                                                                                           |
| `data-keyrove-home-key`        | `keys.home`      | root | `Home`      | Combo for the first item — the grid's first cell, `ctrl+Home` there by default.                                                   |
| `data-keyrove-end-key`         | `keys.end`       | root | `End`       | Combo for the last item — the grid's last cell, `ctrl+End` there by default.                                                      |
| `data-keyrove-home-row-key`    | `keys.homeRow`   | root | `Home`      | Combo for the focused row's first cell. Grids only.                                                                               |
| `data-keyrove-end-row-key`     | `keys.endRow`    | root | `End`       | Combo for the focused row's last cell. Grids only.                                                                                |
| `data-keyrove-page-up-key`     | `keys.pageUp`    | root | `PageUp`    | Combo for the page jump back.                                                                                                     |
| `data-keyrove-page-down-key`   | `keys.pageDown`  | root | `PageDown`  | Combo for the page jump forward.                                                                                                  |
| `data-keyrove-exit-key`        | `keys.exit`      | root | —           | Combo leaving this nested root for the group around it.                                                                           |
| `data-keyrove-enter-key`       | `keys.enter`     | root | —           | Combo entering the root nested in the focused item.                                                                               |
| `data-keyrove-focus-key`       | `focusKeys`      | any  | —           | Combo focusing this element, from anywhere under the listener, e.g. `ctrl+shift+KeyE`. As an option: combo → element or selector. |
| `data-keyrove-tab-next`        | `tabNext`        | any  | —           | Selector for where Tab goes from this element, or from a roving group's items on its root. As an option: `(focused) => target`.   |
| `data-keyrove-tab-prev`        | `tabPrev`        | any  | —           | Selector for where Shift+Tab goes. As an option: `(focused) => target`.                                                           |
| `data-keyrove-loop`            | `loop`           | root | —           | Next/prev wrap past the ends of a list. Grids never wrap.                                                                         |
| `data-keyrove-orientation`     | `orientation`    | root | —           | `horizontal` gives a list's next/prev `ArrowRight`/`ArrowLeft`, `both` all four arrows. RTL-aware, trimmed, any case.             |
| `data-keyrove-extend`          | `extend`         | root | —           | Each default key also answers with Shift held, and the move reports `extend: true`, for range selection.                          |
| `data-keyrove-field-edges`     | `fieldEdges`     | root | —           | A bare arrow leaves a text field at the edge of its text, and a move onto one places its caret there.                             |
| `data-keyrove-typeahead`       | `label`          | item | text        | Label for type-to-focus, when the item's own text is not it. As an option: `(item) => string`.                                    |

The boolean attributes are enabled when bare or set to `"true"`; set one to
`"false"` to disable it. A move's key is a [combo](https://keyrove.pages.dev/docs/api#combos), a
comma-separated list of them, or `none`. The axis arrows are ↓ and ↑ in a
vertical list, → and ← in a horizontal list or a grid (swapped in right to
left), and all four in a `both` list.

`onMove`, `from` and `focus` are options only. Not every function reads every
option; its section in the [API reference](https://keyrove.pages.dev/docs/api) says which.

## License

MIT
