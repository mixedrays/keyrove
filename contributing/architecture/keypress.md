---
title: A keypress
description: The path a keypress takes through `keyRove`, step by step
---

`keyRove(e, options)` in order:

1. **Claimed or composing.** A press an earlier handler claimed with `preventDefault()`, or one an IME is composing, is left alone.
2. **Tab redirects.** Tab or Shift+Tab, with no other modifier, from an element with a `tab-next` or `tab-prev` (or a roving item whose root has one) lands on the first match of its selector that takes focus. A target that is a roving item takes its group's stop. A selector matching nothing lets the press go on. This runs before the field guard, since Tab edits no text.
3. **Fields.** From a text field, select or editable content, a press goes on only with a command modifier, and only a focus key can fire. A bare arrow at the edge of a text field's text (`leavesField`) goes on as from any other target, once step 5 finds `fieldEdges` set.
4. **The group.** `readGroups(options).at(target, currentTarget)` finds the pressed group: the nearest root at or above the target, else the listener's element.
5. **Settings.** `readConfig` reads the group's settings. `readFocusKeys` reads the focus keys as far as the listener's element reaches, across sibling groups and out of nested roots.
6. **The binding.** `findBinding` matches the press against the focus keys, then the binding table. On a focus key, or when no default key and no explicit binding could match, it skips the layout, so `cols: 'auto'` measures the page only for a press that could move. Under `extend`, each default also answers with Shift added.
7. **The destination.** A focus key goes to its target, in the group around it. `exit` and `enter` cross between nested roots, and claim the key only where there is somewhere to go. A stride (`makeStride`) walks the item sequence from the current item, which is the `from` option's or else the focused one, and keeps disabled items in that sequence only in a grid. With no current item, only `next`, `prev`, `nextRow` and `prevRow` enter it (`walkEntry`): on the roving stop, then the items past it, then at the first navigable item going forward and the last going back (`ENTRY` in `position.ts`, which `rove` shares).
8. **The landing.** Under `focus: false` a stride ends here: the item goes to `onMove` and the result, and nothing is written. Otherwise `group.move` calls `preventDefault()`, carries the roving stop to the target before focusing it, since `tabindex="0"` is what makes a bare item focusable, then calls `focus()` and checks it took. Under `fieldEdges` it then collapses a text field's caret at the end the move pointed to. A target that refuses focus, hidden or inert, or whose handler drops it, gets the stop put back, and the walk goes on to the next fallback. One that sends focus on to another element outside it ends the walk.

It returns `null` for a press it left alone, and `{ action, from, to, extend }` for one it claimed, with `to: null` where the move had nowhere to go and `extend` true for a stride made with Shift in an `extend` group. `onMove` fires only when focus moved.

`rove` makes the same stride from code and skips the binding table. With no current item it steps from the roving stop, and lands on it when the walk finds nothing (`walkFromStop`). `createTypeahead` matches labels instead of keys and lands the same way. `treeBranch` matches only ← and →, swapped in right to left, reads the focused row's folder state and depth from its ARIA, walks to a first child or a parent by depth, and lands the same way; opening and closing go to the caller's `onToggle`.
