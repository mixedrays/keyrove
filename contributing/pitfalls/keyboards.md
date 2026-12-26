---
title: Keyboards and typing
description: AltGr, virtual keyboards, IMEs, editable fields and folded letters
---

- **Windows reports AltGr as Ctrl+Alt.** Typing `@` or `€` on a German layout looks like a command; `getModifierState('AltGraph')` tells them apart.
- **Android's virtual keyboards send an empty `code`.** A combo with no code must match nothing.
- **An IME owns the arrows mid-composition,** walking its candidate list. Leave `isComposing` presses alone.
- **Not every input edits.** Checkboxes, buttons, file and color inputs ignore every key keyrove binds, so they aren't editable targets; an unknown type stays guarded. A `contenteditable="false"` island inside an editable region opts back out, but a `textarea` or `select` with the attribute still edits.
- **A leading space scrolls the page and activates buttons.** Typeahead treats a space as typing only mid-buffer.
- **Lower-casing can add a mark:** `İ` lower-cases to `i` plus a combining dot, so lower-case before NFD. Letters with no decomposition (`ø`, `ł`, `ß`) don't fold. A lone combining mark folds to nothing, which would match every label.
