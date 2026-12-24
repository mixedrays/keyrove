---
# Live page: https://keyrove.pages.dev/docs/examples/tree-view
title: Tree view
description: Build a tree view with keyboard navigation. The arrow keys move through visible rows, your code opens and closes branches, and typeahead finds items by name.
keywords: [tree view, aria tree, expand and collapse, typeahead]
titleTag: Accessible tree view with keyboard navigation — keyrove
group: Widget examples
order: 23.8
---

Use keyrove to navigate a tree's visible rows. Your widget handles opening
and closing branches and excludes hidden rows from navigation.

This sidebar uses attributes. <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> move between visible rows, <kbd class="kbd">→</kbd> opens a
folder, and <kbd class="kbd">←</kbd> closes it. Folders are buttons, so <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> and clicks
also toggle them.

<div data-demo="sidebar" data-demo-label="docs sidebar"></div>

```ts
import { keyRove, matchesCombo } from '@mixedrays/keyrove';

const nav = document.querySelector<HTMLElement>('#docs-nav')!;

const setOpen = (folder: Element, open: boolean) => {
  folder.setAttribute('aria-expanded', String(open));
  (folder.nextElementSibling as HTMLElement).hidden = !open;

  for (const item of nav.querySelectorAll('[data-keyrove-item]')) {
    item.toggleAttribute('data-keyrove-skip', !!item.closest('[hidden]'));
  }
};

const fold = (e: KeyboardEvent) => {
  const open = matchesCombo(e, 'ArrowRight');
  if (!open && !matchesCombo(e, 'ArrowLeft')) return null;

  const folder = e.target as Element;
  if (folder.getAttribute('aria-expanded') !== String(!open)) return null;

  e.preventDefault();
  setOpen(folder, open);

  return folder;
};

nav.addEventListener('keydown', (e) => keyRove(e) || fold(e));

nav.addEventListener('click', (e) => {
  const folder = (e.target as Element).closest('[aria-expanded]');
  if (folder) setOpen(folder, folder.getAttribute('aria-expanded') === 'false');
});
```

Mark each row's button with `data-keyrove-item`. An item can also contain other
items, such as a `<li>` around its folder's rows: the innermost item that
contains focus is the current one.

Hidden rows remain in the DOM. `setOpen` updates `data-keyrove-skip` after
each toggle so navigation passes over rows inside hidden lists. A hidden row
that is not skipped does not block the arrows, since a move passes over a row
that refuses focus, but skipping also keeps typeahead and the roving stop off
hidden rows. See [skipped items](/docs/examples/skipped-items).

`fold` handles <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> only when they change a folder's state. On a page,
or when the folder is already in the requested state, it returns `null` and
leaves the key to the browser.

## <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> in a tree

A vertical list leaves <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> unbound. `keyRove` returns `null` for them,
so `keyRove(e) || fold(e)` passes them to your handler.

The sidebar only opens and closes folders. A tree in the
[APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) also moves
into an open folder and up to a row's parent, which needs the tree's
structure. `treeBranch` reads that structure from the ARIA the tree already
carries, and leaves opening and closing to your code, as the full tree view
below shows.

## A full tree view

