---
# Live page: https://keyrove.pages.dev/docs/examples/grid
title: Grid
description: Add arrow-key navigation to a grid. Set the column count, then move by cell, row, row ends, grid ends or pages, with arrows that flip in right-to-left text.
keywords: [grid, rows and columns, arrow keys, right-to-left]
titleTag: Arrow key navigation for grids — keyrove
group: List and grid examples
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

| Key                                                                                                              | Moves to                                        |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| <kbd class="kbd">→</kbd> / <kbd class="kbd">←</kbd>                                                              | Next / previous cell, flowing across row ends   |
| <kbd class="kbd">↓</kbd> / <kbd class="kbd">↑</kbd>                                                              | Next / previous row, usually in the same column |
| <kbd class="kbd">Home</kbd> / <kbd class="kbd">End</kbd>                                                         | First / last cell of the row                    |
| <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">Home</kbd> / <kbd class="kbd">Ctrl</kbd>+<kbd class="kbd">End</kbd> | First / last cell of the grid                   |
| <kbd class="kbd">PageDown</kbd> / <kbd class="kbd">PageUp</kbd>                                                  | A page of rows on / back, in the same column    |

- Each move has [a key attribute](/docs/api#keys) that
  [rebinds it](/docs/examples/custom-keys#grids).
- Above a short last row, <kbd class="kbd">↓</kbd> lands on that row's last cell when its own
  column is missing.
- A [skipped or disabled](/docs/examples/skipped-items) cell is passed over and
  keeps its place, so the cells after it stay in their columns.
- Grids never wrap; [`data-keyrove-loop`](/docs/examples/looping-lists) is
  ignored. At an edge the key is still consumed, and the readout shows an amber
  no-op, so holding <kbd class="kbd">↓</kbd> at the bottom does not scroll the page.

See [edges and looping](/docs/api#edges-and-looping) for the exact rules, and
[consumed and untouched keys](/docs/api#consumed-and-untouched-keys) for how the
arrows enter a grid from outside.

## Right-to-left grids

Under `dir="rtl"` the default cell arrows flip: <kbd class="kbd">←</kbd> is the next cell and
<kbd class="kbd">→</kbd> the previous, each still moving the way it points on screen. The row
arrows and your own bindings stay put. See
[horizontal groups and RTL](/docs/api#horizontal-groups-and-rtl).

## Responsive grids

The column count is read from the attribute on every keypress, not cached, so a
grid whose layout changes only needs the attribute kept current.
[Responsive grid](/docs/examples/responsive-grid) lets the stylesheet decide it.
