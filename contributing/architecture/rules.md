---
title: Architecture rules
description: What every module in the library keeps to
---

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