The file explorer adds `role="tree"`, roving tabindex, typeahead and branch
navigation from the [APG tree pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).
It uses [options](/docs/attributes-and-options#which-to-reach-for) to select rows and skip
hidden descendants directly from the DOM.

- <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> move between visible rows; <kbd class="kbd">Home</kbd>/<kbd class="kbd">End</kbd> move to the first/last.
- <kbd class="kbd">→</kbd> opens a closed folder or enters an open folder's first row.
- <kbd class="kbd">←</kbd> closes an open folder or moves to the parent folder.
- Typing finds a row by name. Clicking a folder toggles it.

<div data-demo="tree" data-demo-label="file tree"></div>

```ts
import {
  createTypeahead,
  followFocus,
  keyRove,
  treeBranch,
} from '@mixedrays/keyrove';

const tree = document.querySelector<HTMLElement>('#files')!;

const config = {
  items: '[role="treeitem"]',
  skip: '[hidden] [role="treeitem"]',
  rovingTabindex: true,
};

const typeahead = createTypeahead(config);

const toggle = (item: Element, open: boolean) => {
  item.setAttribute('aria-expanded', String(open));
  document.getElementById(item.getAttribute('aria-owns')!)!.hidden = !open;
};

tree.addEventListener('keydown', (e) => {
  keyRove(e, config) ||
    typeahead(e) ||
    treeBranch(e, { ...config, onToggle: toggle });
});

tree.addEventListener('focusin', (e) => followFocus(e, config));

tree.addEventListener('click', (e) => {
  const folder = (e.target as Element).closest('[aria-expanded]');
  if (folder) toggle(folder, folder.getAttribute('aria-expanded') === 'false');
});
```

The readout shows keyrove's moves and the tree's own actions in the same
indigo; the verb tells them apart. From _components_, <kbd class="kbd">↓</kbd>
reads _next → utils_, <kbd class="kbd">→</kbd> then reads
_expanded → utils_, and a second <kbd class="kbd">→</kbd> reads
_child → dom.ts_.

### The pieces

The tree's settings, `items`, `skip` and `rovingTabindex`, are listed together
in the [options table](/docs/api#options).

- **The markup.** `role="tree"` on the list, `role="treeitem"` on every row,
  `role="group"` on each folder's rows, and `role="none"` on the `<li>`
  elements between them, so their list semantics do not compete with the
  tree's. A folder carries `aria-expanded`, and a closed folder's group is
  `hidden`. The roles and states are
  [left to you](/docs/introduction#what-it-leaves-to-you); keyrove reads them
  here only because the config names the rows by their role.
- **Rows, not list items, are the treeitems.** Each row is a treeitem of its
  own, with its folder's group beside it rather than inside it. `aria-owns` ties
  the two together for assistive technology. That is the shape of the APG's
  [navigation treeview](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/examples/treeview-navigation/).
  Treeitems that contain their folder's group are navigated the same way.
- **Navigation.** `items` names the rows, and `skip` passes over any row inside
  a `hidden` group. A closed folder's rows are still in the DOM, so they are
  still items; `skip` keeps <kbd class="kbd">↓</kbd>,
  <kbd class="kbd">End</kbd> and the page keys on the rows that are on screen.
  The selector is asked on every keypress, so opening a folder puts its rows in
  the order with nothing to call. A tree that removes a closed folder's rows
  from the DOM, like the [React version](#in-react-flattened-rows) below,
  needs no `skip`. See [skipped items](/docs/examples/skipped-items).
- **One tab stop.** `rovingTabindex: true`, with `tabindex="0"` on the first
  row and `-1` on the rest, so <kbd class="kbd">Tab</kbd> treats the tree as
  one control and comes back to the row you left. See
  [roving tabindex](/docs/examples/roving-tabindex).
- **Typeahead.** `createTypeahead` gets the same `config`, so it skips the
  hidden rows too. With _components_ closed, <kbd class="kbd">T</kbd> lands on
  _tsconfig.json_; open it, and <kbd class="kbd">T</kbd> finds _Tabs.tsx_
  first. See [typeahead](/docs/examples/typeahead).
- **Branches.** `treeBranch`, third in the chain, covers the four cases the
  APG gives the two arrows. On a closed folder <kbd class="kbd">→</kbd> calls
  `toggle(row, true)`, and on an open one it moves to the first child.
  <kbd class="kbd">←</kbd> calls `toggle(row, false)` on an open folder, and
  otherwise moves to the parent. It finds the first child and the parent by
  depth, counting the `role="group"` lists around each row, and passes over
  skipped rows. A move carries the tab stop, as an arrow move does. It
  returns `null` for a key it leaves alone:
  <kbd class="kbd">→</kbd> on a file, or <kbd class="kbd">←</kbd> on a closed
  folder at the top. The browser keeps those keys, and a fourth handler could
  chain on. See [`treeBranch`](/docs/api#treebranch-event-options).
- **Opening and closing.** `toggle` is the widget's own: keyrove writes no
  ARIA, so it sets `aria-expanded` and shows or hides the folder's group.
- **The mouse.** A click focuses a row natively, and `followFocus` moves the
  tab stop to it. The click handler then opens or closes the folder it landed
  on.

## In React: flattened rows

A component that renders from data can flatten the tree into the rows on
screen instead of nesting groups. This version behaves like the file explorer
above, with the same keys, typeahead and clicks. It builds on the
[React roving setup](/docs/roving-setup#in-react-vue-and-svelte):

```tsx title="React"
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  createTypeahead,
  followFocus,
  initRovingTabindex,
  keyRove,
  treeBranch,
} from '@mixedrays/keyrove';

type TreeNode = { id: string; name: string; children?: TreeNode[] };

type Row = { node: TreeNode; level: number; size: number; pos: number };

const config = { items: '[role="treeitem"]', rovingTabindex: true };

const visibleRows = (nodes: TreeNode[], open: Set<string>, level = 1): Row[] =>
  nodes.flatMap((node, i) => [
    { node, level, size: nodes.length, pos: i + 1 },
    ...(node.children && open.has(node.id)
      ? visibleRows(node.children, open, level + 1)
      : []),
  ]);

export const Tree = ({ nodes }: { nodes: TreeNode[] }) => {
  const tree = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(() => new Set<string>());
  const [typeahead] = useState(() => createTypeahead());
  const rows = useMemo(() => visibleRows(nodes, open), [nodes, open]);

  useLayoutEffect(() => {
    initRovingTabindex(tree.current, config);
  }, [rows]);

  const toggle = (id: string, isOpen: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (isOpen) next.add(id);
      else next.delete(id);
      return next;
    });

  const onToggle = (item: Element, isOpen: boolean) =>
    toggle(item.getAttribute('data-id')!, isOpen);

  return (
    <ul
      ref={tree}
      role="tree"
      aria-label="Project files"
      onKeyDown={(e) =>
        keyRove(e, config) ||
        typeahead(e, config) ||
        treeBranch(e, { ...config, onToggle })
      }
      onFocus={(e) => followFocus(e, config)}
    >
      {rows.map(({ node, level, size, pos }) => (
        <li
          key={node.id}
          role="treeitem"
          data-id={node.id}
          tabIndex={-1}
          aria-level={level}
          aria-setsize={size}
          aria-posinset={pos}
          aria-expanded={node.children ? open.has(node.id) : undefined}
          onClick={() => node.children && toggle(node.id, !open.has(node.id))}
        >
          {node.name}
        </li>
      ))}
    </ul>
  );
};
```

- **Pick a shape.** Nested groups, as in the file explorer above, suit a page
  that renders its tree as HTML. Flat rows suit a tree held in framework state,
  and a virtualized tree, which has to be flat. keyrove sees a flat list of
  items either way, because it reads `items` on every keypress.
- **Rows that leave the DOM need no `skip`.** `visibleRows` returns only the
  rows on screen, so a closed folder's rows are never rendered and are never
  items. Rows kept in the DOM as `hidden`, like the file explorer's, need
  `skip`: without it, the arrows and typeahead try each hidden row before
  passing over it, and `initRovingTabindex` can leave the tab stop on one. See
  [hidden items](/docs/examples/skipped-items#hidden-items).
- **Flat ARIA.** With no `role="group"` around a folder's rows, `aria-level`,
  `aria-setsize` and `aria-posinset` tell assistive technology each row's depth
  and its place among its siblings. A folder still carries `aria-expanded`.
- **The tab stop.** As in the roving setup, `initRovingTabindex` repairs the
  stop after the rows change and `onFocus` passes focus to `followFocus`, so
  a click only needs to move focus. `treeBranch` carries the stop itself. Keep `tabIndex={-1}`
  constant on every row; see
  [let keyrove own the tab stop](/docs/roving-setup#let-keyrove-own-the-tab-stop).
- **Opening and closing.** `treeBranch` covers the same four cases as in the
  file explorer. With no `role="group"` to count, it reads each row's depth
  from `aria-level`, so a closed folder's rows need not be rendered for it to
  find a first child or a parent. `onToggle` passes the row's id to `toggle`,
  which changes state, and the rows that appear or disappear join or leave the
  order on the next keypress.
- **Closing a folder that holds focus.** A click focuses the folder before
  `toggle` closes it, and <kbd class="kbd">←</kbd> closes only the focused
  folder, so focus is never inside a folder as it closes. If your code closes
  folders another way, such as a collapse-all command, focus a row that stays
  on screen first: a focused row that unmounts drops focus to `<body>`.

## Variations

- **<kbd class="kbd">Enter</kbd>.** The APG has <kbd class="kbd">Enter</kbd> perform a row's default
  action: open the file, or open or close the folder. In the full tree that is
  a fourth handler in the chain, on `matchesCombo(e, 'Enter')`; the sidebar's
  buttons have it already.
- **Selection.** Add `aria-selected` to selectable rows and a selection
  handler like the [listbox's](/docs/examples/listbox#the-pieces). For multiple
  selection, add `aria-multiselectable="true"` and implement toggling each
  row's selection.
- **Rows loaded on open.** Fill a folder's group before un-hiding it. The rows
  are read on every keypress, so rows that arrive join the order with nothing
  to call.
- **<kbd class="kbd">\*</kbd> to open siblings.** The APG's optional
  <kbd class="kbd">\*</kbd> opens every folder beside the focused row: call
  `toggle(folder, true)` on each folder in the same group.
