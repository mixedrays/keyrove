# API guide

Rules every public function, option and attribute follows, current and future. "Must" is a rule, and "prefer" is a default you can argue with. Before you add an option, an attribute, an action or a name, check it here, then search `types.ts` for an existing one.

## 1. Naming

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
| A move with no key                 | `'none'` (§9)                                                |

- **No `dir` option.** Direction is read from the DOM: the nearest `dir`, then the computed `direction`.
- **A boolean that turns behavior on or off names what it covers,** so it can't be taken for a value: `rovingTabindex`, `foldDiacritics`.
- **No boolean traps.** A boolean says one thing. When the values are modes rather than on and off, use a string union (`orientation`, `matchMode`), never two booleans that conflict.
- **Public functions say their kind.** `create*` makes something stateful (`createTypeahead`), a bare verb is an action (`rove`, `initRovingTabindex`, `followFocus`, `captureFocus`), a noun is a pure helper (`rootAttributes`, `itemAttributes`), and `is*`, `has*` and `matches*` answer yes or no (`matchesCombo`). `keyRove` is the handler, named after the library. `treeBranch` is a stateless handler too, named for the part of the tree it handles, so it has no `create`. Nothing checks this, so review does.

## 2. Results and callbacks

Every keypress handler returns the same shape:

```ts
type Result =
  | null // Left the key alone: the browser's default stands.
  | { action: MoveAction; from: Element | null; to: Element | null }; // Claimed: preventDefault() was called.
```

- **`to: null` is a claimed no-op:** nowhere to go, or the target is already focused.
- **`from` is where the move started:** the group's focused item, else the item holding its roving stop, else `null` (for a focus key, the target's group). A move that lands on that stop has `from === to`. Three moves differ: a stride given the `from` option reports that item, or `null` if it is not one of the group's, a focus key that jumps to a non-item reports `null`, and a Tab redirect reports the focused element.
- **`keyRove`'s result adds `extend`,** always present: `true` when Shift was held on a stride action's key in an `extend` group, so a widget extends its selection without reading the event. `rove` reports `false`, and a typeahead result has no `extend`.
- **Non-null means claimed,** so handlers chain with `||`: `keyRove(e) || typeahead(e)`. A new handler follows the same contract, as `createTypeahead`'s does.
- **A press an earlier handler claimed is left alone.** Every handler returns `null` when `defaultPrevented` is set.
- **`onMove` fires only when focus moved,** or, under `focus: false`, when a stride has an item to go to; never for a no-op or a target that refused focus. It gets the result, with `to` an element.
- **One object, not positional arguments.** Context goes on the result, never in a second argument, and its type is named and exported: `Move`, `TypeaheadMove`, `TreeBranchMove`, and `AnyMove` for one options object serving every handler.
- **Functions that place a stop return the element holding it,** or `null`: `initRovingTabindex`, `followFocus` and the restore `captureFocus` returns. `rove` returns what a keypress would.
- **Nullish in, no-op out.** `rove` and `initRovingTabindex` return `null` for a nullish element.

## 3. Actions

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

## 4. Markup

- **keyrove writes `tabindex` and nothing else,** only on roving items, and on the element `toggleTabIndex` is given. Roles, `aria-*`, ids, classes and state attributes belong to the application.
- **Infer, with an explicit setting that wins.** Where an inference reads the page and can be wrong, take a setting that overrides it: a typeahead label is `label`, then `data-keyrove-typeahead`, then the item's text; `cols` takes a number over counting; `initial` wins over an existing stop.
- **Items are designated, not inferred.** An item carries `data-keyrove-item` or matches `items`; its ARIA role doesn't make it one.
- **Disabled means `disabled`.** An item with the attribute, or matching `:disabled` inside a `<fieldset disabled>`, is never a destination, the focused item or the stop's holder. It leaves a list's item sequence, but keeps its place in a grid's, where the layout still gives it a column. `aria-disabled` alone does none of this: the item still takes focus. A skipped item keeps its place but is never a destination.
- **The item sequence is DOM order.** CSS reordering doesn't change it; an `items` function can return another order.

