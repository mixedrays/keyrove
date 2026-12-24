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

The build targets Chrome and Edge 111, Firefox 114 and Safari 16.4, or newer. To
support older browsers, have your bundler transpile the package.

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
[roving tabindex](/docs/examples/roving-tabindex); [roving setup](/docs/roving-setup)
puts every piece together.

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
[React version of the roving setup](/docs/roving-setup#in-react-vue-and-svelte). For a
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

A group with one tab stop also needs an initial stop and focus tracking. The
[roving setup](/docs/roving-setup) guide wires them together, and covers:

- <span id="in-react-vue-and-svelte"></span>[a component in React, Vue and Svelte](/docs/roving-setup#in-react-vue-and-svelte)
- <span id="after-rendering"></span>[repairing the stop after a render](/docs/roving-setup#after-rendering)
- <span id="choosing-the-first-stop"></span>[choosing the first stop](/docs/roving-setup#choosing-the-first-stop)
- <span id="let-keyrove-own-the-tab-stop"></span>[leaving `tabindex` to keyrove](/docs/roving-setup#let-keyrove-own-the-tab-stop)
- <span id="after-removing-the-focused-item"></span>[keeping focus after a removal](/docs/roving-setup#after-removing-the-focused-item)
- <span id="after-moving-the-focused-item"></span>[keeping focus on an item that moves](/docs/roving-setup#after-moving-the-focused-item)
- <span id="where-focus-went"></span>[finding out where focus went](/docs/roving-setup#where-focus-went)
