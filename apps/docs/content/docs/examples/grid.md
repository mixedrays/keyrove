---
# Live page: https://keyrove.pages.dev/docs/examples/grid
title: Grid
description: Add arrow-key navigation to a grid. Set the column count, then move by cell, row, row ends, grid ends or pages, with arrows that flip in right-to-left text.
keywords: [grid, rows and columns, arrow keys, right-to-left]
titleTag: Arrow key navigation for grids — keyrove
group: Examples
order: 14
---

Set `data-keyrove-cols` above `1` to navigate a grid. <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> move one row in
the same column, except on a short last row; <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd> move one cell in DOM order.

<div data-demo="grid" data-demo-class="grid grid-cols-6 gap-1.5" data-demo-label="time slots"></div>

```ts
import { keyRove } from '@mixedrays/keyrove';

const slots = document.querySelector<HTMLElement>('#time-slots')!;
slots.addEventListener('keydown', (e) => keyRove(e));
```

The demo sets `data-keyrove-cols="6"` and `data-keyrove-page-length="2"`, so a
page is two rows. The column count is the one keyrove navigates by, so keep it
in step with the layout: a CSS `grid-template-columns` of six and a
`data-keyrove-cols` of four will move focus in a way that does not match what is
on screen.

## Moves in a grid

| Move             | Default key                                                                                                      | Attribute                                                 | At the edge                                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Next cell        | <kbd class="kbd">→</kbd>                                                                                         | `data-keyrove-next-key`                                   | Flows on to the next row's first cell; stops at the grid's last cell                          |
| Previous cell    | <kbd class="kbd">←</kbd>                                                                                         | `data-keyrove-prev-key`                                   | Flows back to the previous row's last cell; stops at the first cell                           |
| Next row         | <kbd class="kbd">↓</kbd>                                                                                         | `data-keyrove-next-row-key`                               | Usually the same column; stops at the bottom                                                  |
| Previous row     | <kbd class="kbd">↑</kbd>                                                                                         | `data-keyrove-prev-row-key`                               | Same column; stops at the top                                                                 |
| Row start / end  | <kbd class="kbd">Home</kbd> / <kbd class="kbd">End</kbd>                                                         | `data-keyrove-home-row-key` / `data-keyrove-end-row-key`  | First / last navigable cell of the focused row                                                |
| Grid start / end | <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Home</kbd> / <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">End</kbd> | `data-keyrove-home-key` / `data-keyrove-end-key`          | First / last navigable cell of the grid                                                       |
| Page             | <kbd class="kbd">PageDown</kbd> / <kbd class="kbd">PageUp</kbd>                                                  | `data-keyrove-page-down-key` / `data-keyrove-page-up-key` | `page-length` rows, same column; an overshoot lands on the grid's last / first navigable cell |

- A cell move follows DOM order, like a caret in text, so the cell pair reaches
  every cell in the grid.
- If a next-row move runs out of cells in its column above a short last row, it
  tries that row's items from last to first, passing over skipped and disabled
  items and those that refuse focus.
- A [skipped or disabled](/docs/examples/skipped-items) cell is passed over and
  keeps its place, so the cells after it stay in their columns.
- Grids never wrap; [`data-keyrove-loop`](/docs/examples/looping-lists) is
  ignored.
- A grid is entered from outside by any of its four arrows. Next and next
  row land on the first navigable cell, prev and prev row on the last. With
  [roving tabindex](/docs/examples/roving-tabindex), all four land on the cell
  holding the tab stop.
- Rebind any move and the replaced default goes back to its browser behavior;
  see [custom keys](/docs/examples/custom-keys#grids).

At an edge, the key is still consumed and the readout shows an amber no-op.
Holding <kbd class="kbd">↓</kbd> at the bottom of the grid therefore does not scroll the page.

## Right-to-left grids

Under `dir="rtl"` the default cell arrows flip: <kbd class="kbd">←</kbd> is the
next cell and <kbd class="kbd">→</kbd> the previous, each still moving the way
it points on screen. The row arrows and any explicit binding stay put. See
[horizontal groups and RTL](/docs/api#horizontal-groups-and-rtl) for how the
direction is resolved.

## Responsive grids

The column count is read from the attribute on every keypress, not cached, so a
grid whose layout changes only needs the attribute kept current.
[Responsive grid](/docs/examples/responsive-grid) lets the stylesheet decide it.
