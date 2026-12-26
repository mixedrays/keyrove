---
title: Results and callbacks
description: What handlers return, and when callbacks fire
---

Every keypress handler returns the same shape:

```ts
type Result =
  | null // Left the key alone: the browser's default stands.
  | { action: MoveAction; from: Element | null; to: Element | null }; // Claimed: preventDefault() was called.
```

- **`to: null` is a claimed no-op:** nowhere to go, or the target is already focused.
- **`from` is where the move started:** the group's focused item, else the item holding its roving stop, else `null` (for a focus key, the target's group). A move that lands on that stop has `from === to`. Three moves differ: a stride given the `from` option reports that item, or `null` if it is not one of the group's, a focus key that jumps to a non-item reports `null`, and a Tab redirect reports the focused element.
- **`keyRove`'s result adds `extend`,** always present: `true` when Shift was held on a stride action's key in an `extend` group, so a widget extends its selection without reading the event. `rove` reports `false`, and a typeahead result has no `extend`.
- **Non-null means claimed,** so handlers chain with `||`: `keyRove(e) || typeahead(e)`. A new handler follows the same contract, as `createTypeahead`'s does.
- **A press an earlier handler claimed is left alone.** Every handler returns `null` when `defaultPrevented` is set.
- **`onMove` fires only when focus moved,** or, under `focus: false`, when a stride has an item to go to; never for a no-op or a target that refused focus. It gets the result, with `to` an element.
- **One object, not positional arguments.** Context goes on the result, never in a second argument, and its type is named and exported: `Move`, `TypeaheadMove`, `TreeBranchMove`, and `AnyMove` for one options object serving every handler.
- **Functions that place a stop return the element holding it,** or `null`: `initRovingTabindex`, `followFocus` and the restore `captureFocus` returns. `rove` returns what a keypress would.
- **Nullish in, no-op out.** `rove` and `initRovingTabindex` return `null` for a nullish element.
