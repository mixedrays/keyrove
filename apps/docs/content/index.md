---
# Live page: https://keyrove.pages.dev/
title: keyrove
description: Framework-agnostic arrow-key navigation and roving tabindex for lists, responsive grids and trees. Automatically detect CSS grid columns as layouts change.
keywords: [keyboard navigation, arrow keys, roving tabindex, accessibility]
titleTag: keyrove — Keyboard navigation for lists, grids and trees
layout: landing
---

<div class="hero">
<div class="hero-copy">

# Keyboard navigation that behaves itself.

Mark the items and pass `keydown` to `keyRove`. Lists, grids and trees then
move focus the way keyboard users expect, in any framework.

<div class="hero-actions">

[Get started](/docs/introduction) [Examples](/docs/examples)
<span class="hero-install"><code>npm i @mixedrays/keyrove</code><button data-copy-command="npm i @mixedrays/keyrove" aria-label="Copy install command"><span data-icon="copy" class="size-3.5 icon-idle"></span><span data-icon="check" class="size-3.5 icon-done"></span></button></span>

</div>

<ul class="hero-facts">
<li><span data-icon="check" class="size-4"></span><a href="https://bundlejs.com/?q=%40mixedrays%2Fkeyrove">keyRove ~5.5 kB, everything ~8 kB gzipped</a></li>
<li><span data-icon="check" class="size-4"></span><a href="/docs/installation">zero deps</a></li>
<li><span data-icon="check" class="size-4"></span><a href="/docs/installation">any framework</a></li>
<li><span data-icon="check" class="size-4"></span><a href="/docs/introduction#nothing-to-keep-in-sync">stateless</a></li>
<li><span data-icon="check" class="size-4"></span><a href="/docs/license">free, MIT</a></li>
</ul>

</div>
<div class="hero-demo">
<div class="demo-panel">
<div class="demo-panel-header">
<span class="demo-panel-label"><span class="demo-live-indicator" aria-hidden="true"></span>Live · mail folders</span>
<output data-demo-readout></output>
</div>
<ul id="menu" class="hero-folders" aria-label="Mail folders" data-hero-list>
<li data-keyrove-item tabindex="0" data-count="42"><span data-icon="inbox" class="hero-folder-icon"></span>Inbox</li>
<li data-keyrove-item tabindex="0" data-count="2"><span data-icon="drafts" class="hero-folder-icon"></span>Drafts</li>
<li data-keyrove-item tabindex="0"><span data-icon="sent" class="hero-folder-icon"></span>Sent</li>
<li data-keyrove-item tabindex="0" data-count="9999+"><span data-icon="spam" class="hero-folder-icon"></span>Spam</li>
<li data-keyrove-item tabindex="0"><span data-icon="trash" class="hero-folder-icon"></span>Trash</li>
</ul>
<div class="demo-keypad"></div>

```html copy
<ul id="menu">
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
  <!-- ... -->
  <li data-keyrove-item tabindex="0">Trash</li>
</ul>
```

```ts selected
import { keyRove } from '@mixedrays/keyrove';

// whole setup
const menu = document.querySelector<HTMLElement>('#menu')!;
menu.addEventListener('keydown', (e) => keyRove(e));
```

</div>
</div>
</div>

<section class="landing-section" aria-labelledby="use-it-in-your-framework">
<div class="landing-section-copy">

## Use it in your framework

The same items, the same handler. `keyRove` accepts native keyboard events
and compatible framework events, including React's synthetic events.
There is no adapter or wrapper component to install.

