---
# Live page: https://keyrove.pages.dev/docs/examples/tree-view
title: Tree view
description: Build a tree view with keyboard navigation. The arrow keys move through visible rows, your code opens and closes branches, and typeahead finds items by name.
keywords: [tree view, aria tree, expand and collapse, typeahead]
titleTag: Accessible tree view with keyboard navigation — keyrove
group: Examples
order: 15.5
---

Use keyrove to navigate a tree's visible rows. Your widget handles opening
and closing branches and excludes hidden rows from navigation.

This sidebar uses attributes. <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> move between visible rows, <kbd class="kbd">→</kbd> opens a
folder, and <kbd class="kbd">←</kbd> closes it. Folders are buttons, so <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> and clicks
also toggle them.

<div data-demo="sidebar" data-demo-label="docs sidebar"></div>

```ts
import { keyRove, matchesCombo } from '@mixedrays/keyrove';

const nav = document.querySelector('#docs-nav');

const setOpen = (folder, open) => {
  folder.setAttribute('aria-expanded', String(open));
  folder.nextElementSibling.hidden = !open;

  for (const item of nav.querySelectorAll('[data-keyrove-item]')) {
    item.toggleAttribute('data-keyrove-skip', !!item.closest('[hidden]'));
  }
};

const fold = (e) => {
  const open = matchesCombo(e, 'ArrowRight');
  if (!open && !matchesCombo(e, 'ArrowLeft')) return null;
  if (e.target.getAttribute('aria-expanded') !== String(!open)) return null;

  e.preventDefault();
  setOpen(e.target, open);

  return e.target;
};

nav.addEventListener('keydown', (e) => keyRove(e) || fold(e));

nav.addEventListener('click', (e) => {
  const folder = e.target.closest('[aria-expanded]');
  if (folder) setOpen(folder, folder.getAttribute('aria-expanded') === 'false');
});
```

Mark each row's button with `data-keyrove-item`. Avoid marking a `<li>` that
contains child items: when items nest, keyrove treats the first item in DOM
order that contains focus as the current item.

Hidden rows remain in the DOM. `setOpen` updates `data-keyrove-skip` after
each toggle so navigation passes over rows inside hidden lists. A hidden row
that is not skipped does not block the arrows, since a move passes over a row
that refuses focus, but skipping also keeps typeahead and the roving stop off
hidden rows. See [skipped items](/docs/examples/skipped-items).

`fold` handles <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> only when they change a folder's state. On a page,
or when the folder is already in the requested state, it returns `null` and
leaves the key to the browser.

## Why <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> are not keyrove's

