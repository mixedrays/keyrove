---
title: Naming
description: How options, callbacks and functions are named, and the names already taken
---

- **Options** are camelCase nouns or adjectives, without an `is` or `should` prefix: `loop`, `cols`, `orientation`, `pageLength`, `rovingTabindex`.
- **Callbacks** are `on<Event>` for things that happen: `onMove`. keyrove holds no state, so there is no `on<Key>Change`.
- **Same idea, same name:**

| Idea                               | Name                                                         |
| ---------------------------------- | ------------------------------------------------------------ |
| Next and previous wrap at the ends | `loop` (default `false`, lists only)                         |
| Axis                               | `orientation: 'horizontal' \| 'vertical' \| 'both'`          |
| Columns, given or counted          | `cols`: a number, or `'auto'` to count them from the layout  |
| Rows per page jump                 | `pageLength` (default 10)                                    |
| Shift with a default key extends   | `extend` (default `false`), and `extend` on the result       |
| Which elements are items           | `items`: a selector or a function                            |
| Which elements are roots           | `root`: a selector                                           |
| Items a move passes over           | `skip`: a selector or a predicate                            |
| One tab stop for the group         | `rovingTabindex`                                             |
| The keys of each move              | `keys`, like `{ next: 'ArrowDown, KeyJ' }`                   |
| A key that focuses one element     | `focusKeys`, and `data-keyrove-focus-key` on the element     |
| Where Tab goes from an element     | `tabNext` / `tabPrev`, and `data-keyrove-tab-next` / `-prev` |
| The text an item is matched by     | `label`, and `data-keyrove-typeahead` on the item            |
| The item to hold the stop first    | `initial`                                                    |
| The item the stop returns to       | `preferred`, and `data-keyrove-preferred` on the item        |
| Items a fresh stop goes to first   | `eligible`                                                   |
| Focus moved                        | `onMove`                                                     |
| The item a move starts from        | `from`, on the options and on the result                     |
| Whether a move takes focus         | `focus` (default `true`)                                     |
| A move with no key                 | `'none'`, in [Key combos](key-combos.md)                     |

- **No `dir` option.** Direction is read from the DOM: the nearest `dir`, then the computed `direction`.
- **A boolean that turns behavior on or off names what it covers,** so it can't be taken for a value: `rovingTabindex`, `foldDiacritics`.
- **No boolean traps.** A boolean says one thing. When the values are modes rather than on and off, use a string union (`orientation`, `matchMode`), never two booleans that conflict.
- **Public functions say their kind.** `create*` makes something stateful (`createTypeahead`), a bare verb is an action (`rove`, `initRovingTabindex`, `followFocus`, `captureFocus`), a noun is a pure helper (`rootAttributes`, `itemAttributes`), and `is*`, `has*` and `matches*` answer yes or no (`matchesCombo`). `keyRove` is the handler, named after the library. `treeBranch` is a stateless handler too, named for the part of the tree it handles, so it has no `create`. Nothing checks this, so review does.
