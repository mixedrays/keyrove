# Architecture

How the code is shaped: the modules in the library, the engines the public functions share, the path a keypress takes, and the rules every module keeps. Read it before you write library code.

## Layers

Every path is under `packages/keyrove/src/`.

| Layer        | Path                                                                                                                                                 | Owns                                                                                                                                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Names        | `types.ts`, `attributes.ts`, `keyAttribute.ts`                                                                                                       | Every type, the `KEYROVE_ATTR_*` constants, and the one spelling of a move's key attribute (`nextRow` is `data-keyrove-next-row-key`) that readers and builders share. `types.ts` and `attributes.ts` import nothing |
| Helpers      | `utils.ts`                                                                                                                                           | Combo matching (`matchesCombo`), modifier and editable-target checks, attribute reading                                                                                                                              |
| Roots        | `nesting.ts`                                                                                                                                         | Finding roots: the nearest root at or above a target, the listener's element (`<html>` for a document or window), the root an item belongs to, and the root around or inside an element                              |
| Strides      | `position.ts`                                                                                                                                        | Pure stride arithmetic: a move's destination, then its fallbacks. Reading direction never reaches it                                                                                                                 |
| Groups       | `group.ts`                                                                                                                                           | `readGroups` and the `Group` it returns: the item sequence, the focused item, own items, the roving stop, and `move` and `cross`, which land focus                                                                   |
| Settings     | `config.ts`                                                                                                                                          | One group's settings: the layout (list or grid, columns including `auto`, orientation, loop), explicit key bindings, page length, text direction, and the focus keys under the listener                              |
| Keys         | `bindings.ts`                                                                                                                                        | The binding table a press is matched against: focus keys, then explicit bindings, then the defaults of unbound moves. The only layer where reading direction matters                                                 |
| Boundaries   | `boundary.ts`                                                                                                                                        | `exit` and `enter` between nested roots                                                                                                                                                                              |
| Tab          | `tabRedirect.ts`                                                                                                                                     | Tab redirects: the selector a Tab or Shift+Tab press names, from the focused element or its roving group's root, and the landing on its first match that takes focus                                                 |
| Entry points | `keyRove.ts`, `rove.ts`, `createTypeahead.ts`, `treeBranch.ts`, `initRovingTabindex.ts`, `followFocus.ts`, `captureFocus.ts`, `attributeBuilders.ts` | The public functions, one per file, built from the layers above                                                                                                                                                      |
| Public entry | `index.ts`                                                                                                                                           | What the package exports                                                                                                                                                                                             |

The library imports downward only: names, helpers, roots and strides, groups, then settings, keys, boundaries and Tab redirects, then the entry points. No module imports an entry point, and nothing but `index.ts` imports for export. Nothing checks it, so review does. Imports name the file with its `.js` extension; `index.ts` is the public entry, never a barrel the library imports through.

## Shared engines

- **Group reader.** `readGroups` (`group.ts`) is how every entry point finds roots and items, so all of them read `items`, `root`, `skip`, `rovingTabindex` and `preferred` the same way, and one options object configures `keyRove`, `createTypeahead`, `initRovingTabindex` and `followFocus` alike. Calls that name none of those five share one attribute reader.
- **Walk and landing.** `walkOn` with `walkTargets` (`position.ts`) yields a destination and its fallbacks, and `group.move` lands on it. `keyRove`, `rove` and `createTypeahead` all move through them, so a target that refuses focus is passed over the same way everywhere.
- **Stop placement.** `group.placeStop` is the one writer of a roving group's `tabindex` values, for `initRovingTabindex`, `followFocus` and `captureFocus`; `group.move` carries the stop as focus moves.
- **Key attribute spelling.** `keyAttribute` gives `config.ts`, which reads key attributes, and `attributeBuilders.ts`, which writes them, the same names.

## A keypress

`keyRove(e, options)` in order:

