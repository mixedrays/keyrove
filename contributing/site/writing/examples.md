---
title: Examples
description: What an example includes, and when to use code or a live demo
---

Each example should teach one behavior or a useful composition. Start with the smallest working use, then introduce additional options when they solve a specific need.

- Complete examples include their imports, their markup and the `tabindex` that makes items focusable, with the package's public imports and final names. For a partial snippet, say in the lead-in where it belongs, which values it reuses, and what it leaves out, especially roles, selection and activation handlers.
- Make selectors match the markup shown, and attribute values valid.
- Make every `ts` block type-check in strict mode: `document.querySelector<HTMLElement>('#menu')!`, since a plain `Element` gives its listeners an `Event` that `keyRove` rejects.
- Create a stateful helper once, during setup: `createTypeahead()` outside the listener, not on every keypress.
- Show framework syntax when it matters, without implying that every framework passes synthetic events.
- Explain the code in the surrounding prose rather than in comments inside examples.
- Give code blocks a title when the reader needs to tell them apart, like `title="Markup"` and `title="The call"`.

Choose the format by what the reader needs to learn:

- **Code** when a snippet makes the result clear, such as setup, an option or a return value.
- **Live demos** when trying the behavior makes it clearer: arrow keys, Tab stops, typeahead, nested roots. Put the instructions before the demo, as a short list of keys and what each does. See [Live demos](../demos.md) for how a demo is embedded.

Name keys with `<kbd class="kbd">`, the same way every time: Tab, Shift+Tab, Enter, Space, the arrows (↑ ↓ ← →), Home, End, PageUp and PageDown. Italicize an item's visible label: "<kbd class="kbd">S</kbd> focuses _Spanish_."

Examples show behavior, not a catalog: omit one whose only difference is a visual variant. Demo icons are decorative, added by the demo's definition and shown in the live preview only, so the copied markup stays minimal; don't mention the icon library or add an install step for it.

When changing demos, follow [the example styling guide](../demo-styling.md).
