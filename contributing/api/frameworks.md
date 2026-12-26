---
title: Frameworks
description: How one handler fits every framework, and what keeps its types compatible
---

|                 | Vanilla                                             | React                          | Vue                                | Svelte                         |
| --------------- | --------------------------------------------------- | ------------------------------ | ---------------------------------- | ------------------------------ |
| The handler     | `el.addEventListener('keydown', (e) => keyRove(e))` | `onKeyDown={keyRove}`          | `@keydown="keyRove"`               | `onkeydown={keyRove}`          |
| Root attributes | In the markup, or `setAttribute`                    | `{...rootAttributes(options)}` | `v-bind="rootAttributes(options)"` | `{...rootAttributes(options)}` |

- **`KeyRoveEvent` is structural.** A field keyrove reads must exist on both the DOM's `KeyboardEvent` and React's synthetic event, or be optional and read as absent. React's events have no `composedPath`, so it is read from `nativeEvent` too.
- **Types stay assignable from every framework.** `KeyRoveCode` and `KeyCombo` are `KnownCode | (string & {})`, so a plain `string` fits while editors still complete keyrove's codes, and `getModifierState` is narrowed to `'AltGraph'` so React's parameter type fits.
- **No framework imports,** not even types.
