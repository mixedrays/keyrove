---
title: Actions
description: Every action a result can name, with its default key
---

- **Every result names its `action`,** typed by a union per function: `MoveAction` for `keyRove`, `StrideAction` for `rove`, `'typeahead'` for a typeahead handler, and `TreeBranchResult['action']` for `treeBranch`. Checking `action` tells which move happened.
- **Name an action after where it goes, never after a key.** Keys are rebound; the action stays. Use the vocabulary below, and add an action only for a move none of them covers, in camelCase.

| Action               | Meaning                                                          | Default key                                                                                          |
| -------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `next`, `prev`       | One item forward or back in DOM order, across row ends in a grid | ↓ and ↑; → and ← in a horizontal list or a grid, swapped in right to left; all four in a `both` list |
| `nextRow`, `prevRow` | One row down or up. Grids only                                   | ↓ and ↑                                                                                              |
| `home`, `end`        | The first or last item                                           | Home and End in a list, Ctrl+Home and Ctrl+End in a grid                                             |
| `homeRow`, `endRow`  | The first or last cell of the row. Grids only                    | Home and End                                                                                         |
| `pageUp`, `pageDown` | `pageLength` items or rows back or forward, clamped to the ends  | PageUp and PageDown                                                                                  |
| `exit`               | Out of a nested root, to the item in the group around it         | None                                                                                                 |
| `enter`              | Into the nested group inside the focused item, at its stop       | None                                                                                                 |
| `focus`              | To an element by its focus key, from anywhere under the listener | The element's own                                                                                    |
| `tabNext`, `tabPrev` | To the element the focused element's Tab redirect names          | Tab and Shift+Tab, on an element with `tab-next` or `tab-prev`                                       |
| `typeahead`          | To the next item whose label starts with what was typed          | Printable characters, through `createTypeahead`                                                      |
| `expand`, `collapse` | Asks the widget to open or close the focused folder; no move     | → and ←, swapped in right to left, through `treeBranch`                                              |
| `child`, `parent`    | To an open folder's first child, or to the row's parent          | → and ←, swapped in right to left, through `treeBranch`                                              |
