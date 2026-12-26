---
title: Events and focus
description: Bubbling, refused focus, disabled elements and synthetic events
---

- **A bubbling keydown reaches every `keyRove` above it.** Each one read the focus the last had just moved, and moved it again. Handlers return `null` once `defaultPrevented` is set, and `keyRove` claims a press with `preventDefault()`. Propagation is left alone, for listeners that only observe.
- **`focus()` fails silently** on a hidden, inert or disabled element, and `onMove` used to fire anyway. Check that the target holds focus afterwards, put its stop back if it doesn't, and walk on.
- **A bare item takes focus only with a `tabindex`.** Carry the roving stop to the target before calling `focus()`, not after.
- **`disabled` reaches through `<fieldset disabled>`.** Read `:disabled`, not only the attribute: a button in a disabled fieldset refused every move onto it, so arrows never got past it. `aria-disabled` elements still take focus.
- **A form exposes its controls as named properties.** `<input name="document">` makes `'document' in form` true, so a form listener passed for a document and every key was ignored. Compare `nodeType` and values, never `in`.
- **A lookup in a plain object can land on an inherited name** like `constructor`. Use a `Map` or an array.
- **React's synthetic events have no `composedPath`.** Read it from `nativeEvent`. A path read after dispatch is empty.
