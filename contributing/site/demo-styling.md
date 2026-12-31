---
description: How demos are styled, and what stays out of their markup
---

# Styling the demos

Every live demo is plain markup: the items, the attributes that configure them, the ARIA its widget needs and its labels. The fragment lives in `apps/docs/content/_demos/<name>.html`, and its look lives in [demo-panel.css](../../apps/docs/src/demo-panel.css), scoped to `.demo-panel-preview`, the element each fragment is stamped into, so none of it reaches the rest of the site.

The result is that a demo shows only what it teaches. Someone copying the HTML tab, or an agent reading the Markdown, gets markup they can paste as-is, without a wall of styling, and the look stays consistent because it lives in one place.

## Rules

- **No class names and no inline styles.** No `class` and no `style` in a fragment: they would land in the source block a reader copies.
- **Layout the library doesn't teach goes in `data-demo-class`** on the placeholder, as Tailwind utilities, like `grid grid-cols-6 gap-1.5` or `-m-1 max-h-60 overflow-y-auto p-1`. The build puts them on the demo's surface, never in its source. A layout no utility covers gets a rule in `demo-panel.css`, scoped to `.demo-panel[data-demo='<name>']`.
- **Style from the attributes the markup already has.** `data-keyrove-item`, `data-keyrove-skip`, `data-keyrove-cols`, `data-keyrove-orientation`, `disabled`, `role`, `aria-selected`, `aria-expanded` and `:focus`. An item gets the accent fill when focused, a skipped item reads as a group heading, a disabled one is muted, and a selected option gets a tick. Don't add attributes to style what the markup already says.
- **Focus is the demo.** The focused item is the one thing that changes as keys are pressed, so it must be obvious: the accent fill, or a ring where a fill would swallow a field inside it. Hover gives a lighter background.
- **The readout is built in.** Every panel has a one-line readout, written by [readout.ts](../../apps/docs/src/readout.ts): the accent for a move, amber for a claimed no-op, muted for a key left to the browser. Don't add a status line or output of your own to a fragment, unless the widget itself shows state, as the theme picker's preview does.
- **Icons are decorative,** named in the demo's entry in [demo-definitions.ts](../../apps/docs/build/demo-definitions.ts) and added to the live preview only, `aria-hidden`, so labels, typeahead and the copied markup are unchanged. Only plain-text items get one.
- **Fold repetition.** Wrap repeated items in `<!-- fold -->` … `<!-- /fold -->`: they still run, but collapse to one comment in the source block. These are a fragment's only comments. Leave every item in where the page calls its example complete, like the month picker: the Markdown twin shows the source block too, so a folded item is missing from what an agent pastes.
- **Real content.** Labels read like a real product, such as countries, languages, time slots or assignees, never placeholder items, and the data sits in the fragment.
- **Stable layout.** Keep items in place as focus moves. A demo grows the panel instead of scrolling inside it, unless scrolling is what it shows, like a long list with page keys.
- **No motion unless it's the demo.** Color transitions on hover and focus are fine.
- **Touch readers get keys.** Where there is no fine pointer, the panel shows on-screen keys ([keypad.ts](../../apps/docs/src/keypad.ts)), each sending a real keydown, so a demo must work from arrows, Home and End alone, or set `keypad: 'page'` in its entry to show PageUp and PageDown instead. The landing page's hero shows them to everyone, and they go down with the reader's own keys. A demo in a modal dialog sets `keypad: false` and has none: an open dialog makes the keys inert.
- **Keep what the demo teaches.** Restyling never removes an attribute or a behavior.

## The stylesheet

```text
apps/docs/
  content/_demos/<name>.html     one fragment per demo
  build/demo-definitions.ts      its entry: group options, extras, icons, keypad
  src/demo-panel.css             the panel, its readout, code tabs and every demo's look
  src/style.css                  the site's colors, including the ones live panels take
```

- **Use only the panel's tokens.** Colors come from the site's utilities, like `text-muted`, `bg-raised` and `border-rule`. [style.css](../../apps/docs/src/style.css) redeclares their tokens on every live panel, so the same names give the panel's colors there. A live panel looks the same in both page themes.
- **Zero specificity for shared looks.** Rules for items, states and controls wrap their selectors in `:where()`, so a demo's own rule wins without a fight.
- **Keep selectors flat,** under `.demo-panel-preview`, or `.demo-panel[data-demo='<name>']` for one demo. The code tabs under a preview are keyrove items too, so scope demo rules to the preview.

## Checks

- `grep -nE 'class=|style=' apps/docs/content/_demos/<name>.html` finds nothing.
- `pnpm --filter @mixedrays/keyrove-docs test`: every fragment has one definition, and every definition a fragment, live items wear the icons their definition names, and each panel has on-screen keys unless its definition leaves them out.
- `pnpm format` and `pnpm lint`, then `pnpm dev`: try the demo with the keys its page lists, and check the panel in the light and dark page themes, and in right to left where the demo has an RTL version.
