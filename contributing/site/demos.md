---
title: Live demos
description: How a page embeds a demo, and the parts a demo is made of
---

A content file embeds a demo with a placeholder that names it and labels its
panel:

````md
<div data-demo="loop" data-demo-label="account menu"></div>

```ts
import { keyRove } from '@mixedrays/keyrove';

const menu = document.querySelector('#account-menu');
menu.addEventListener('keydown', (e) => keyRove(e));
```
````

A demo is two things, both named after it: its markup, one file under
[apps/docs/content/_demos](../../apps/docs/content/_demos), and its entry in
[apps/docs/build/demo-definitions.ts](../../apps/docs/build/demo-definitions.ts),
which declares what it adds to navigation — group options, extra handlers
such as typeahead, decorative icons and the on-screen keys (`keypad`). A
fragment without an entry, or an entry without a fragment, fails the docs tests.

[apps/docs/build/demos.ts](../../apps/docs/build/demos.ts) stamps the
fragment into the page twice, once as live elements and once as the source
block under them, so the two cannot drift. Repeated items wrapped in
`<!-- fold -->` … `<!-- /fold -->` still run but collapse to one comment in the
source block, which keeps a 24-item list from costing 24 lines of a page that
is also served as markdown.

The panel includes a live preview, a single-line readout, and tabs for the
fragment's HTML and the adjacent code blocks. It is graphite in both themes
(see [Look](look.md)) and keeps long code blocks scrollable. Layout the demo needs but the
library does not teach — the grid's columns, the long list's scroll box — goes
in `data-demo-class` on the placeholder rather than in the fragment, so what a
reader copies is markup they can paste as-is. The attributes go in any order;
a placeholder the build cannot read fails it.

[apps/docs/src/demos.ts](../../apps/docs/src/demos.ts) wires the behaviour
markup cannot carry: the keydown listener and the extras the entry lists.
[apps/docs/src/readout.ts](../../apps/docs/src/readout.ts) writes the
readout, for the panels and the landing page's hero alike. React draws the
panel around a demo, with its code tabs and copy button, but leaves the live
preview as the fragment's own markup, which keyrove rearranges as keys are
pressed.

[demo-panel.css](../../apps/docs/src/demo-panel.css) owns the shared presentation;
the embedding page owns column widths and spacing. No hero or landing classes
are required. Code-only examples can use a
`<div class="demo-panel demo-panel--code">` around adjacent fenced blocks,
with blank lines between the wrapper and the fences.

Demos render in the page, not in an iframe, so focus and Tab behave as they do in an app. Code renders through Shiki at build time, in one theme. How to style a demo is in [Styling the demos](demo-styling.md).