## 5. Shared option types

Declare these once, in `types.ts`, with JSDoc, and build the rest from them with `Pick` and `&`.

- **`RovingTabindexOptions`** (`items`, `root`, `skip`, `rovingTabindex`, `preferred`) decides a group's items, and which one the stop returns to. Every function takes it, so one object configures all of them.
- **`GroupOptions`** adds the layout and the keys: `cols`, `loop`, `orientation`, `pageLength`, `keys`, `focusKeys`.
- **`KeyRoveOptions`** adds `from`, `focus` and `onMove`, for `keyRove` and `rove`. The first two describe one call rather than the group, so they have no attributes. `TypeaheadOptions`, `TreeBranchOptions` and `InitRovingTabindexOptions` add their own fields to `RovingTabindexOptions`.
- **`RootAttributeOptions` and `ItemAttributeOptions`** are the settings that can be written as attributes, on a root or on one item. The attribute builders take them.
- **A renamed type keeps its old name** as a `@deprecated` alias until the next major version, like `Options` for `KeyRoveOptions`.

## 6. Data attributes

- **Every attribute is `data-keyrove-` plus the kebab-case option name:** `pageLength` is `data-keyrove-page-length`. A move's key attribute is `data-keyrove-<move>-key`, spelled in `keyAttributes`. Group settings go on the root, item settings on the item.
- **Each has a `KEYROVE_ATTR_<NAME>` constant** in `attributes.ts`, flat rather than a map, so a bundler drops the unused ones. Code reads attributes through the constants, never a string literal.
- **Values are strings.** A bare attribute is on, and only `"false"` turns it off. A count below 1 falls back to its default. The builders write `"true"` or `"false"` for booleans.
- **Attributes are inputs.** keyrove never writes its own attributes, and writes no state attributes and no CSS variables.
- **A new setting offers an attribute and an option of the same name where it can,** as `cols`, `loop`, `orientation`, `pageLength` and `keys` do. Where the two differ in name, scope or what they replace (`items`, `root`, `skip`, `preferred`, `rovingTabindex`, `focusKeys`, the typeahead `label`), the difference goes in the configuration differences table in `apps/docs/content/docs/attributes-and-options.md`.

## 7. Frameworks

|                 | Vanilla                                             | React                          | Vue                                | Svelte                         |
| --------------- | --------------------------------------------------- | ------------------------------ | ---------------------------------- | ------------------------------ |
| The handler     | `el.addEventListener('keydown', (e) => keyRove(e))` | `onKeyDown={keyRove}`          | `@keydown="keyRove"`               | `onkeydown={keyRove}`          |
| Root attributes | In the markup, or `setAttribute`                    | `{...rootAttributes(options)}` | `v-bind="rootAttributes(options)"` | `{...rootAttributes(options)}` |

- **`KeyRoveEvent` is structural.** A field keyrove reads must exist on both the DOM's `KeyboardEvent` and React's synthetic event, or be optional and read as absent. React's events have no `composedPath`, so it is read from `nativeEvent` too.
- **Types stay assignable from every framework.** `KeyRoveCode` and `KeyCombo` are `KnownCode | (string & {})`, so a plain `string` fits while editors still complete keyrove's codes, and `getModifierState` is narrowed to `'AltGraph'` so React's parameter type fits.
- **No framework imports,** not even types.

## 8. Docs and JSDoc

- **JSDoc goes on every export and every public type field,** with its default in the text: "Defaults to 10."
- **A public function's JSDoc** says what it does, then has `@param` for each parameter and `@returns` for every result, `null` cases included.
- **Mark what is going away `@deprecated`,** with its replacement and the major version that removes it.
- **The API reference is written by hand** in `apps/docs/content/docs/api.md`: a new export gets its section, its types go under Types, and a new attribute goes under Attributes. `packages/keyrove/README.md` usually changes with it.
- **Before you ship, check names against this guide.** A new name needs a reason.

