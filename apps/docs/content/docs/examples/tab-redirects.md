---
# Live page: https://keyrove.pages.dev/docs/examples/tab-redirects
title: Tab redirects
description: Name where Tab and Shift+Tab go from an element, to keep Tab inside a list or group, or to route it past what sits in between.
keywords: [tab order, tab loop, keep focus inside, focus trap, tab redirect]
titleTag: Redirect Tab and Shift+Tab from an element — keyrove
group: Examples
order: 19.5
---

Set `data-keyrove-tab-next` on an element to a selector for where
<kbd class="kbd">Tab</kbd> goes from it, and `data-keyrove-tab-prev` for
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>. `keyRove` reads them
from the focused element on each press.

## Keep Tab inside a list

Point `tab-next` on the last element at the first, and `tab-prev` on the
first at the last. <kbd class="kbd">Tab</kbd> then goes round the list instead
of leaving it.

<kbd class="kbd">Tab</kbd> through the assignees to the checkbox, then press
<kbd class="kbd">Tab</kbd> again: focus returns to _Ana Lima_.
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> from _Ana Lima_ goes
to the checkbox. Clear the checkbox with <kbd class="kbd">Space</kbd> and
<kbd class="kbd">Tab</kbd> leaves the list as usual.

<div data-demo="tab-loop" data-demo-label="assignees"></div>

```ts
import { keyRove } from '@mixedrays/keyrove';

const assignees = document.querySelector('#assignees');
const first = document.querySelector('#first-assignee');
const keepInside = document.querySelector('#keep-inside');

assignees.addEventListener('keydown', (e) => keyRove(e));

keepInside.addEventListener('change', () => {
  if (keepInside.checked) {
    first.setAttribute('data-keyrove-tab-prev', '#keep-inside');
    keepInside.setAttribute('data-keyrove-tab-next', '#first-assignee');
  } else {
    first.removeAttribute('data-keyrove-tab-prev');
    keepInside.removeAttribute('data-keyrove-tab-next');
  }
});
```

