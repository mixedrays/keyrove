---
# Live page: https://keyrove.pages.dev/docs/installation
title: Installation
description: Install keyrove from npm and add arrow-key navigation in vanilla JavaScript, React, Vue or Svelte, with typed attribute builders or hand-written attributes.
keywords: [installation, npm, react, vue, svelte, vanilla javascript]
titleTag: Installation for React, Vue and Svelte — keyrove
group: Guide
order: 2
---

## Install

```sh title="pnpm"
pnpm add @mixedrays/keyrove
```

```sh title="npm"
npm install @mixedrays/keyrove
```

```sh title="yarn"
yarn add @mixedrays/keyrove
```

The package is ESM-only, ships its own types, and has no runtime dependencies.
On Node ≥ 20.19 or ≥ 22.12 it can also be loaded with `require()`.

## Vanilla

Attach one listener to the container. The container is the navigation root, so
the item query is scoped to it automatically.

```ts
import { keyRove } from '@mixedrays/keyrove';

const list = document.querySelector<HTMLElement>('#menu')!;
list.addEventListener('keydown', (e) => keyRove(e));
```

```html
<ul id="menu">
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
  <li data-keyrove-item tabindex="0">Sent</li>
</ul>
```

Give non-native items `tabindex="0"` so they can receive focus. With the default
bindings, <kbd class="kbd">Tab</kbd> visits each item. For one tab stop per group, use
[roving tabindex](/docs/examples/roving-tabindex); the
[complete roving setup](#complete-roving-setup) below puts every piece together.

Lists use <kbd class="kbd">↑</kbd>/<kbd class="kbd">↓</kbd> by default. Set `data-keyrove-next-key` and
`data-keyrove-prev-key` on the root to [change the keys](/docs/examples/custom-keys).
Attribute names are also exported as [constants](/docs/api#constants).

Use options when you cannot add attributes to the markup. For example,
`keyRove(e, { items: '[role="menuitem"]' })` selects items by their role.
See [attributes and options](/docs/attributes-and-options) for the mapping
and fallback rules.

## React

Use [`rootAttributes` and `itemAttributes`](/docs/api#attribute-builders) for
typed settings in markup. They include the root and item markers, and turn
booleans into `"true"` or `"false"`. Hand-written attributes work too.

```tsx title="Typed builders"
import { itemAttributes, keyRove, rootAttributes } from '@mixedrays/keyrove';

type MenuProps = { items: { id: string; label: string }[]; loop?: boolean };

export const Menu = ({ items, loop = false }: MenuProps) => (
  <ul {...rootAttributes({ loop })} onKeyDown={keyRove}>
    {items.map((item) => (
      <li key={item.id} {...itemAttributes()} tabIndex={0}>
        {item.label}
      </li>
    ))}
  </ul>
);
```

```tsx title="Hand-written attributes"
import { keyRove } from '@mixedrays/keyrove';

type MenuProps = { items: { id: string; label: string }[]; loop?: boolean };

export const Menu = ({ items, loop = false }: MenuProps) => (
  <ul
    data-keyrove-root
    data-keyrove-loop={loop ? 'true' : 'false'}
    onKeyDown={keyRove}
  >
    {items.map((item) => (
      <li key={item.id} data-keyrove-item tabIndex={0}>
        {item.label}
      </li>
    ))}
  </ul>
);
```

React's `SyntheticEvent` satisfies the shape `keyRove` needs, so it can be
passed as the handler directly.

For a group with one tab stop, see the
[React version of the roving setup](#in-react-vue-and-svelte) below. For a
tree rendered from data, the [tree view](/docs/examples/tree-view#in-react-flattened-rows)
builds one from its visible rows.

## Vue

```vue title="Typed builders"
<script setup lang="ts">
import { itemAttributes, keyRove, rootAttributes } from '@mixedrays/keyrove';

defineProps<{ items: { id: string; label: string }[]; loop?: boolean }>();
</script>

<template>
  <ul v-bind="rootAttributes({ loop })" @keydown="keyRove">
    <li
      v-for="item in items"
      :key="item.id"
      v-bind="itemAttributes()"
      tabindex="0"
    >
      {{ item.label }}
    </li>
  </ul>
</template>
```

```vue title="Hand-written attributes"
<script setup lang="ts">
import { keyRove } from '@mixedrays/keyrove';

defineProps<{ items: { id: string; label: string }[]; loop?: boolean }>();
</script>

<template>
  <ul
    data-keyrove-root
    :data-keyrove-loop="loop ? 'true' : 'false'"
    @keydown="keyRove"
  >
    <li v-for="item in items" :key="item.id" data-keyrove-item tabindex="0">
      {{ item.label }}
    </li>
  </ul>
</template>
```

## Svelte

```svelte title="Typed builders"
<script lang="ts">
  import { itemAttributes, keyRove, rootAttributes } from '@mixedrays/keyrove';

  let { items, loop = false }: {
    items: { id: string; label: string }[];
    loop?: boolean;
  } = $props();
</script>

<ul {...rootAttributes({ loop })} onkeydown={keyRove}>
  {#each items as item (item.id)}
    <li {...itemAttributes()} tabindex="0">{item.label}</li>
  {/each}
</ul>
```

```svelte title="Hand-written attributes"
<script lang="ts">
  import { keyRove } from '@mixedrays/keyrove';

  let { items, loop = false }: {
    items: { id: string; label: string }[];
    loop?: boolean;
  } = $props();
</script>

<ul
  data-keyrove-root
  data-keyrove-loop={loop ? 'true' : 'false'}
  onkeydown={keyRove}
>
  {#each items as item (item.id)}
    <li data-keyrove-item tabindex="0">{item.label}</li>
  {/each}
</ul>
```

## Several groups, one listener

Mark each group with `data-keyrove-root` to use one listener on a shared
panel or `document`. Each event uses the nearest root at or above its target,
falling back to the listener's element when no root is marked. Sibling roots
keep their items and settings separate.

```html
<div id="panel">
  <ul data-keyrove-root>
    <li data-keyrove-item tabindex="0">Inbox</li>
    <li data-keyrove-item tabindex="0">Drafts</li>
  </ul>

  <!-- A label picker in the same panel: its own root, its own columns. -->
  <ul data-keyrove-root data-keyrove-cols="4">
    <li data-keyrove-item tabindex="0">Work</li>
    <li data-keyrove-item tabindex="0">Travel</li>
  </ul>
</div>
```

```ts
const panel = document.querySelector<HTMLElement>('#panel')!;
panel.addEventListener('keydown', (e) => keyRove(e));
```

Roots can also nest. Each inner group uses its own keys and settings; see
[nested roots](/docs/examples/nested-roots).

## Complete roving setup

A group with one tab stop combines four pieces: navigation, an initial tab
stop, focus tracking and, optionally, typeahead. This recipe wires them to one
configuration object:

```html
<div id="choices">
  <button>Inbox</button>
  <button>Drafts</button>
  <button>Sent</button>
</div>
```

```ts
import {
  createTypeahead,
  followFocus,
  initRovingTabindex,
  keyRove,
} from '@mixedrays/keyrove';

const list = document.querySelector<HTMLElement>('#choices')!;
const config = { items: 'button', rovingTabindex: true };

// Created once, so its buffer lasts between keypresses.
const typeahead = createTypeahead(config);

initRovingTabindex(list, config);

list.addEventListener('keydown', (e) => keyRove(e, config) || typeahead(e));
list.addEventListener('focusin', (e) => followFocus(e, config));
```

- `initRovingTabindex` gives the first button `tabindex="0"` and the others
  `-1`, so <kbd class="kbd">Tab</kbd> enters the group once.
- `keyRove` moves focus with the arrows, <kbd class="kbd">Home</kbd>,
  <kbd class="kbd">End</kbd> and the page keys, and carries the tab stop with
  each move.
- `followFocus` moves the tab stop when focus arrives another way: a click,
  `element.focus()`, or <kbd class="kbd">Tab</kbd> onto a control inside an
  item.
- `typeahead` focuses the first button whose label starts with the typed text.
  Without typeahead, remove `createTypeahead` from the import, the `typeahead`
  line and `|| typeahead(e)`.

Every helper receives the same `config`, so they agree on which elements are
items and that the group has one tab stop.

### After rendering

Call `initRovingTabindex(list, config)` again after a render that may add,
remove or replace items. It keeps a stop that is still valid and repairs a
missing one. The listeners stay attached to `list`, so add them once, outside
the render. In a framework, make the call from the hook that runs after each
render, as the [React, Vue and Svelte versions](#in-react-vue-and-svelte) do.

`initRovingTabindex` never moves focus. When a change removes the focused
item, or moves it or renders it again, focus falls to `<body>`; see
[after removing the focused item](#after-removing-the-focused-item) and
[after moving the focused item](#after-moving-the-focused-item).

### In React, Vue and Svelte

The same recipe as a component. Each version creates the typeahead once per
component instance, repairs the stop after the items change, and passes focus
events to `followFocus`:

```tsx title="React"
import { useLayoutEffect, useRef, useState } from 'react';
import {
  createTypeahead,
  followFocus,
  initRovingTabindex,
  keyRove,
} from '@mixedrays/keyrove';

type Item = { id: string; label: string };

const config = { items: 'button', rovingTabindex: true };

export const Choices = ({ items }: { items: Item[] }) => {
  const list = useRef<HTMLDivElement>(null);
  const [typeahead] = useState(() => createTypeahead());

  useLayoutEffect(() => {
    initRovingTabindex(list.current, config);
  }, [items]);

  return (
    <div
      ref={list}
      onKeyDown={(e) => keyRove(e, config) || typeahead(e, config)}
      onFocus={(e) => followFocus(e, config)}
    >
      {items.map((item) => (
        <button key={item.id} tabIndex={-1}>
          {item.label}
        </button>
      ))}
    </div>
  );
};
```

```vue title="Vue"
<script setup lang="ts">
import { onMounted, onUpdated, ref } from 'vue';
import {
  createTypeahead,
  followFocus,
  initRovingTabindex,
  keyRove,
} from '@mixedrays/keyrove';

defineProps<{ items: { id: string; label: string }[] }>();

const config = { items: 'button', rovingTabindex: true };
const typeahead = createTypeahead(config);
const list = ref<HTMLElement>();

const repair = () => initRovingTabindex(list.value, config);
onMounted(repair);
onUpdated(repair);
</script>

<template>
  <div
    ref="list"
    @keydown="keyRove($event, config) || typeahead($event)"
    @focusin="followFocus($event, config)"
  >
    <button v-for="item in items" :key="item.id" tabindex="-1">
      {{ item.label }}
    </button>
  </div>
</template>
```

```svelte title="Svelte"
<script lang="ts">
  import {
    createTypeahead,
    followFocus,
    initRovingTabindex,
    keyRove,
  } from '@mixedrays/keyrove';

  let { items }: { items: { id: string; label: string }[] } = $props();

  const config = { items: 'button', rovingTabindex: true };
  const typeahead = createTypeahead(config);
  let list: HTMLElement;

  $effect(() => {
    $state.snapshot(items);
    initRovingTabindex(list, config);
  });
</script>

<div
  bind:this={list}
  onkeydown={(e) => keyRove(e, config) || typeahead(e)}
  onfocusin={(e) => followFocus(e, config)}
>
  {#each items as item (item.id)}
    <button tabindex="-1">{item.label}</button>
  {/each}
</div>
```

- **React.** `useState(() => createTypeahead())` creates the typeahead on the
  first render only; called in the render body, it would start a new buffer on
  every render and lose multi-letter matches. `typeahead(e, config)` takes the
  options on each call, as `keyRove` does, so a `config` built in the component
  with an `onMove` that reads props or state is always the current one.
  `useLayoutEffect` repairs the stop after each render that changes `items`,
  before the browser paints. `onFocus` is enough: React's focus events bubble
  from the items, as `focusin` does, so `onFocusCapture` isn't needed.
- **Vue.** `<script setup>` runs once per component instance, so the
  typeahead lasts as long as the component. `onMounted` and `onUpdated`
  repair the stop after the first render and every re-render, including
  changes made to `items` in place.
- **Svelte.** The component's script runs once per instance, like Vue's.
  `$effect` runs after the DOM updates, and `$state.snapshot(items)` reads
  every item, so the effect runs again when items are added, removed or
  replaced, in place or not.

### After removing the focused item

When the focused item is removed, the browser moves focus to `<body>`, and
the tab stop goes with the item. Call `captureFocus` before the change, and
the function it returns once the DOM is updated. It focuses the item that
took the removed one's place, and gives it the tab stop. In the recipe above,
<kbd class="kbd">Delete</kbd> could remove the focused button:

```ts
import { captureFocus, matchesCombo } from '@mixedrays/keyrove';

list.addEventListener('keydown', (e) => {
  if (!matchesCombo(e, 'Delete')) return;

  const restore = captureFocus(list, config);
  (e.target as Element).closest('button')?.remove();
  restore();
});
```

Focus goes to the next item, or to the one before when the last item is
removed, passing over skipped and disabled items. When several items go at
once, it goes to the first remaining item after the focused one. If focus has
moved somewhere else by the time `restore` runs, such as to a dialog, it stays
there, and only the tab stop moves. See
[`captureFocus`](/docs/api#capturefocus-root-options) for every rule.

A framework updates the DOM after the state changes, so call `restore` once
the update is done. These versions reuse `list` and `config` from the
components above, and hold `items` in component state: `useState` in React, a
`ref` in Vue and `$state` in Svelte.

```tsx title="React"
import { flushSync } from 'react-dom';
import { captureFocus } from '@mixedrays/keyrove';

const remove = (id: string) => {
  const restore = captureFocus(list.current, config);
  flushSync(() => setItems((items) => items.filter((item) => item.id !== id)));
  restore();
};
```

```ts title="Vue"
import { nextTick } from 'vue';
import { captureFocus } from '@mixedrays/keyrove';

const remove = async (id: string) => {
  const restore = captureFocus(list.value, config);
  items.value = items.value.filter((item) => item.id !== id);
  await nextTick();
  restore();
};
```

```ts title="Svelte"
import { tick } from 'svelte';
import { captureFocus } from '@mixedrays/keyrove';

const remove = async (id: string) => {
  const restore = captureFocus(list, config);
  items = items.filter((item) => item.id !== id);
  await tick();
  restore();
};
```

- **React.** `flushSync` updates the DOM before it returns, and runs the
  `useLayoutEffect` that repairs the stop, so `restore` runs on the new DOM.
  Without `flushSync`, keep `restore` in a ref and call it from that
  `useLayoutEffect`, after `initRovingTabindex`.
- **Vue.** `await nextTick()` waits for the DOM update.
- **Svelte.** `await tick()` waits for the DOM update.

Call `remove` from the item's own handler, such as a <kbd class="kbd">Delete</kbd>
key or a delete button. The restore gives the same result whether the
post-render `initRovingTabindex` ran before it or not.

### After moving the focused item

Moving the focused item with `append`, `before` or `insertBefore` drops focus
to `<body>` too, and so does a render that replaces its element. Wrap the move
in the same `captureFocus` call. The restore finds the item where it is now,
focuses it, and gives it the tab stop of the group that holds it, even when it
moved to another group. In the recipe above,
<kbd class="kbd">Alt</kbd>+<kbd class="kbd">↓</kbd> could move the focused
button down:

```ts
import { captureFocus, matchesCombo } from '@mixedrays/keyrove';

list.addEventListener('keydown', (e) => {
  if (!matchesCombo(e, 'alt+ArrowDown')) return;

  const item = (e.target as Element).closest('button');
  const next = item?.nextElementSibling;
  if (!item || !next) return;

  e.preventDefault();
  const restore = captureFocus(list, config);
  next.after(item);
  restore();
});
```

When focus stays on the item, as when a framework moves the elements around
it instead, the restore leaves focus alone and still fixes the tab stop. If
focus has moved somewhere else by the time `restore` runs, it stays there and
nothing changes.

The framework versions reuse `list`, `config` and `items` as above:

```tsx title="React"
import { flushSync } from 'react-dom';
import { captureFocus } from '@mixedrays/keyrove';

const moveDown = (id: string) => {
  const index = items.findIndex((item) => item.id === id);
  if (index < 0 || index === items.length - 1) return;

  const moved = [...items];
  moved.splice(index, 2, items[index + 1], items[index]);

  const restore = captureFocus(list.current, config);
  flushSync(() => setItems(moved));
  restore();
};
```

```ts title="Vue"
import { nextTick } from 'vue';
import { captureFocus } from '@mixedrays/keyrove';

const moveDown = async (id: string) => {
  const index = items.value.findIndex((item) => item.id === id);
  if (index < 0 || index === items.value.length - 1) return;

  const restore = captureFocus(list.value, config);
  items.value.splice(index, 2, items.value[index + 1], items.value[index]);
  await nextTick();
  restore();
};
```

```ts title="Svelte"
import { tick } from 'svelte';
import { captureFocus } from '@mixedrays/keyrove';

const moveDown = async (id: string) => {
  const index = items.findIndex((item) => item.id === id);
  if (index < 0 || index === items.length - 1) return;

  const restore = captureFocus(list, config);
  items.splice(index, 2, items[index + 1], items[index]);
  await tick();
  restore();
};
```

The timing is the same as after a removal: `flushSync` in React, or a ref
read from the `useLayoutEffect`; `await nextTick()` in Vue; `await tick()` in
Svelte.

With keyed items, the framework keeps each element and moves it, so the
restore finds the item it recorded. When the item is rendered again as a new
element, such as after a move to another list component, the restore looks
for an element with the old item's `id`. Without an `id`, pass `find`. It
receives the old item, and returns its new element:

```ts
restore((old) =>
  list.querySelector(`[data-id="${old.getAttribute('data-id')}"]`),
);
```

The [rearrangeable lists](/docs/examples/rearrangeable-lists) example moves
items within and between two lists.

### Let keyrove own the tab stop

Render a constant `tabindex="-1"` on the items, or none on native controls
such as buttons, and let `initRovingTabindex` and keyrove set the stop. A
framework writes an attribute again when its rendered value changes, so a
`tabindex` computed from state or the item's index overwrites the stop
keyrove set. With `tabIndex={index === 0 ? 0 : -1}`, for example, inserting a
row at the top gives it a stop while the row the user clicked keeps its own,
and the group has two.

### Where focus went

`keyRove` and `typeahead` [return](/docs/api#return-value)
`{ action, from, to }` for a key they handle. `to` is the element now focused,
so there is no need to query `:focus` after the call. It is `null` when focus
stayed where it was, such as at the end of a list or when typeahead's match
already has focus.

For state that should also follow clicks and `element.focus()`, such as the
active row, set it in the focus handler instead. `followFocus` returns the item
that now holds the stop, and it runs after keyboard moves too, since keyrove
moves focus with `element.focus()`. In the React version,
`onFocus={(e) => setActive(followFocus(e, config))}` keeps an `active` state on
the focused item. See
[focused, current and selected items](/docs/introduction#focused-current-and-selected-items)
for when a widget needs more than focus.

### Choosing the first stop

Pass `initial` when your code knows which item should start with the stop,
such as the one your app shows as selected:

```ts
initRovingTabindex(list, {
  ...config,
  initial: list.querySelector('.selected'),
});
```

`initial` overrides the current stop. Use it on first setup or when your app
changes the selection, and leave it out of the post-render call; otherwise
every render sends the stop back and the user loses their place.

This recipe covers focus movement only. Roles, labels and selection belong to
the widget; the [listbox](/docs/examples/listbox) adds them to these pieces.
