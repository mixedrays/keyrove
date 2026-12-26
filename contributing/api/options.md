---
title: Options and attributes
description: The shared option types, and how options are written as data attributes
---

## Shared option types

Declare these once, in `types.ts`, with JSDoc, and build the rest from them with `Pick` and `&`.

- **`RovingTabindexOptions`** (`items`, `root`, `skip`, `rovingTabindex`, `preferred`) decides a group's items, and which one the stop returns to. Every function takes it, so one object configures all of them.
- **`GroupOptions`** adds the layout and the keys: `cols`, `loop`, `orientation`, `pageLength`, `keys`, `focusKeys`.
- **`KeyRoveOptions`** adds `from`, `focus` and `onMove`, for `keyRove` and `rove`. The first two describe one call rather than the group, so they have no attributes. `TypeaheadOptions`, `TreeBranchOptions` and `InitRovingTabindexOptions` add their own fields to `RovingTabindexOptions`.
- **`RootAttributeOptions` and `ItemAttributeOptions`** are the settings that can be written as attributes, on a root or on one item. The attribute builders take them.
- **A renamed type keeps its old name** as a `@deprecated` alias until the next major version, like `Options` for `KeyRoveOptions`.

## Data attributes

- **Every attribute is `data-keyrove-` plus the kebab-case option name:** `pageLength` is `data-keyrove-page-length`. A move's key attribute is `data-keyrove-<move>-key`, spelled in `keyAttributes`. Group settings go on the root, item settings on the item.
- **Each has a `KEYROVE_ATTR_<NAME>` constant** in `attributes.ts`, flat rather than a map, so a bundler drops the unused ones. Code reads attributes through the constants, never a string literal.
- **Values are strings.** A bare attribute is on, and only `"false"` turns it off. A count below 1 falls back to its default. The builders write `"true"` or `"false"` for booleans.
- **Attributes are inputs.** keyrove never writes its own attributes, and writes no state attributes and no CSS variables.
- **A new setting offers an attribute and an option of the same name where it can,** as `cols`, `loop`, `orientation`, `pageLength` and `keys` do. Where the two differ in name, scope or what they replace (`items`, `root`, `skip`, `preferred`, `rovingTabindex`, `focusKeys`, the typeahead `label`), the difference goes in the configuration differences table in `apps/docs/content/docs/attributes-and-options.md`.