Taking the attributes off lets <kbd class="kbd">Tab</kbd> out again, and so
does a selector that matches nothing: keyrove then leaves the key to the
browser, so a typo never stops <kbd class="kbd">Tab</kbd>. The move reports
`action: 'tabNext'` or `'tabPrev'` to `onMove` and in the
[return value](/docs/api#return-value).

The attributes need no `data-keyrove-item` or root, and work from text fields
too, since <kbd class="kbd">Tab</kbd> edits no text there.

## What a redirect doesn't do

A redirect moves only <kbd class="kbd">Tab</kbd> and
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>, with no other
modifier held:

- A click or a `focus()` call can still take focus out of a loop. For a modal
  dialog, use
  [`showModal()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal),
  which makes the rest of the page inert.
- Safari's default <kbd class="kbd">Tab</kbd> reaches only fields, passing
  over buttons and links, so it never lands on a loop's last button to read
  its `tab-next`. Give the last field before that button a `tab-next` pointing
  at it as well.
- A press another handler already consumed is left alone, so a code editor
  that keeps <kbd class="kbd">Tab</kbd> calls `preventDefault()` first.

Each selector is resolved in the focused element's document or shadow root,
so `#id` works, and so do selectors local to a component. When it matches
several elements, the first one that takes focus gets it; a hidden, inert or
disabled match is passed over. When none takes focus, the key is consumed and
focus stays where it was.

## Keep Tab inside a group with a roving list in it

When the group holds a [roving](/docs/examples/roving-tabindex) list, point
the redirect at the list's current stop, `[tabindex="0"]`, so
<kbd class="kbd">Tab</kbd> returns to the item the user left:

```html
<div id="filters">
  <ul id="statuses" data-keyrove-root data-keyrove-tab-prev="#apply">
    <li data-keyrove-item data-keyrove-roving-tabindex tabindex="0">Open</li>
    <li data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">Closed</li>
    <li data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">Merged</li>
  </ul>
  <button id="apply" data-keyrove-tab-next='#statuses [tabindex="0"]'>
    Apply
  </button>
</div>
```

```ts
import { followFocus, keyRove } from '@mixedrays/keyrove';

const filters = document.querySelector('#filters');

filters.addEventListener('keydown', (e) => keyRove(e));
filters.addEventListener('focusin', (e) => followFocus(e));
```

A roving group is one tab stop whose position moves, so its `tab-prev` sits
on the root: from a roving item with no redirect of its own, keyrove reads
the root's. An item's own attribute takes precedence.

A target that is a roving item takes its group's stop, as an arrow move would
carry it. `followFocus` keeps the stop with clicks.

## Ends that change

When items are added, removed or filtered, the first and last elements
change, and the attributes move with them. Set them where you render the
items, as a ternary on the first and last, and point them at the ends with
selectors that follow the markup:

```tsx title="React"
import { keyRove } from '@mixedrays/keyrove';

type Tag = { id: string; label: string };

const first = '#tags > li:first-child > button';
const last = '#tags > li:last-child > button';

export const Tags = ({ tags }: { tags: Tag[] }) => (
  <ul id="tags" onKeyDown={keyRove}>
    {tags.map((tag, index) => (
      <li key={tag.id}>
        <button
          data-keyrove-tab-next={index === tags.length - 1 ? first : undefined}
          data-keyrove-tab-prev={index === 0 ? last : undefined}
        >
          {tag.label}
        </button>
      </li>
    ))}
  </ul>
);
```

```vue title="Vue"
<script setup lang="ts">
import { keyRove } from '@mixedrays/keyrove';

defineProps<{ tags: { id: string; label: string }[] }>();

const first = '#tags > li:first-child > button';
const last = '#tags > li:last-child > button';
</script>

<template>
  <ul id="tags" @keydown="keyRove">
    <li v-for="(tag, index) in tags" :key="tag.id">
      <button
        :data-keyrove-tab-next="index === tags.length - 1 ? first : undefined"
        :data-keyrove-tab-prev="index === 0 ? last : undefined"
      >
        {{ tag.label }}
      </button>
    </li>
  </ul>
</template>
```

```svelte title="Svelte"
<script lang="ts">
  import { keyRove } from '@mixedrays/keyrove';

  let { tags }: { tags: { id: string; label: string }[] } = $props();

  const first = '#tags > li:first-child > button';
  const last = '#tags > li:last-child > button';
</script>

<ul id="tags" onkeydown={keyRove}>
  {#each tags as tag, index (tag.id)}
    <li>
      <button
        data-keyrove-tab-next={index === tags.length - 1 ? first : undefined}
        data-keyrove-tab-prev={index === 0 ? last : undefined}
      >
        {tag.label}
      </button>
    </li>
  {/each}
</ul>
```

React, Vue and Svelte leave out an attribute whose value is `undefined`, so
only the ends carry one.

In plain JavaScript, mark the ends again after every render that may change
them, where a roving group calls
[`initRovingTabindex`](/docs/api#initrovingtabindex-root-options):

```ts
import {
  KEYROVE_ATTR_TAB_NEXT,
  KEYROVE_ATTR_TAB_PREV,
  keyRove,
} from '@mixedrays/keyrove';

const tags = document.querySelector('#tags');

const markEnds = () => {
  const buttons = tags.querySelectorAll('button');

  for (const button of buttons) {
    button.removeAttribute(KEYROVE_ATTR_TAB_NEXT);
    button.removeAttribute(KEYROVE_ATTR_TAB_PREV);
  }

  buttons[buttons.length - 1]?.setAttribute(
    KEYROVE_ATTR_TAB_NEXT,
    '#tags > li:first-child > button',
  );
  buttons[0]?.setAttribute(
    KEYROVE_ATTR_TAB_PREV,
    '#tags > li:last-child > button',
  );
};

tags.addEventListener('keydown', (e) => keyRove(e));

renderTags(tags);
markEnds();
```

`renderTags` stands for your own rendering code.

## Route Tab elsewhere

A redirect can skip what sits between two elements. From a search field,
<kbd class="kbd">Tab</kbd> can go straight to the first result, past the
filters beside it:

```html
<div id="search-page">
  <input id="search" type="search" data-keyrove-tab-next="#results a" />
  <aside>…filters…</aside>
  <ul id="results">
    <li><a href="/issues/42">Crash on start</a></li>
    <li><a href="/issues/57">Slow search</a></li>
  </ul>
</div>
```

`#results a` matches every result, and the first takes focus. With no
results, it matches nothing, and <kbd class="kbd">Tab</kbd> goes on to the
filters as usual.

The same goes for the end of a form section. Here
<kbd class="kbd">Tab</kbd> from the password goes to _Sign in_, past the reset
link:

```html
<form id="sign-in">
  <input type="email" name="email" />
  <input type="password" name="password" data-keyrove-tab-next="#submit" />
  <a href="/reset">Forgot your password?</a>
  <button id="submit">Sign in</button>
</form>
```

```ts
document
  .querySelector('#sign-in')
  .addEventListener('keydown', (e) => keyRove(e));
```

<kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> still follows the
browser's order unless the target names a `tab-prev` too.

## Lock while editing

A panel that edits in place can keep <kbd class="kbd">Tab</kbd> inside while
it is open. Put the redirects on when editing starts and move focus in; take
them off when it ends, then return focus to the button that opened it:

```html
<button id="edit-address">Edit address</button>
<fieldset id="address">
  <input id="street" name="street" />
  <input id="city" name="city" />
  <button id="save">Save</button>
</fieldset>
```

```ts
import { keyRove, matchesCombo } from '@mixedrays/keyrove';

const edit = document.querySelector('#edit-address');
const address = document.querySelector('#address');
const street = document.querySelector('#street');
const save = document.querySelector('#save');

const setEditing = (editing: boolean) => {
  if (editing) {
    street.setAttribute('data-keyrove-tab-prev', '#save');
    save.setAttribute('data-keyrove-tab-next', '#street');
    street.focus();
  } else {
    street.removeAttribute('data-keyrove-tab-prev');
    save.removeAttribute('data-keyrove-tab-next');
    edit.focus();
  }
};

edit.addEventListener('click', () => setEditing(true));
save.addEventListener('click', () => setEditing(false));

address.addEventListener('keydown', (e) => {
  if (keyRove(e)) return;
  if (matchesCombo(e, 'Escape')) setEditing(false);
});
```

<kbd class="kbd">Escape</kbd> is the panel's own key, so it runs only when
`keyRove` leaves the press alone. A click outside the panel still moves focus
there; the redirects hold only <kbd class="kbd">Tab</kbd>.

## The options form

Where the settings stay out of the markup, pass `tabNext` and `tabPrev` to
`keyRove`. Each is a function of the focused element, returning an element, a
selector, or `null` to leave the key to the browser:

```ts
import { keyRove } from '@mixedrays/keyrove';

let editing = false;

address.addEventListener('keydown', (e) =>
  keyRove(e, {
    tabNext: (focused) => (editing && focused === save ? street : null),
    tabPrev: (focused) => (editing && focused === street ? save : null),
  }),
);
```

`address`, `street` and `save` are the elements from the previous section,
and `setEditing` sets `editing` in place of the attributes.
Each option replaces the attribute read for its direction, on the focused
element and on a roving group's root alike; the other direction keeps its
attribute. The [API reference](/docs/api#tab-redirects) has the exact rules.