1. **Claimed or composing.** A press an earlier handler claimed with `preventDefault()`, or one an IME is composing, is left alone.
2. **Tab redirects.** Tab or Shift+Tab, with no other modifier, from an element with a `tab-next` or `tab-prev` (or a roving item whose root has one) lands on the first match of its selector that takes focus. A target that is a roving item takes its group's stop. A selector matching nothing lets the press go on. This runs before the field guard, since Tab edits no text.
3. **Fields.** From a text field, select or editable content, a press goes on only with a command modifier, and only a focus key can fire.
4. **The group.** `readGroups(options).at(target, currentTarget)` finds the pressed group: the nearest root at or above the target, else the listener's element.
5. **Settings.** `readConfig` reads the group's settings. `readFocusKeys` reads the focus keys as far as the listener's element reaches, across sibling groups and out of nested roots.
6. **The binding.** `findBinding` matches the press against the binding table. When no default key and no explicit binding could match, it skips the layout, so `cols: 'auto'` measures the page only for a press that could move. Under `extend`, each default also answers with Shift added.
7. **The destination.** A focus key goes to its target, in the group around it. `exit` and `enter` cross between nested roots, and claim the key only where there is somewhere to go. A stride walks from the focused item; from outside the group, only `next`, `prev`, `nextRow` and `prevRow` enter it.
8. **The landing.** `group.move` calls `preventDefault()`, carries the roving stop to the target before focusing it, since `tabindex="0"` is what makes a bare item focusable, then calls `focus()` and checks it took. A target that refuses focus, hidden or inert, gets the stop put back, and the walk goes on to the next fallback.

It returns `null` for a press it left alone, and `{ action, from, to, extend }` for one it claimed, with `to: null` where the move had nowhere to go and `extend` true for a stride made with Shift in an `extend` group. `onMove` fires only when focus moved.

`rove` makes the same walk and landing from code and skips the binding table. `createTypeahead` matches labels instead of keys and lands the same way. `treeBranch` matches only ← and →, swapped in right to left, reads the focused row's folder state and depth from its ARIA, walks to a first child or a parent by depth, and lands the same way; opening and closing go to the caller's `onToggle`.

## Rules

- **No instance.** Every call reads the DOM and the settings afresh, so a change to the items or the attributes needs nothing updated. `createTypeahead` is the one function with state: its buffer lives in the closure it returns, timed by `Date.now()` per press rather than a timer, so there is nothing to clean up. `captureFocus` returns a closure too, but it holds one snapshot for one change, and its restore reads the group again.
- **Lazy reads.** A `Group` is a class whose getters read the items, focused item, own items, roving items and stop on first use, so resolving one allocates a single object per press and reads only what the press needs. The layout is lazy too, since `auto` columns read the page's layout.
- **Options first, then attributes, field by field.** Each setting falls back to its attribute on its own, and `keys` falls back move by move, so markup and options mix freely.
- **Attributes are strings.** A bare attribute is on and only `"false"` turns it off (`hasEnabledAttribute`). A count below 1 falls back to its default. A shadow root reads as a root with no attributes.
- **Events are structural.** `KeyRoveEvent` names only the fields keyrove reads, so DOM events and React's synthetic events both fit with no React dependency. keyrove calls `preventDefault()` only on a press it claims, and a non-null result means claimed, so handlers chain with `||`: `keyRove(e) || typeahead(e)`.
- **Focus is checked, not assumed.** `focus()` fails silently, so every landing asks whether the target holds focus afterwards.
- **No browser globals assumed.** Node type constants are spelled out (`DOCUMENT_NODE = 9`) and `getComputedStyle` is checked before use.
- **Shadow roots.** The focused element is read from the target's root node, not `document`, and a listener attached to a shadow root navigates the groups inside it.
- **Write only what changes.** Stop placement writes a `tabindex` only when it differs, so the `focusin` after one of keyRove's own moves writes nothing.
- **Exports.** `@mixedrays/keyrove` has one entry, `.`, an unminified ES module with source maps and declarations, marked `sideEffects: false`. `index.ts` names every export, and lists types by name rather than `export *`, so the internal types in `types.ts` stay internal. Every `KEYROVE_ATTR_*` constant is exported, since `attributes.ts` holds nothing else. A new public function gets JSDoc with `@param` and `@returns`, and an entry in the API reference.
