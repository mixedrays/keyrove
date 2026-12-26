---
title: Layout and direction
description: What jsdom lacks, text direction, and counting columns
---

- **jsdom has no layout:** no boxes, no grid tracks, no Tab order and no element that refuses focus. `cols: 'auto'`, Tab and refused focus are tested in `packages/keyrove/browser`.
- **`dir="auto"` needs the browser.** Read the nearest `dir` first, which jsdom can, then the computed `direction`.
- **The resolved `grid-template-columns` lists every track in px,** `repeat(auto-fill, …)` included, with line names in brackets to strip. Anything else counts as one column.
- **Items of different heights share a line.** Count the items that start above the first item's bottom, not those sharing its top. An item with no box (`display: none`, or jsdom) ends the count.
