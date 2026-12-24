---
# Live page: https://keyrove.pages.dev/docs/examples/typeahead
title: Typeahead
description: Add typeahead to a list or menu so typing a label focuses its item, with prefix matching, repeated-character cycling and accent handling.
keywords: [typeahead, type to select, prefix matching, accented labels]
titleTag: Type-to-focus typeahead for lists — keyrove
group: List and grid examples
order: 13.5
---

Create a typeahead handler to focus items by typing their labels. In this
list, <kbd class="kbd">S</kbd> focuses _Spanish_ and <kbd class="kbd">W</kbd> immediately after it focuses _Swedish_.
After a 500 ms pause, the next character starts a new prefix.

<div data-demo="typeahead" data-demo-class="-m-1 max-h-60 overflow-y-auto p-1" data-demo-label="languages"></div>

```ts
import { createTypeahead, keyRove } from '@mixedrays/keyrove';

const typeahead = createTypeahead();

const languages = document.querySelector<HTMLElement>('#languages')!;
languages.addEventListener('keydown', (e) => keyRove(e) || typeahead(e));
```

Call `keyRove` first so navigation bindings take precedence. It returns `null`
for an unhandled key, letting `typeahead` process it. For example, a `KeyJ`
navigation binding moves focus instead of adding <kbd class="kbd">J</kbd> to the prefix.

## Why a factory

The returned handler stores the prefix and the time of the last character.
Create it once per listener, outside the keydown callback. Set `resetMs` to
change the pause that clears the prefix:

```ts
const typeahead = createTypeahead({ resetMs: 800 });
```

To change an option later, pass it on the call, as in
`typeahead(e, { onMove })`; see [options per call](/docs/api#options-per-call).

## Cycling repeated characters

By default, pressing <kbd class="kbd">S</kbd> twice looks for a label starting with `ss`. A menu
can instead cycle through the items sharing one initial character, the way a
native `<select>` does:

```ts
const typeahead = createTypeahead({ matchMode: 'cycle' });
```

Repeated <kbd class="kbd">S</kbd> presses then alternate between _Spanish_ and _Swedish_, and
<kbd class="kbd">S</kbd> <kbd class="kbd">W</kbd> still matches _Swedish_. A label that opens with a doubled letter
can no longer be found by typing both; see [cycle mode](/docs/api#cycle-mode).

## What counts as typing

Navigation keys match the physical key, `e.code`. Typeahead reads `e.key`, the
character the press produced in the user's layout, so "ł" on a Polish layout
reaches _Łódź_.

- Presses with <kbd class="kbd">Ctrl</kbd>, <kbd class="kbd">Alt</kbd> or <kbd class="kbd">Meta</kbd> held, and presses inside an
  [editable target](/docs/examples/editable-targets), are not typing.
- A space counts only once a prefix has started, so the spacebar keeps
  scrolling the page and activating buttons, while "do n" still reaches
  _Do not disturb_ below.
- [Skipped and disabled items](/docs/examples/skipped-items) are never matched.

The [API reference](/docs/api#createtypeahead-options) has the exact rules.

## When the text is not the label

The label is the item's text, trimmed and with runs of whitespace collapsed.
When the text starts with something nobody types, an emoji, an icon's fallback
text, a code, `data-keyrove-typeahead` names the label instead:

<div data-demo="labels" data-demo-label="presence"></div>

<kbd class="kbd">A</kbd> is _Available_, <kbd class="kbd">A</kbd>
<kbd class="kbd">W</kbd> is _Away_, <kbd class="kbd">D</kbd> is
_Do not disturb_. The attribute is the whole label rather than a prefix added
to the text, and an empty one falls back to the text, so a template can set it
conditionally.

## Accented labels

Accents are ignored on both sides: <kbd class="kbd">E</kbd> reaches _Émilie_, and on a keyboard
that can type it, <kbd class="kbd">É</kbd> reaches a plain _Emilie_ too. A letter that is not a
base letter plus a mark, such as _ø_, _ł_ or _ß_, is matched as itself.

Where an accent is what tells two items apart, turn the folding off:

```ts
const typeahead = createTypeahead({ foldDiacritics: false });
```

## What it reports

Like `keyRove`, the handler returns `null` for a key it left alone and a move
for one it consumed, with `to: null` when focus stayed where it was. Type "swez"
quickly to see each result in the readout:

- <kbd class="kbd">S</kbd> and <kbd class="kbd">W</kbd> are indigo: focus moves to _Spanish_, then _Swedish_.
- <kbd class="kbd">E</kbd> is amber, _typeahead · moved nothing_: "swe" still matches the focused item, so `to` is `null`.
- <kbd class="kbd">Z</kbd> is gray, _left to the browser_: "swez" matches nothing, so the handler returns `null`.
- <kbd class="kbd">Space</kbd> right after is amber, _typeahead · moved nothing_: a space is consumed once a prefix has started, so a mistyped label never scrolls the page.

The unmatched character stays in the prefix. Pause for 500 ms to start again.

Both handlers can feed one follow-focus callback, a preview pane for one:

```ts
const onMove = ({ to }: { to: Element }) => showPreview(to);

const typeahead = createTypeahead({ onMove });

list.addEventListener('keydown', (e) => keyRove(e, { onMove }) || typeahead(e));
```

The roving tab stop moves with the match, as it does for an arrow move.

## Several groups, one handler

The prefix clears when typing moves to another root, so one handler can serve
[several groups under one listener](/docs/installation#several-groups-one-listener).