Start with ordinary attributes. When you want type-checked settings,
[attribute builders](/docs/api#attribute-builders) fit the same templates.

[Framework setup](/docs/installation)

</div>
<div class="landing-section-demo">

<div class="demo-panel demo-panel--code">

```ts title="Vanilla" copy
import { keyRove } from '@mixedrays/keyrove';

const menu = document.querySelector<HTMLElement>('#menu')!;
menu.addEventListener('keydown', (e) => keyRove(e));
```

```tsx title="React"
import { keyRove } from '@mixedrays/keyrove';

export const Menu = () => (
  <ul onKeyDown={keyRove}>
    <li data-keyrove-item tabIndex={0}>
      Inbox
    </li>
    <li data-keyrove-item tabIndex={0}>
      Drafts
    </li>
    <li data-keyrove-item tabIndex={0}>
      Sent
    </li>
  </ul>
);
```

```vue title="Vue"
<script setup>
import { keyRove } from '@mixedrays/keyrove';
</script>

<template>
  <ul @keydown="keyRove">
    <li data-keyrove-item tabindex="0">Inbox</li>
    <li data-keyrove-item tabindex="0">Drafts</li>
    <li data-keyrove-item tabindex="0">Sent</li>
  </ul>
</template>
```

```svelte title="Svelte"
<script>
  import { keyRove } from '@mixedrays/keyrove';
</script>

<ul onkeydown={keyRove}>
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
  <li data-keyrove-item tabindex="0">Sent</li>
</ul>
```

</div>

</div>
</section>

<section class="landing-section" aria-labelledby="add-only-the-behavior-you-need">
<div class="landing-section-copy">

## Add only the behavior you need

Keep the handler. Change a setting in the markup.

**Looping** wraps from the last item to the first. **Horizontal** changes
the default arrows. **One tab stop** lets Tab enter and leave the group while
the arrows move within it.

Each example adds just one behavior to the list you already know, and
shows only the markup: the handler is the one above.

</div>
<div class="landing-section-demo">

<div class="pattern-tabs" data-code-tabs>
<div class="pattern-tabs-bar" role="tablist" aria-label="List behavior">
<button role="tab" class="pattern-tab" aria-selected="true">Looping</button>
<button role="tab" class="pattern-tab" aria-selected="false">Horizontal</button>
<button role="tab" class="pattern-tab" aria-selected="false">One tab stop</button>
</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="landing-loop" data-demo-label="looping folders"></div>

Press <kbd class="kbd">↓</kbd> on Sent to return to Inbox.

[Looping lists](/docs/examples/looping-lists)

</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="landing-horizontal" data-demo-label="horizontal folders"></div>

Use <kbd class="kbd">←</kbd> and <kbd class="kbd">→</kbd> to move between folders.

[Horizontal lists](/docs/examples/horizontal-lists)

</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="landing-roving" data-demo-label="one tab stop"></div>

Move with the arrows, then press <kbd class="kbd">Tab</kbd> to leave the group.

[Roving tabindex](/docs/examples/roving-tabindex)

</div>
</div>

</div>
</section>

<section class="landing-section" aria-labelledby="configure-it-where-it-fits">
<div class="landing-section-copy">

## Configure it where it fits

Write attributes when you own the markup. Use an item selector when the HTML
comes from a component library or CMS. These two setups navigate identically.

You can mix both: `keyRove(e, { loop: true })` overrides looping while still
reading the items and other settings from their attributes.

[Attributes and options](/docs/attributes-and-options)

</div>
<div class="landing-section-demo">

<div class="demo-panel demo-panel--code">

```html title="Attributes" copy
<ul id="folders">
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
  <li data-keyrove-item tabindex="0">Sent</li>
</ul>
<script type="module">
  import { keyRove } from '@mixedrays/keyrove';

  const folders = document.querySelector('#folders');
  folders.addEventListener('keydown', (e) => keyRove(e));
</script>
```

```html title="Options"
<ul id="folders">
  <li tabindex="0">Inbox</li>
  <li tabindex="0">Drafts</li>
  <li tabindex="0">Sent</li>
</ul>
<script type="module">
  import { keyRove } from '@mixedrays/keyrove';

  const folders = document.querySelector('#folders');
  folders.addEventListener('keydown', (e) => keyRove(e, { items: 'li' }));
</script>
```

</div>

</div>
</section>

<section class="landing-section" aria-labelledby="move-through-a-grid">
<div class="landing-section-copy">

## Move through a grid

Give the group a column count and the same handler moves across cells and
between rows. Your CSS still controls the layout.

For a responsive CSS grid or a wrapping flex layout, set
`data-keyrove-cols="auto"`. keyrove counts the current columns on each
keypress, so resizing needs no navigation instance to update.

[Grid navigation](/docs/examples/grid)

</div>
<div class="landing-section-demo">

<div class="pattern-tabs" data-code-tabs>
<div class="pattern-tabs-bar" role="tablist" aria-label="Grid layout">
<button role="tab" class="pattern-tab" aria-selected="true">Fixed columns</button>
<button role="tab" class="pattern-tab" aria-selected="false">Responsive</button>
</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="landing-grid" data-demo-label="time slots"></div>

Use all four arrows. <kbd class="kbd">Home</kbd> and <kbd class="kbd">End</kbd> jump to the ends of a row.

</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="landing-responsive" data-demo-label="responsive months"></div>

Drag the preview’s lower-right corner to resize it, then try the arrows.

[Responsive grid](/docs/examples/responsive-grid)

</div>
</div>

</div>
</section>

<section class="landing-section" aria-labelledby="combine-behaviors">
<div class="landing-section-copy">

## Combine behaviors

Settings and handlers compose. A menu can take its items from a selector,
loop, and keep one tab stop; `createTypeahead` adds finding an item by its
label, and `||` passes a key on only when navigation leaves it unhandled.

Give an item a shortcut, nest groups with their own keys, or pair keyrove
with your application's own behavior, as the tree does with opening folders.
Start with the part you need; the same handler stays underneath.

</div>
<div class="landing-section-demo">

<div class="pattern-tabs" data-code-tabs>
<div class="pattern-tabs-bar" role="tablist" aria-label="Combined examples">
<button role="tab" class="pattern-tab" aria-selected="true">Typeahead</button>
<button role="tab" class="pattern-tab" aria-selected="false">Shortcuts</button>
<button role="tab" class="pattern-tab" aria-selected="false">Nested groups</button>
<button role="tab" class="pattern-tab" aria-selected="false">Tree</button>
</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="menu" data-demo-label="share menu"></div>

```ts selected
import { createTypeahead, keyRove } from '@mixedrays/keyrove';

const config = {
  items: '[role="menuitem"]',
  loop: true,
  rovingTabindex: true,
};
const typeahead = createTypeahead(config);

const menu = document.querySelector<HTMLElement>('#share')!;
menu.addEventListener('keydown', (e) => keyRove(e, config) || typeahead(e));
```

Type <kbd class="kbd">E</kbd> to focus Email a copy. Arrows skip the disabled item and wrap at the ends.

[JavaScript options](/docs/attributes-and-options#which-to-reach-for) · [Typeahead](/docs/examples/typeahead)

</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="landing-tools" data-demo-label="drawing tools"></div>

Press <kbd class="kbd">P</kbd> for Pen, then <kbd class="kbd">↓</kbd> to continue.

[Focus keys](/docs/examples/focus-keys)

</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="nested" data-demo-label="message actions"></div>

```ts
import { keyRove } from '@mixedrays/keyrove';

const actions = document.querySelector<HTMLElement>('#message-actions')!;
// One listener also serves the nested reaction row.
actions.addEventListener('keydown', (e) => keyRove(e));
```

Use <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> in the menu. Focus a reaction to try <kbd class="kbd">←</kbd>/<kbd class="kbd">→</kbd>; <kbd class="kbd">Esc</kbd> leaves its group.

[Nested roots](/docs/examples/nested-roots)

</div>
<div class="pattern-panel" role="tabpanel">

<div data-demo="tree" data-demo-label="project files"></div>

```ts selected
import { createTypeahead, keyRove, treeBranch } from '@mixedrays/keyrove';

const tree = document.querySelector<HTMLElement>('#files')!;
const config = {
  items: '[role="treeitem"]',
  skip: '[hidden] [role="treeitem"]',
  rovingTabindex: true,
};
const typeahead = createTypeahead(config);

// toggle is your code: it sets aria-expanded and shows or hides the rows.
tree.addEventListener(
  'keydown',
  (e) =>
    keyRove(e, config) ||
    typeahead(e) ||
    treeBranch(e, { ...config, onToggle: toggle }),
);
```

Use <kbd class="kbd">→</kbd> to open a folder or enter it, and <kbd class="kbd">←</kbd> to close it or go up. Type a file name to jump. Your code opens and closes folders and sets their ARIA states.

[Full tree implementation](/docs/examples/tree-view#a-full-tree-view)

</div>
</div>

</div>
</section>

<section class="landing-wide" aria-labelledby="what-it-leaves-to-you">

## What it leaves to you

keyrove moves focus and nothing else, so it fits whatever widget you are
building. The [focused, current and selected items](/docs/focused-current-selected)
are separate states: tabs can select as you arrow, a listbox can wait for
<kbd class="kbd">Enter</kbd>, and a command palette can keep focus in its
search field.

<div class="split">
<div class="split-col" data-split="keyrove">

### keyrove does

- Finds the next item and focuses it
- Prevents the browser's default only for keys it handles
- Moves the tab stop with focus when roving tabindex is on

</div>
<div class="split-col" data-split="you">

### You do

- Roles, labels and ARIA states
- Selection, and what <kbd class="kbd">Enter</kbd> and <kbd class="kbd">Space</kbd> do
- Focusable items and the first tab stop

</div>
</div>

The listbox example shows both halves working together: keyrove moves focus,
and the page handles selection and ARIA states.

[Listbox example](/docs/examples/listbox) · [Command palette](/docs/examples/command-palette)

</section>

<section class="landing-section" aria-labelledby="why-not-write-the-handler-yourself">
<div class="landing-section-copy">

## Why not write the handler yourself?

A `switch` on `e.key` covers the first list. keyrove covers what comes after
it, and it's free: one MIT-licensed package with every feature in it.

Unlike a component library, it ships no components and no navigation instance.
`keyRove` reads the markup you already render on each keypress, so there is
nothing to create, update or destroy, and your design system and framework stay
as they are.

[Introduction](/docs/introduction)

</div>
<div class="landing-section-demo">
<div class="price-sheet">

| What you get                                                                                                   | Price    |
| -------------------------------------------------------------------------------------------------------------- | -------- |
| [Lists that loop](/docs/examples/looping-lists), and [skipped or disabled items](/docs/examples/skipped-items) | Included |
| [Grids](/docs/examples/grid) whose [column count changes with the layout](/docs/examples/responsive-grid)      | Included |
| [Trees](/docs/examples/tree-view), [nested groups](/docs/examples/nested-roots) and right-to-left text         | Included |
| [Roving tabindex](/docs/examples/roving-tabindex) and [focus shortcuts](/docs/examples/focus-keys)             | Included |
| [Typeahead](/docs/examples/typeahead) with case and accent handling                                            | Included |
| [Current and selected items](/docs/examples/current-item) kept apart from focus                                | Included |
| Total                                                                                                          | $0       |

</div>
</div>
</section>

<div class="closing">

## Start with a list

Install the package, mark the items, and pass `keydown` to `keyRove`.

<div class="hero-actions">

[Get started](/docs/introduction)
<span class="hero-install"><code>npm i @mixedrays/keyrove</code><button data-copy-command="npm i @mixedrays/keyrove" aria-label="Copy install command"><span data-icon="copy" class="size-3.5 icon-idle"></span><span data-icon="check" class="size-3.5 icon-done"></span></button></span>

</div>

<div class="next-steps">
<div class="next-step">
<span data-icon="book" class="next-step-icon"></span>

### [Installation](/docs/installation)

Setup for vanilla JavaScript, React, Vue and Svelte.

</div>
<div class="next-step">
<span data-icon="grid" class="next-step-icon"></span>

### [Examples](/docs/examples)

Live demos, from a basic list to a tree view.

</div>
<div class="next-step">
<span data-icon="braces" class="next-step-icon"></span>

### [API reference](/docs/api)

Every handler, option, key binding and type.

</div>
<div class="next-step">
<span data-icon="sparkles" class="next-step-icon"></span>

### [AI prompts](/docs/ai-prompts)

Point a coding assistant at these docs.

</div>
</div>
</div>