Expanding a branch and moving to a parent require knowledge of the tree's
structure. Add those actions in your widget's handler, as the listbox adds
[selection](/docs/examples/listbox#the-pieces).

A vertical list leaves <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> unbound. `keyRove` returns `null` for them,
so `keyRove(e) || fold(e)` passes them to your handler.

## A full tree view

The file explorer adds `role="tree"`, roving tabindex, typeahead and branch
navigation from the [APG tree pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/).
It uses [options](/docs/examples/javascript-options) to select rows and skip
hidden descendants directly from the DOM.

- <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> move between visible rows; <kbd class="kbd">Home</kbd>/<kbd class="kbd">End</kbd> move to the first/last.
- <kbd class="kbd">→</kbd> opens a closed folder or enters an open folder's first row.
- <kbd class="kbd">←</kbd> closes an open folder or moves to the parent folder.
- Typing finds a row by name. Clicking a folder toggles it.

<div data-demo="tree" data-demo-label="file tree"></div>

```ts
import { createTypeahead, keyRove, matchesCombo } from '@mixedrays/keyrove';

const tree = document.querySelector('#files');

const config = {
  items: '[role="treeitem"]',
  skip: '[hidden] [role="treeitem"]',
  rovingTabindex: true,
};

const typeahead = createTypeahead(config);

const groupOf = (item) =>
  document.getElementById(item.getAttribute('aria-owns'));

const parentOf = (item) =>
  item.closest('[role="group"]')?.previousElementSibling;

const toggle = (item, open) => {
  item.setAttribute('aria-expanded', String(open));
  groupOf(item).hidden = !open;
};

const moveTo = (from, to) => {
  from.tabIndex = -1;
  to.tabIndex = 0;
  to.focus();
};

const branch = (e) => {
  const item = e.target.closest('[role="treeitem"]');
  if (!item) return null;

  const expanded = item.getAttribute('aria-expanded'); // null on a file
  const parent = parentOf(item);

  if (matchesCombo(e, 'ArrowRight') && expanded === 'false') {
    toggle(item, true);
  } else if (matchesCombo(e, 'ArrowRight') && expanded === 'true') {
    moveTo(item, groupOf(item).querySelector('[role="treeitem"]'));
  } else if (matchesCombo(e, 'ArrowLeft') && expanded === 'true') {
    toggle(item, false);
  } else if (matchesCombo(e, 'ArrowLeft') && parent) {
    moveTo(item, parent);
  } else {
    return null;
  }

  e.preventDefault();

  return item;
};

tree.addEventListener('keydown', (e) => {
  keyRove(e, config) || typeahead(e) || branch(e);
});

tree.addEventListener('click', (e) => {
  const item = e.target.closest('[role="treeitem"]');
  if (!item) return;

  moveTo(tree.querySelector('[tabindex="0"]'), item);

  const expanded = item.getAttribute('aria-expanded');
  if (expanded) toggle(item, expanded === 'false');
});
```

The readout shows keyrove's moves and the tree's own actions in the same
indigo; the verb tells them apart. From _components_, <kbd class="kbd">↓</kbd>
reads _next → utils_, and <kbd class="kbd">→</kbd> then reads
_expanded → utils_.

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
- **Rows, not list items, are the treeitems.** For the reason the sidebar's
  buttons are its items, each row is a treeitem of its own, with its folder's
  group beside it rather than inside it. `aria-owns` ties the two together for
  assistive technology. That is the shape of the APG's
  [navigation treeview](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/examples/treeview-navigation/).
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
- **Opening and closing.** `branch`, third in the chain, is the widget's own.
  It covers the four cases the APG gives the two arrows, and returns `null` for
  a key it leaves alone:
  <kbd class="kbd">→</kbd> on a file, or <kbd class="kbd">←</kbd> on a closed
  folder at the top. The browser keeps those keys, and a fourth handler could
  chain on.
- **The mouse.** A click focuses a row natively, but it leaves the tab stop
  where the keyboard last put it. The click handler moves the stop with
  `moveTo`, then opens or closes the folder it landed on.

## In React: flattened rows

A component that renders from data can flatten the tree into the rows on
screen instead of nesting groups. This version behaves like the file explorer
above, with the same keys, typeahead and clicks. It builds on the
[React roving setup](/docs/installation#in-react-vue-and-svelte):

```tsx title="React"
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  createTypeahead,
  followFocus,
  initRovingTabindex,
  keyRove,
  matchesCombo,
} from '@mixedrays/keyrove';

type TreeNode = { id: string; name: string; children?: TreeNode[] };

type Row = {
  node: TreeNode;
  level: number;
  parentId: string | null;
  size: number;
  pos: number;
};

const config = { items: '[role="treeitem"]', rovingTabindex: true };

const visibleRows = (
  nodes: TreeNode[],
  open: Set<string>,
  level = 1,
  parentId: string | null = null,
): Row[] =>
  nodes.flatMap((node, i) => [
    { node, level, parentId, size: nodes.length, pos: i + 1 },
    ...(node.children && open.has(node.id)
      ? visibleRows(node.children, open, level + 1, node.id)
      : []),
  ]);

export const Tree = ({ nodes }: { nodes: TreeNode[] }) => {
  const tree = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(() => new Set<string>());
  const [typeahead] = useState(() => createTypeahead(config));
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

  const focusRow = (id: string) =>
    tree.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();

  const branch = (e: KeyboardEvent) => {
    const row = rows.find(
      (r) => r.node.id === (e.target as HTMLElement).dataset.id,
    );
    if (!row) return null;

    const { node, parentId } = row;
    const isOpen = node.children ? open.has(node.id) : null;
    const firstChild = node.children?.[0];

    if (matchesCombo(e, 'ArrowRight') && isOpen === false) {
      toggle(node.id, true);
    } else if (matchesCombo(e, 'ArrowRight') && isOpen && firstChild) {
      focusRow(firstChild.id);
    } else if (matchesCombo(e, 'ArrowLeft') && isOpen) {
      toggle(node.id, false);
    } else if (matchesCombo(e, 'ArrowLeft') && parentId) {
      focusRow(parentId);
    } else {
      return null;
    }

    e.preventDefault();

    return row;
  };

  return (
    <ul
      ref={tree}
      role="tree"
      aria-label="Project files"
      onKeyDown={(e) => keyRove(e, config) || typeahead(e) || branch(e)}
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
  `focusRow` and a click only need to move focus. Keep `tabIndex={-1}`
  constant on every row; see
  [let keyrove own the tab stop](/docs/installation#let-keyrove-own-the-tab-stop).
- **Opening and closing.** `branch` covers the same four cases as the file
  explorer's, reading the row's folder and parent from `rows` instead of the
  DOM. `toggle` changes state, and the rows that appear or disappear join or
  leave the order on the next keypress.
- **Closing a folder that holds focus.** A click focuses the folder before
  `toggle` closes it, and <kbd class="kbd">←</kbd> closes only the focused
  folder, so focus is never inside a folder as it closes. If your code closes
  folders another way, such as a collapse-all command, focus a row that stays
  on screen first: a focused row that unmounts drops focus to `<body>`.

## Variations

- **<kbd class="kbd">Enter</kbd>.** The APG has <kbd class="kbd">Enter</kbd> perform a row's default
  action: open the file, or open or close the folder. In the full tree that is
  one more case in `branch`, on `matchesCombo(e, 'Enter')`; the sidebar's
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
