# @mixedrays/keyrove

[![npm](https://img.shields.io/npm/v/@mixedrays/keyrove?color=4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove)
[![npm downloads](https://img.shields.io/npm/dm/@mixedrays/keyrove?color=4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove)
[![minzipped size](https://img.shields.io/bundlejs/size/%40mixedrays%2Fkeyrove?color=4f46e5&label=minzipped%20size)](https://bundlejs.com/?q=%40mixedrays%2Fkeyrove)
[![dependencies](https://img.shields.io/badge/dependencies-0-4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove?activeTab=dependencies)
[![types](https://img.shields.io/npm/types/@mixedrays/keyrove?color=4f46e5)](https://www.npmjs.com/package/@mixedrays/keyrove)
[![license](https://img.shields.io/npm/l/@mixedrays/keyrove?color=4f46e5)](https://github.com/mixedrays/keyrove/blob/main/LICENSE)

Keyboard navigation for lists, grids and trees. Configure it with data
attributes or JavaScript options, in any framework.

**[Documentation](https://keyrove.pages.dev)** ·
[Attributes and options](https://keyrove.pages.dev/docs/attributes-and-options) ·
[API reference](https://keyrove.pages.dev/docs/api) ·
[Examples](https://keyrove.pages.dev/docs/examples)

Configure items, keys and layout with attributes or options. Options override
attributes one setting at a time, with
[scope and replacement differences](https://keyrove.pages.dev/docs/attributes-and-options#configuration-differences).

keyrove moves DOM focus. Arrow keys are the defaults; bind other keys as needed.
Tab keeps its browser behavior unless an element names a
[redirect](#tab-redirects), and unbound keys keep theirs.

```sh
pnpm add @mixedrays/keyrove
```

## Features

- **Framework-agnostic:** accepts native and compatible framework events,
  including React synthetic events. No runtime dependencies.
- **Attributes or options:** configure markup you control, or select existing
  elements with `keyRove(e, { items: '[role="menuitem"]' })`.
- **Current DOM:** `keyRove` reads items and settings on every call, with no
  navigation instance to update. Roving groups may need their tab stop repaired
  after rendering; see [Tab still works](#tab-still-works).
- **Configurable keys:** bind moves to physical key codes and exact modifier
  combinations, use platform-aware `mod`, list several combos per move, or
  disable a binding with `none`.
- **Focus shortcuts:** focus an item or panel directly, across roots under a
  shared listener. Ctrl/Alt/Meta focus shortcuts also work in editable fields.
- **Tab redirects:** name where Tab and Shift+Tab go from an element, to keep
  Tab inside a group or route it elsewhere; see [Tab still works](#tab-still-works).
- **Lists and grids:** move by item, row, ends or pages. Lists can loop;
  grids keep their boundaries.
- **Trees:** navigate visible rows, and handle ← and → with `treeBranch`
  while your widget opens and closes branches; see [Trees](#trees).
- **Horizontal and RTL navigation:** default horizontal arrows follow text
  direction; explicit bindings remain literal.
- **Roving tabindex:** give a group one tab stop, move it with focus, and
  restore focus after the focused item is removed.
- **Skipped items:** pass over headings or unavailable cells while preserving
  their positions. Disabled elements are passed over too, and keep their cell in
  a grid.
- **Nested roots:** each root uses its own movement bindings under one
  delegated listener.
- **Editable fields:** movement bindings leave text fields, selects and editable
  content their native keys. Checkbox and button inputs still navigate.
- **Typeahead:** find items by label with case and accent handling, prefix
  matching or repeated-character cycling.
- **Separate states:** the focused, current and selected items are independent,
  so selection can follow focus or wait for Enter, and focus can stay in a search
  field; see [Focused, current and selected items](#focused-current-and-selected-items).
- **Moves from code:** run any move from a button, gamepad or remote with
  `rove(list, 'next')`; see [Moves without a keypress](#moves-without-a-keypress).

## Usage

Mark navigable elements with `data-keyrove-item`, give them a tab stop, and pass
the container's keydown event to `keyRove`.

```html
<ul id="menu">
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
  <li data-keyrove-item tabindex="0">Sent</li>
</ul>
```

```ts
import { keyRove } from '@mixedrays/keyrove';

const menu = document.querySelector<HTMLElement>('#menu')!;
menu.addEventListener('keydown', (e) => keyRove(e));
```

To configure the same list without item attributes, pass an `items` selector.
Keep `tabindex="0"` on the list items:

```ts
menu.addEventListener('keydown', (e) => keyRove(e, { items: 'li' }));
```

See [Attributes and options](#attributes-and-options) for fallback rules.

`keyRove` accepts native keyboard events and compatible framework events,
including React's synthetic events:

```tsx
<ul onKeyDown={(e) => keyRove(e)}>
  {items.map((item) => (
    <li key={item.id} data-keyrove-item tabIndex={0}>
      {item.label}
    </li>
  ))}
</ul>
```

## Keys

`ArrowDown` and `ArrowUp` move forward and back by default. Rebind either on the
root, or in the call — `KeyJ`/`KeyK`, `KeyW`/`KeyS`, `ArrowRight`/`ArrowLeft`
for a toolbar:

```html
<div data-keyrove-next-key="KeyJ" data-keyrove-prev-key="KeyK">…</div>
```

```ts
keyRove(e, { keys: { next: 'KeyJ', prev: 'KeyK' } });
```

Move attributes map to fields in `keys`: for example,
`data-keyrove-next-row-key` maps to `keys.nextRow`. Omitted or empty bindings
fall back to the corresponding attribute, then the default.

A binding replaces the default. To add a key rather than swap one, list several
combos, comma-separated, and the move answers to any of them:

```html
<div
  data-keyrove-next-key="ArrowDown, KeyJ"
  data-keyrove-prev-key="ArrowUp, KeyK"
>
  …
</div>
```

For the toolbar case there is a shorthand that also respects the text
direction: `data-keyrove-orientation="horizontal"`, or
`orientation: 'horizontal'`, maps the default keys to `ArrowRight`/`ArrowLeft`,
flipped under RTL. `orientation: 'both'` keeps `ArrowDown`/`ArrowUp` and adds
those arrows, for a radio group or rating that answers to all four. An explicit
next/prev binding still wins over either.

A binding is a combo: zero or more of `mod+` / `ctrl+` / `alt+` / `shift+` /
`meta+` (any order, any case) followed by a
[`KeyboardEvent.code`](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code).
`mod` resolves to `meta` on Apple platforms and `ctrl` elsewhere, and the longer
`control`, `option`, `cmd` and `command` spell the same modifiers. Matching is
exact — declared modifiers are required, undeclared ones are forbidden — so a
bare `ArrowDown` binding leaves shortcuts like <kbd>Ctrl</kbd>+<kbd>ArrowDown</kbd>
with their browser defaults. Keys are matched on `e.code`, the physical key, so
bindings hold across keyboard layouts. The matcher is exported as
`matchesCombo(e, combo)` for your own handlers, and takes a list the same way:
`matchesCombo(e, 'Space, Enter')`.

```html
<div
  data-keyrove-next-key="ctrl+ArrowRight"
  data-keyrove-prev-key="ctrl+ArrowLeft"
>
  …
</div>
```

Next and prev move one item in DOM order. With `data-keyrove-cols` above 1,
items form a grid: next/prev move one cell on the reading-direction arrows,
and next-row/prev-row move one row on Down/Up. If next-row runs out of cells
in its column above a short last row, it tries that row's items from last to
first, passing over skipped and disabled items and those that refuse focus.

Home, End, PageUp and PageDown can also be rebound. They act only when focus
is already inside an item. In grids, Home/End move to row ends and
Ctrl+Home/End move to grid ends. Unbound keys keep their browser behavior.

A move can also be switched off. `none` binds it to no key and hands its
default back to the browser, so a toolbar, which has no page moves, leaves
<kbd>PageDown</kbd> to the page:

```html
<div
  role="toolbar"
  data-keyrove-orientation="horizontal"
  data-keyrove-page-up-key="none"
  data-keyrove-page-down-key="none"
>
  …
</div>
```

Bind enter and exit keys to move between nested groups. Neither has a default:

- `data-keyrove-exit-key` on the inner root, or `keys.exit`, focuses an eligible
  outer item: the innermost containing the root, then the nearest after it, then
  before.
- `data-keyrove-enter-key` on the outer root, or `keys.enter`, focuses the first
  nested root's navigable roving tab stop, or its first navigable item.

```html
<li data-keyrove-root data-keyrove-exit-key="Escape">…</li>
```

Both exclude skipped and disabled targets. If no destination is found, the key
remains unhandled. See [nested roots](https://keyrove.pages.dev/docs/examples/nested-roots)
for setup and [exit and enter](https://keyrove.pages.dev/docs/api#exit-and-enter)
for focus and tab-stop behavior.

At the ends of a list the bound keys are consumed but focus stays put. Add
`data-keyrove-loop` on the root and next on the last item wraps to the first,
and vice versa. Grids keep their edges — they never wrap.

For range selection, add `data-keyrove-extend` on the root, or pass
`extend: true`. Each default key then also answers with Shift held and makes
the same move, and a list's Home and End also answer Ctrl+Shift+Home and
Ctrl+Shift+End. The result and `onMove` report `extend: true` for those moves,
so the widget extends its selection from its own anchor. Explicit bindings get
no Shift variant. See
[extending with Shift](https://keyrove.pages.dev/docs/api#extending-with-shift).

Movement bindings do not run in textareas, selects, editable content, or
inputs with native editing keys, including text, number, range and radio.
Checkbox and button inputs still navigate. Add `data-keyrove-field-edges` on
the root, or pass `fieldEdges: true`, and a bare arrow leaves a text field at
the edge of its text, so a search input in a toolbar no longer stops ← and →.
See [editable targets](https://keyrove.pages.dev/docs/examples/editable-targets)
for the full list, the focus-shortcut exception and leaving at the edges.

## Focus keys

Set `data-keyrove-focus-key` on an element to focus it from anywhere under
the listener. Ctrl/Alt/Meta shortcuts also work inside editable fields, except
during input-method composition or while AltGr is held.

```html
<div id="panels">
  <section
    data-keyrove-root
    data-keyrove-focus-key="ctrl+shift+KeyE"
    tabindex="-1"
  >
    …
  </section>
  <section
    data-keyrove-root
    data-keyrove-focus-key="ctrl+shift+KeyB"
    tabindex="-1"
  >
    …
  </section>
</div>
```

An item with a focus key remains in its group's arrow order, and a move to a
roving item takes the group's tab stop, from outside the group too. A non-item
destination, such as a panel, reports
`from: null` when reached and does not move a group's tab stop.

Each panel above is its inner list's root, so an arrow after the jump enters
that panel's items, at the roving tab stop if there is one. Its `tabindex="-1"`
allows focus without adding a Tab stop. A target that cannot receive focus
produces a consumed no-op.

Focus keys take precedence over movement bindings. Attribute shortcuts resolve
ties in DOM order and exclude skipped and disabled targets. On `document`,
shortcuts work page-wide. The action is `'focus'`.

`focusKeys` maps combos to elements or selectors under the listener. A supplied
map replaces the entire attribute scan, even when empty. Explicit targets
bypass skip checks, but disabled targets are still excluded:

```ts
panels.addEventListener('keydown', (e) =>
  keyRove(e, {
    focusKeys: { 'ctrl+shift+KeyE': '#editor', 'ctrl+shift+KeyB': '#browser' },
  }),
);
```

## Tab still works

With the default bindings, Tab and Shift+Tab keep their browser behavior.
Items with `tabindex="0"` are individual tab stops. For one stop per group,
mark every item with `data-keyrove-roving-tabindex`, or pass
`rovingTabindex: true`.

Set one navigable item's tabindex to `0` and the others to `-1`, or call
`initRovingTabindex` after rendering. Repeat after renders that may replace
items. It preserves the first existing navigable stop, otherwise gives the
first navigable roving item the stop. With no navigable roving item, the
first skipped one takes the stop, so Tab still reaches the group. Nested roots
keep their own stops.

The helper shares `items`, `root`, `skip`, `rovingTabindex` and `preferred` with
the other handlers. Pass `initial` to override the stop for first setup or an
intentional selection change; omit it during routine render updates:

```ts
initRovingTabindex(listbox, {
  initial: listbox.querySelector('[aria-selected="true"]'),
});
```

Pass `eligible`, a selector or predicate, to keep a fresh stop off items that
can't be used yet. Arrow keys still reach them, and a stop on one moves to the
first eligible item unless focus is in it:

```ts
initRovingTabindex(toolbar, { eligible: ':not([aria-disabled="true"])' });
```

Attach `followFocus` to `focusin` so the stop also follows clicks and
programmatic focus:

```ts
list.addEventListener('keydown', (e) => keyRove(e));
list.addEventListener('focusin', (e) => followFocus(e));
```

By default, Tab back into the group lands on the last focused item. For tabs,
radio groups and listboxes, where Tab should land on the selected item, name a
preferred item with `preferred` (a selector or predicate) or
`data-keyrove-preferred`, and attach `followFocus` to `focusout` too. Each
time focus leaves the group, the stop returns to the first navigable roving
item that matches. In React, pass `onBlur` to the same call:

```ts
const config = { preferred: '[aria-selected="true"]' };

list.addEventListener('focusin', (e) => followFocus(e, config));
list.addEventListener('focusout', (e) => followFocus(e, config));
```

`initRovingTabindex` gives the preferred item the stop too, after `initial`,
while focus is outside the group.

When the focused item is removed, the browser moves focus to `<body>` and the
stop goes with the item. Call `captureFocus` before the change, and the
function it returns after the DOM update. It focuses the next item, or the one
before when the last item went, and gives it the stop. Focus that moved
somewhere else meanwhile, such as to a dialog, stays there:

```ts
const restore = captureFocus(list, config);
item.remove();
restore();
```

The same restore keeps focus on an item that moves or renders again. It
finds the item where it is now: the recorded element while it is still in
the document, else the element with its `id`, or whatever `find` returns. It
focuses the item and gives it the stop of the group that holds it, even when
it moved to another list. Focus still on the item stays, and the stop is
still fixed:

```ts
const restore = captureFocus(board, config);
otherList.append(item);
restore(); // or restore((old) => board.querySelector(`[data-id="${old.getAttribute('data-id')}"]`))
```

See [roving tabindex](https://keyrove.pages.dev/docs/examples/roving-tabindex)
for initialization and focus tracking, [after removing the focused item](https://keyrove.pages.dev/docs/installation#after-removing-the-focused-item)
and [after moving it](https://keyrove.pages.dev/docs/installation#after-moving-the-focused-item)
for React, Vue and Svelte, [rearrangeable lists](https://keyrove.pages.dev/docs/examples/rearrangeable-lists)
for items moved within and between lists, and the
[complete roving setup](https://keyrove.pages.dev/docs/installation#complete-roving-setup)
for navigation, a tab stop, focus tracking and typeahead in one example.

For a group in a modal dialog or an overlay, see
[dialogs and overlays](https://keyrove.pages.dev/docs/examples/dialogs).

### Tab redirects

To keep Tab inside a modal dialog, or send it somewhere other than the next
element, set `data-keyrove-tab-next` on an element to a selector for where Tab
goes from it, and `data-keyrove-tab-prev` for Shift+Tab:

```html
<dialog id="rename">
  <input id="file-name" data-keyrove-tab-prev="#save" />
  <button>Cancel</button>
  <button id="save" data-keyrove-tab-next="#file-name">Save</button>
</dialog>
```

The selector is resolved in the focused element's document or shadow root,
and the first match that takes focus gets it. A selector that matches nothing
leaves Tab to the browser. Redirects work from text fields too. From a roving
item without its own, the attribute is read from the group's root, and a
target that is a roving item takes its group's stop. The action is `'tabNext'`
or `'tabPrev'`. The `tabNext` and `tabPrev` options, functions of the focused
element, replace the attribute read.

A redirect moves only Tab: clicks and `focus()` calls can still take focus
out. A loop of redirects needs a way out by keyboard, such as Escape, to meet
[WCAG 2.1.2 No Keyboard Trap](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap.html).
See [Tab redirects](https://keyrove.pages.dev/docs/examples/tab-redirects).

## Typeahead

`createTypeahead` adds type-to-focus: printable characters accumulate in a
buffer (reset after 500 ms of silence), and focus jumps to the first item
whose label starts with what was typed, ignoring case and accents: `e`
reaches "Émilie". `foldDiacritics: false` keeps accents apart.

```ts
import { keyRove, createTypeahead } from '@mixedrays/keyrove';

const typeahead = createTypeahead(); // { resetMs?, matchMode?, label?, foldDiacritics?, onMove?, … }

list.addEventListener('keydown', (e) => keyRove(e) || typeahead(e));
```

Create the typeahead handler once per listener and call it after `keyRove`.
Navigation bindings then take precedence over typing.

Labels come from `label(item)`, then `data-keyrove-typeahead`, then the item's
text. Empty values fall through; text content is trimmed and whitespace is
collapsed. Matching uses the typed character (`e.key`), while navigation
bindings use the physical code (`e.code`).

Typing inside editable fields and Ctrl/Alt/Meta combinations are ignored;
a press with AltGr held counts as typing.
Space joins the buffer only after another character, and is then consumed
whether it matches or not. Any other unmatched character stays in the buffer
but leaves its browser behavior unchanged.

The result is `null` for an unhandled key or `{ action: 'typeahead', from, to }`
for a consumed one. `to: null` means focus did not move, including when the
match was already focused, no match could receive focus, or a space typed
mid-buffer matched nothing. A match that cannot receive focus is passed over
for the next one. `onMove` runs only after a successful move.

Share `items`, `root`, `skip` and `rovingTabindex` with `keyRove` so both
handlers use the same group rules. An `onMove` in the shared object receives
either handler's move, so type its argument `AnyMove`:

```ts
import { keyRove, createTypeahead, type AnyMove } from '@mixedrays/keyrove';

const config = {
  items: '[role="menuitem"]',
  loop: true,
  rovingTabindex: true,
  onMove: ({ action, to }: AnyMove) => console.log(action, to),
};
const typeahead = createTypeahead(config);

menu.addEventListener('keydown', (e) => keyRove(e, config) || typeahead(e));
```

The handler also takes options on each call, `typeahead(e, options)`. They
override the ones given to `createTypeahead` one at a time, and the typed prefix
carries on. An option left out or `undefined` keeps its creation value. In React,
create the handler once without options and pass the current ones, so `onMove`
reads the latest props and state:

```tsx
const [typeahead] = useState(() => createTypeahead());

<div onKeyDown={(e) => keyRove(e, config) || typeahead(e, config)}>
```

Repeated characters normally extend the prefix: `S`, then `S`, looks for an
item starting with `ss`. For menus that cycle through same-letter items, pass
`{ matchMode: 'cycle' }`: a single character moves to the next item after the
focused one that starts with it, wrapping, so repeated `S` presses step through
the `S` items at any pace. A different character typed before the buffer
resets still refines the prefix.

## Trees

`treeBranch` handles a tree's ← and → as the
[APG tree pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) defines
them. keyrove holds no state, so opening and closing go to your `onToggle`:

```ts
import { keyRove, createTypeahead, treeBranch } from '@mixedrays/keyrove';

const config = {
  items: '[role="treeitem"]',
  skip: '[hidden] [role="treeitem"]',
  rovingTabindex: true,
};
const typeahead = createTypeahead(config);

tree.addEventListener(
  'keydown',
  (e) =>
    keyRove(e, config) ||
    typeahead(e) ||
    treeBranch(e, { ...config, onToggle: toggle }),
);
```

| Key | Row           | Does                    | Returns                                       |
| --- | ------------- | ----------------------- | --------------------------------------------- |
| →   | closed folder | `onToggle(row, true)`   | `{ action: 'expand', from: row, to: null }`   |
| →   | open folder   | focuses its first child | `{ action: 'child', from: row, to }`          |
| ←   | open folder   | `onToggle(row, false)`  | `{ action: 'collapse', from: row, to: null }` |
| ←   | child row     | focuses its parent      | `{ action: 'parent', from: row, to }`         |

Any other key, → on a leaf and ← on a top-level row return `null`, as does a
key an earlier handler consumed. The tree's shape comes from its ARIA: a row
with `aria-expanded` is a folder, and its depth is its `aria-level`, or the
`role="group"` elements around it. A first child is the first navigable row
after the folder that is deeper, and a parent the nearest navigable row before
it that is shallower, so nested and flat trees both work. The `expanded` and
`level` options override the markup. ← and → swap in right to left.

Moves to a child or parent carry the roving tab stop and fire `onMove`.
`treeBranch` takes `items`, `root`, `skip` and `rovingTabindex` like
`keyRove`, so one configuration serves both. See the
[tree example](https://keyrove.pages.dev/docs/examples/tree-view).

## Attributes and options

Options override attributes one setting at a time. Omitted options fall back
to attributes, then defaults:

```ts
keyRove(e); // attributes and defaults
keyRove(e, { loop: true }); // override looping only
keyRove(e, { items: '[role="menuitem"]', loop: true }); // override these two settings
```

Use attributes to keep settings beside markup you control. Use options for
existing markup or computed values, such as `{ cols: columnsNow() }`.

`keys` falls back per action; `focusKeys` replaces the whole shortcut scan.
Some options also have different scope: `rovingTabindex` applies to a group,
while its attribute applies per item. See
[configuration differences](https://keyrove.pages.dev/docs/attributes-and-options#configuration-differences).

| Attribute                      | Option           | On   | Default     | Meaning                                                                                                                           |
| ------------------------------ | ---------------- | ---- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `data-keyrove-item`            | `items`          | item | —           | Marks an element as navigable. As an option: a selector run inside the root, or `(root) => Element[]`.                            |
| `data-keyrove-skip`            | `skip`           | item | —           | Passed over when moving; stays in the DOM order. As an option: a selector or `(element) => boolean`.                              |
| `data-keyrove-roving-tabindex` | `rovingTabindex` | item | —           | Moves the `tabindex="0"` tab stop with focus. As an option: one boolean for the whole group.                                      |
| `data-keyrove-preferred`       | `preferred`      | item | —           | The item the roving stop returns to when focus leaves the group. As an option: a selector or `(item) => boolean`.                 |
| `data-keyrove-root`            | `root`           | root | —           | Marks the navigation root explicitly, instead of using the listener's element. As an option: the selector a root answers to.      |
| `data-keyrove-cols`            | `cols`           | root | `1`         | Column count; above 1 the group navigates as a grid. `auto` counts CSS grid tracks, else the first line's items, per keypress.    |
| `data-keyrove-page-length`     | `pageLength`     | root | `10`        | Items per page jump — whole rows in a grid.                                                                                       |
| `data-keyrove-next-key`        | `keys.next`      | root | axis arrow  | Combo for the next item — the next cell, in a grid. E.g. `KeyJ` or `ctrl+ArrowRight`.                                             |
| `data-keyrove-prev-key`        | `keys.prev`      | root | axis arrow  | Combo for the previous item.                                                                                                      |
| `data-keyrove-next-row-key`    | `keys.nextRow`   | root | `ArrowDown` | Combo for the next row, usually in the same column. Grids only.                                                                   |
| `data-keyrove-prev-row-key`    | `keys.prevRow`   | root | `ArrowUp`   | Combo for the previous row. Grids only.                                                                                           |
| `data-keyrove-home-key`        | `keys.home`      | root | `Home`      | Combo for the first item — the grid's first cell, `ctrl+Home` there by default.                                                   |
| `data-keyrove-end-key`         | `keys.end`       | root | `End`       | Combo for the last item — the grid's last cell, `ctrl+End` there by default.                                                      |
| `data-keyrove-home-row-key`    | `keys.homeRow`   | root | `Home`      | Combo for the focused row's first cell. Grids only.                                                                               |
| `data-keyrove-end-row-key`     | `keys.endRow`    | root | `End`       | Combo for the focused row's last cell. Grids only.                                                                                |
| `data-keyrove-page-up-key`     | `keys.pageUp`    | root | `PageUp`    | Combo for the page jump back.                                                                                                     |
| `data-keyrove-page-down-key`   | `keys.pageDown`  | root | `PageDown`  | Combo for the page jump forward.                                                                                                  |
| `data-keyrove-exit-key`        | `keys.exit`      | root | —           | Combo leaving this nested root for the group around it.                                                                           |
| `data-keyrove-enter-key`       | `keys.enter`     | root | —           | Combo entering the root nested in the focused item.                                                                               |
| `data-keyrove-focus-key`       | `focusKeys`      | any  | —           | Combo focusing this element, from anywhere under the listener, e.g. `ctrl+shift+KeyE`. As an option: combo → element or selector. |
| `data-keyrove-tab-next`        | `tabNext`        | any  | —           | Selector for where Tab goes from this element, or from a roving group's items on its root. As an option: `(focused) => target`.   |
| `data-keyrove-tab-prev`        | `tabPrev`        | any  | —           | Selector for where Shift+Tab goes. As an option: `(focused) => target`.                                                           |
| `data-keyrove-loop`            | `loop`           | root | —           | Next/prev wrap past the ends of a list. Grids never wrap.                                                                         |
| `data-keyrove-orientation`     | `orientation`    | root | —           | `horizontal` gives a list's next/prev `ArrowRight`/`ArrowLeft`, `both` all four arrows. RTL-aware, trimmed, any case.             |
| `data-keyrove-extend`          | `extend`         | root | —           | Each default key also answers with Shift held, and the move reports `extend: true`, for range selection.                          |
| `data-keyrove-field-edges`     | `fieldEdges`     | root | —           | A bare arrow leaves a text field at the edge of its text, and a move onto one places its caret there.                             |
| `data-keyrove-typeahead`       | `label`          | item | text        | Label for type-to-focus, when the item's own text is not it. As an option: `(item) => string`.                                    |

`keyRove` takes every option but `label`. `rove` takes the same options and
ignores `keys`, `focusKeys`, `tabNext`, `tabPrev`, `extend` and `fieldEdges`. `createTypeahead` takes `items`,
`root`, `skip`, `rovingTabindex` and `label` — the settings that bear on
finding an item. `initRovingTabindex`, `followFocus` and `captureFocus` take
the same four without `label`; `initRovingTabindex` and `followFocus` also
read `preferred`.

The boolean attributes — `data-keyrove-item`, `data-keyrove-skip`,
`data-keyrove-preferred`, `data-keyrove-roving-tabindex`, `data-keyrove-root`,
`data-keyrove-loop`, `data-keyrove-extend` and `data-keyrove-field-edges` — are
enabled when bare or set to `"true"`; set one to `"false"` to disable it.

A skipped item is never a move's destination. When every item is skipped or
none takes focus, arrows from outside the group stay unhandled, and keys pressed from a focused
item are consumed without moving. In a roving group, `initRovingTabindex`
still gives the first skipped item the stop, so Tab reaches the group. See
[edge behavior](https://keyrove.pages.dev/docs/api#edges-and-looping).

The next/prev defaults follow the group's axis: `ArrowDown`/`ArrowUp` in a
vertical list, the reading-direction arrows in a horizontal list or a grid, and
both pairs in a `both` list.
Every `*-key` attribute and `keys` field also takes `none`, which switches its
move off and frees the default key.

Every attribute name is also exported as a constant (`KEYROVE_ATTR_ITEM`,
`KEYROVE_ATTR_COLS`, `KEYROVE_ATTR_NEXT_ROW_KEY`, `KEYROVE_ATTR_LOOP`, …).

## onMove and return value

```ts
const result = keyRove(e, {
  onMove: ({ action, from, to }) => {},
});
```

`onMove` runs only after focus moves successfully, or, with
[`focus: false`](#moves-without-focus), when there is an item to move to. Consumed keys at an edge,
or moves where no target can take focus, do not trigger it. A move passes over
a target that cannot take focus, such as a hidden or inert item, and lands on
the next one that can. If none can, an arrow from outside the group stays
unhandled.

`action` names the move: `'next'`, `'prev'`, `'home'`, `'end'`, `'pageUp'`,
`'pageDown'`; the grid actions `'nextRow'`, `'prevRow'`, `'homeRow'`, `'endRow'`;
`'exit'` and `'enter'` between nested groups; `'focus'` for a shortcut; or
`'tabNext'` and `'tabPrev'` for a Tab redirect, whose `from` is the element
focus left. For the rest, `from` is the previous item. When an arrow or a focus key
enters a roving group from outside, it is the item holding the tab stop.
Otherwise it is `null` when no item was focused or the destination is a
non-item. `to` is the destination. `extend` is `true` when Shift was held on a
move in a group with `extend` set.

`keyRove` returns `null` when it left the key untouched, and
`{ action, from, to, extend }` when it consumed it — with `to: null` for a
consumed no-op at an edge, or from an item where no target takes focus. A
non-null result means the key is claimed, so handlers chain with `||`:

```ts
element.addEventListener('keydown', (e) => keyRove(e) || myOwnHandler(e));
```

An event an earlier handler already consumed with `preventDefault()` returns
`null` without moving focus, so nested listeners that both call keyrove move
focus once per press. keyrove never stops propagation. Check
`e.defaultPrevented` in your own handler if it should skip consumed keys too.

For a whole roving group, `initRovingTabindex(root, options?)` keeps exactly one
stop, `followFocus(event, options?)` moves it with focus keyRove did not move
and returns it to a preferred item when focus leaves, and
`captureFocus(root, options?)` restores focus and the stop after the focused
item moves, renders again or is removed. For one element's tab stop you manage
yourself, set `element.tabIndex`. `toggleTabIndex({ root, isActive })` is
deprecated and will be removed in the next major version.

## Moves without a keypress

`rove(element, action, options?)` moves focus by action name. Use it for
on-screen buttons, gamepads and remotes. Key bindings do not affect it, and it
returns the same result as `keyRove`:

```ts
nextButton.addEventListener('click', () => rove(results, 'next'));
```

The move starts from the focused item. If focus is elsewhere, such as on the
button, a roving group starts from its tab stop, and focuses it when there is
nowhere to go from there. Otherwise, `next` enters at the first item and `prev`
at the last, as their keys do.

## Focused, current and selected items

These are three separate states, and they can be on three different items:

| State    | What it means                                  | Who keeps it                                                                   |
| -------- | ---------------------------------------------- | ------------------------------------------------------------------------------ |
| Focused  | It has browser focus, so it receives the keys. | The browser. keyrove moves it.                                                 |
| Current  | The next move starts from it.                  | The focused item is the current one, unless you keep your own and pass `from`. |
| Selected | The user chose it.                             | You, in `aria-selected` or your own state. keyrove never changes it.           |

A menu needs focus only. Tabs select in `onMove`, as focus moves. A listbox
selects on Enter. A command palette keeps focus in its field and moves only the
current item, as below. See
[which states you need](https://keyrove.pages.dev/docs/examples/current-item#which-states-you-need).

## Moves without focus

In a combobox or a command palette, focus stays in the field while a current
item moves through the list. Keep that item yourself, pass it as `from`, and set
`focus: false`. `keyRove` and `rove` then report where the move goes and leave
focus and `tabindex` alone:

```ts
let current: Element | null = null;

palette.addEventListener('keydown', (e) =>
  keyRove(e, {
    from: current,
    focus: false,
    fieldEdges: true, // lets ↑ and ↓ leave the field
    onMove: ({ to }) => {
      current = to;
      input.setAttribute('aria-activedescendant', to.id);
      to.scrollIntoView({ block: 'nearest' });
    },
  }),
);
```

Skipped, disabled, inert and hidden items are passed over. With `from: null`,
the arrows enter the group. Both options apply to moves through the items only:
focus keys, `exit`, `enter`, Tab redirects, typeahead and `treeBranch` still
move focus. See the
[command palette example](https://keyrove.pages.dev/docs/examples/command-palette).

## License

MIT
