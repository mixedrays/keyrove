---
title: Key combos
description: Combo syntax, matching and precedence, and the keys left unbound
---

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