## 9. Key combos

A combo has one syntax everywhere, in attributes and options alike, like `"mod+KeyJ"`, where `mod` is ⌘ on Apple platforms and Ctrl elsewhere.

- **Codes, not keys.** The last part is a `KeyboardEvent.code`, the physical key whatever the layout: `KeyJ`, `ArrowDown`, `Comma`.
- **Modifiers** are `mod`, `ctrl`, `alt`, `shift` and `meta`, in any order and case. `control`, `option`, `cmd` and `command` are longer spellings.
- **Matching is exact.** Every declared modifier is held and no other is, so a bare `"ArrowDown"` leaves Ctrl+ArrowDown alone.
- **`extend` adds Shift to the defaults.** Each default binding also answers with Shift added, and a list's `home` and `end` with Ctrl+Shift too. Explicit bindings stay literal, so a printable one never takes a capital from typeahead.
- **A comma separates alternatives:** `"ArrowDown, KeyJ"`. An empty entry, or one with an unknown modifier, matches nothing and doesn't stop the others.
- **`'none'` takes a move's key away,** and its default key goes back to the browser. An empty value is unset, so the move keeps its default.
- **Precedence:** focus keys, then the root's explicit bindings, then the defaults of unbound moves. A replaced default isn't added back, so its key keeps its browser behavior. Two elements naming one focus key resolve in DOM order.
- **Fields and IMEs.** In a text field, select or editable content, nothing fires without a command modifier (Shift and AltGr don't count), and then only focus keys. A press mid-composition belongs to the IME.
- **Tab, Enter, Space and Escape stay unbound by default.** `exit` and `enter` have no default key, since Escape and Enter already mean something to the page. `tab-next` and `tab-prev` bind Tab and Shift+Tab on the element that carries them.

## 10. Settled choices

Choices that come up often, with the reason for each.

- **A grid never wraps,** per the APG grid pattern. `loop` is for lists.
- **keyrove moves focus, and nothing else.** Under `focus: false` it moves nothing and only names the item, so `aria-activedescendant` and scrolling are the application's too. Roles, ARIA, selection and what Enter, Space and clicks do belong to the application, which knows what its widget means.
- **One stateless handler.** `keyRove` reads the DOM on every press, so there is nothing to create, update or destroy. Typeahead is a separate handler from `createTypeahead`, so its buffer stays out of `keyRove`.
- **Trees read their shape from ARIA, and the widget toggles.** `treeBranch` reads `aria-expanded` and `aria-level` (or `role="group"` nesting), with `expanded` and `level` overriding them, and never writes them: opening and closing go to `onToggle`. Its keys follow the APG and can't be rebound; `*` and Enter stay the widget's.
- **Explicit bindings never flip for right to left.** Only the default horizontal arrows do.
- **The item sequence is DOM order,** not visual order, so it is the same whatever the CSS does.
- **Page jumps clamp.** A jump past the end lands on the first or last navigable item, and never goes back past its start.
- **keyrove moves a stop but never creates one.** The markup, or `initRovingTabindex` called after every render, gives a roving group its first stop.
- **An arrow resumes on the stop, and `rove` steps from it.** A stop without focus isn't visible, so an arrow that stepped past it would seem to skip an item. A button takes focus on every click, so a `rove` that resumed would never advance.
- **A target that refuses focus is passed over,** with its stop put back, and the walk goes on. So is one whose focus handler drops focus. One whose handler sends focus on to another element ends the move, with `to: null`.
- **Keep the public API small.** Anything only the library uses, or that's a second way to do something, stays unexported. It can be exposed later; it can't be taken back. A type is public only when `index.ts` names it.
- **Removals wait for a major version,** behind `@deprecated`: `toggleTabIndex` and the `Options` type.
