---
title: Settled choices
description: API choices that come up often, with the reason for each
---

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
