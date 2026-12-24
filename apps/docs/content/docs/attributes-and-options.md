---
# Live page: https://keyrove.pages.dev/docs/attributes-and-options
title: Attributes and options
description: Configure keyboard navigation with data-keyrove-* attributes, JavaScript options or both, including how options fall back and where the two differ.
keywords:
  [
    data attributes,
    javascript options,
    configuration,
    component library,
    item selector,
  ]
titleTag: Two ways to configure keyboard navigation — keyrove
group: Guide
order: 3
---

Configure a group with `data-keyrove-*` attributes, JavaScript options, or both.
Options override attributes one setting at a time. Some options have different
names or scope; see the [differences below](#configuration-differences).

The same list both ways, navigated identically:

```html title="Attributes"
<ul id="menu" data-keyrove-loop>
  <li data-keyrove-item tabindex="0">Inbox</li>
  <li data-keyrove-item tabindex="0">Drafts</li>
</ul>
```

```ts title="Options"
// <ul id="menu"><li tabindex="0">Inbox</li>…</ul>
menu.addEventListener('keydown', (e) =>
  keyRove(e, { items: 'li', loop: true }),
);
```

Choose based on [where you configure the group](#which-to-reach-for).

## They fall back field by field

`keyRove` reads the current settings on every keypress. An omitted option
falls back to its attribute, then to the default:

```ts
keyRove(e); // attributes and defaults
keyRove(e, { loop: true }); // override looping only
keyRove(e, { items: '[role="menuitem"]' }); // override item lookup only
```

`keys` falls back per action. With `{ keys: { next: 'KeyJ' } }`, <kbd class="kbd">J</kbd> moves to
the next item; every other action keeps its attribute or default binding.
An empty, blank or comma-only binding also falls back. Use `'none'` to disable
an action's key.

### Configuration differences

| Setting         | Attributes                                                                                                                         | Options                                                                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Items           | `data-keyrove-item` marks each item.                                                                                               | `items` replaces that lookup with a selector or function that returns the items.                                                                           |
| Roots           | `data-keyrove-root` marks each root.                                                                                               | `root` replaces that test with a selector for finding the nearest root. It is not a root element or boolean.                                               |
| Roving tabindex | `data-keyrove-roving-tabindex` enables roving on individual items.                                                                 | `rovingTabindex` is one boolean for the group; `false` overrides item attributes.                                                                          |
| Skipping        | `data-keyrove-skip` marks each skipped item.                                                                                       | `skip` replaces that test with a selector or predicate. Disabled items are always excluded from navigation.                                                |
| Preferred item  | `data-keyrove-preferred` marks the item the roving stop returns to; move it with the selection.                                    | `preferred` replaces that test with a selector or predicate, such as `'[aria-selected="true"]'`, so the selection's own markup decides.                    |
| Move bindings   | Each `data-keyrove-*-key` sets one action's binding.                                                                               | `keys` overrides bindings per action; omitted or empty entries fall back.                                                                                  |
| Focus shortcuts | `data-keyrove-focus-key` is scanned under the listener. Skipped and disabled targets are excluded.                                 | `focusKeys` replaces the whole scan, including when it is `{}`. Explicit targets bypass skip checks, but disabled targets remain excluded.                 |
| Tab redirects   | `data-keyrove-tab-next` and `data-keyrove-tab-prev` are selectors, read from the focused element, then from a roving group's root. | `tabNext` and `tabPrev` are functions of the focused element, returning an element, a selector or `null`. Each replaces its attribute read, root included. |
| Typeahead label | `data-keyrove-typeahead` sets one item's label.                                                                                    | `label`, a `createTypeahead` option, is a function over every item. An empty result falls back to the attribute, then the item's text.                     |

`from` and `focus`, options of `keyRove` and `rove`, have no attributes: they
describe one call, not the group. See [`from` and `focus`](/docs/api#from-and-focus).

For example, these two options have different replacement rules:

```ts
keyRove(e, { keys: { next: 'KeyJ' } }); // other actions still fall back
keyRove(e, { focusKeys: { 'ctrl+KeyE': '#editor' } }); // no attribute scan
```

Roving tabindex also differs in scope. The attribute enrolls one item at a
time, so mark every item that shares the tab stop. The option applies to the
whole group:

```html title="Attributes"
<ul id="menu">
  <li data-keyrove-item data-keyrove-roving-tabindex tabindex="0">Inbox</li>
  <li data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">Drafts</li>
</ul>
```

```ts title="Options"
// <ul id="menu"><li tabindex="0">Inbox</li><li tabindex="-1">Drafts</li></ul>
// Every item shares the stop, whatever its roving attribute says.
menu.addEventListener('keydown', (e) =>
  keyRove(e, { items: 'li', rovingTabindex: true }),
);
```

Either way, [set an initial tab stop](/docs/examples/roving-tabindex#setting-the-initial-tab-stop).

The [API reference](/docs/api#options) lists every option and its fallback.

## Which to reach for

**Use attributes when you write the HTML.** Keep each group's settings beside
its items. One delegated listener can serve [several groups](/docs/installation#several-groups-one-listener)
or [nested roots](/docs/examples/nested-roots).

Use the [attribute builders](/docs/api#attribute-builders) to type-check those
settings in templates. A root configuration can also be passed directly to
`keyRove` without renaming its fields:

```tsx
import { itemAttributes, keyRove, rootAttributes } from '@mixedrays/keyrove';
import type { RootAttributeOptions } from '@mixedrays/keyrove';

const config = {
  loop: true,
  keys: { next: 'KeyJ', prev: 'KeyK' },
} satisfies RootAttributeOptions;

// Settings in markup; the handler reads them on each keypress.
<ul {...rootAttributes(config)} onKeyDown={keyRove}>
  <li {...itemAttributes()} tabIndex={0}>
    Inbox
  </li>
  <li {...itemAttributes()} tabIndex={0}>
    Drafts
  </li>
</ul>;

// The same settings can instead be supplied as options: keyRove(e, config).
```

`rootAttributes` always marks the root, and takes `cols`, `loop`, `orientation`,
`pageLength`, `extend`, `fieldEdges` and `keys`. `itemAttributes` always marks
the item; its `skip`, `preferred`, `rovingTabindex`, `focusKey`, `typeahead`,
`tabNext` and `tabPrev` fields describe that item. The builders emit explicit
`"false"` values and omit `undefined` fields.

**Use options when you cannot change the HTML**, as with a component library or
CMS. This menu has no `data-keyrove-*` attributes; its options select items by
their existing role:

<div data-demo="menu" data-demo-label="share menu"></div>

```ts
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

The markup supplies the roles, an initial tab stop and the `disabled` attribute
on _Export as PDF_. See [menu button](/docs/examples/menu-button) for a menu that
opens and closes.

**Use options for computed settings.** Build the options object in the handler
to supply a current value on each keypress:

```ts
el.addEventListener('keydown', (e) =>
  keyRove(e, { items: '.cell', cols: columnsNow() }),
);
```

For a CSS grid or a wrapping layout, `data-keyrove-cols="auto"` or
`{ cols: 'auto' }` reads the column count from the layout; see
[responsive grid](/docs/examples/responsive-grid).

## Items, by selector or by hand

`items` takes a selector, run inside the group's root on each keypress, or a
function returning the elements:

```ts
keyRove(e, { items: '[role="menuitem"]' });
keyRove(e, { items: (root) => [...root.querySelectorAll('.row')].reverse() });
```

Either way the elements are the group's sequence in the order given. A `skip`
test passes items over while keeping them in the sequence, so a skipped grid
cell holds its column:

```ts
keyRove(e, { items: '.cell', skip: '.cell-empty', cols: 4 });
```

## One object, both handlers

`createTypeahead` shares four group options with `keyRove`: `items`, `root`,
`skip` and `rovingTabindex`. Pass the same configuration to both handlers so
they use the same item and skip rules. In the menu above, typing
<kbd class="kbd">P</kbd> reaches _Post to Slack_ through the selector the arrows
use.

Typeahead uses labels to find items. It has its own `label` option and ignores
movement settings such as keys, columns and looping. Create the handler once
per listener. If its options change, pass the current ones on each call, as in
`typeahead(e, config)`: they
[override the creation ones](/docs/api#options-per-call) and keep the typed
prefix. Item queries and attribute fallbacks read the current DOM.

[`initRovingTabindex`](/docs/api#initrovingtabindex-root-options),
[`followFocus`](/docs/api#followfocus-event-options) and
[`captureFocus`](/docs/api#capturefocus-root-options) share the same four
group options, and the first two read `preferred` as well. Use them to
initialize the tab stop, keep it with focus and restore it after a removal.

[`rove`](/docs/api#rove-element-action-options) accepts the same options as
`keyRove` and ignores `keys`, `focusKeys`, `tabNext`, `tabPrev`, `extend` and
`fieldEdges`. Pass the same configuration to move from code: `rove(el, 'next', config)`.
