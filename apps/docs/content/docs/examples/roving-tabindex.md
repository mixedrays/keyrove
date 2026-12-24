---
# Live page: https://keyrove.pages.dev/docs/examples/roving-tabindex
title: Roving tabindex
description: Give a group one tab stop, initialize it after rendering, and keep it with keyboard, pointer and programmatic focus.
keywords:
  [roving tabindex, tab stop, tabindex, focus management, chat, message list]
group: Examples
order: 16
---

With the default bindings, <kbd class="kbd">Tab</kbd> visits every item with `tabindex="0"`. Roving
tabindex gives the group one tab stop; the navigation keys move between items.

- Put `data-keyrove-roving-tabindex` on every item, or pass
  `{ rovingTabindex: true }` for the group.
- Give one navigable item `tabindex="0"` and the rest `tabindex="-1"`.
  Choose the first item or the widget's selected item, excluding skipped and
  disabled items.
- On a move from a roving item, keyrove sets the previous item to `-1` and the
  destination to `0`.
- An arrow pressed while focus is on the group's root lands on the item holding
  the stop, where <kbd class="kbd">Tab</kbd> would. The next arrow moves on
  from it.
- Each nested root keeps its own stop. A move onto a nested root's item moves
  that root's stop to it and leaves the outer group's stop in place.

Arrow to an item, then <kbd class="kbd">Tab</kbd> away and <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> back. Focus returns to that item.

<div data-demo="roving" data-demo-label="status"></div>

## Setting the initial tab stop

`keyRove` does not initialize the group's tab stop. Set it in the markup or
call `initRovingTabindex` after rendering:

```ts
import { initRovingTabindex } from '@mixedrays/keyrove';

initRovingTabindex(list);
```

An existing navigable roving item with `tabindex="0"` keeps the stop. If there
are several, the first in DOM order wins. If there are none, the first roving
item that is neither skipped nor disabled gets `0`. If every roving item is
skipped or disabled, the first skipped one gets `0`, so <kbd class="kbd">Tab</kbd> still reaches
the group, and the arrows move nowhere from it until an item becomes
navigable. All other roving items get `-1`.

Call the helper after a render that may replace items. It preserves a valid
stop or repairs a missing one. Nested roots keep their own stops; initialize
each root separately.

Where the item that should start with the stop is known to your code but not
marked in the DOM, such as a tab list's active tab, name it in `initial`:

```ts
initRovingTabindex(tabs, {
  initial: tabs.querySelector('[aria-selected="true"]'),
});
```

A valid `initial` overrides the existing stop. Use it for first setup or an
intentional selection change, and omit it during routine render updates.
A null, skipped, disabled or non-roving item is ignored.

In a toolbar whose controls can be unavailable, such as an `aria-disabled`
_Undo_, pass `eligible`, a selector or a predicate, so the stop starts on a
control that works. Arrow keys still reach the others:

```ts
initRovingTabindex(toolbar, { eligible: ':not([aria-disabled="true"])' });
```

A stop on an item that isn't eligible moves to the first eligible item on the
next call, unless focus is in it. `initial` and the preferred item win over
`eligible`.

If no item has `tabindex="0"`, <kbd class="kbd">Tab</kbd> cannot enter through the items. Keep one
stop whenever the group has a roving item that isn't disabled.

## Focus that keyrove did not move

Attach `followFocus` to `focusin` to update the stop after a click, a call to
`element.focus()`, or <kbd class="kbd">Tab</kbd> entering a control inside an item:

```ts
import { followFocus, keyRove } from '@mixedrays/keyrove';

list.addEventListener('keydown', (e) => keyRove(e));
list.addEventListener('focusin', (e) => followFocus(e));
```

It reads the group the way `keyRove` does, so it leaves a nested group's stop
alone, never moves the stop to a skipped item, and takes the same options object
where the group is described in JavaScript. The
[listbox](/docs/examples/listbox) uses it for clicks.

The [complete roving setup](/docs/installation#complete-roving-setup) wires
initialization, navigation, focus tracking and typeahead to one
configuration object, in vanilla JavaScript and in
[React, Vue and Svelte](/docs/installation#in-react-vue-and-svelte).

## Returning to the selected item

By default the stop stays on the last focused item, so
<kbd class="kbd">Tab</kbd> back into the group lands there. That suits a
toolbar. In tabs, a radio group or a listbox, <kbd class="kbd">Tab</kbd> should
land on the selected item instead, whichever item had focus last. Name that
item with the `preferred` option, a selector or a predicate, and attach
`followFocus` to `focusout` as well:

```ts
import { followFocus, keyRove } from '@mixedrays/keyrove';

const config = { rovingTabindex: true, preferred: '[aria-selected="true"]' };

tabs.addEventListener('keydown', (e) => keyRove(e, config));
tabs.addEventListener('focusin', (e) => followFocus(e, config));
tabs.addEventListener('focusout', (e) => followFocus(e, config));
```

Each time focus leaves the group, the stop returns to the first navigable
roving item that matches. keyrove reads no selection state itself: the
selector names it, such as `':has(:checked)'` for a radio group. Where no
selector fits, put `data-keyrove-preferred` on the item and move it with the
selection.

- Arrowing inside the group still moves the stop with focus, so
  <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> leaves from where you
  are. Only leaving the group returns it.
- Several matches, as in a multi-select listbox, give the first in the item
  sequence. Skipped, disabled and non-roving matches are passed over.
- With no match, such as a radio group with nothing checked, the stop stays
  where it was. Make the predicate match the first item if it should go there.
- A nested root returns its own stop to its own preferred item when focus
  leaves it. Focus moving into a nested root inside the group leaves the outer
  stop alone.
- Focus never moves on `focusout`, and the window losing focus doesn't count
  as leaving.

In React, pass `onBlur` to the same call: it is built on `focusout`.
`initRovingTabindex` reads the same option, giving the preferred item the stop
after `initial` while focus is outside the group. The
[listbox](/docs/examples/listbox) and [tabs](/docs/examples/tabs) examples
return to the selected item this way.

## Starting at the newest message

A new group's stop goes to its first item, which in a chat is the oldest
message. Pass `preferred: ':last-child'` to keep the stop on the newest one
whenever focus is outside the list.

- <kbd class="kbd">Tab</kbd> into the list, or
  <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd> from the field below
  it, lands on the newest message. <kbd class="kbd">↑</kbd> moves to older ones.
- Leave from an older message and come back: focus is on the newest again.
- Send a message, then <kbd class="kbd">Shift</kbd>+<kbd class="kbd">Tab</kbd>
  to it.

<div data-demo="messages" data-demo-label="release chat"></div>

```ts
import { followFocus, initRovingTabindex, keyRove } from '@mixedrays/keyrove';

const messages = document.querySelector<HTMLElement>('#messages')!;
const reply = document.querySelector<HTMLFormElement>('#reply')!;
const field = reply.querySelector('input')!;

const config = {
  items: 'li',
  rovingTabindex: true,
  preferred: ':last-child',
};

messages.addEventListener('keydown', (e) => keyRove(e, config));
messages.addEventListener('focusin', (e) => followFocus(e, config));
messages.addEventListener('focusout', (e) => followFocus(e, config));
initRovingTabindex(messages, config);

const addMessage = (author: string, text: string) => {
  const message = document.createElement('li');
  const name = document.createElement('strong');
  name.textContent = author;
  message.append(name, ` ${text}`);
  messages.append(message);
  initRovingTabindex(messages, config);
};

reply.addEventListener('submit', (e) => {
  e.preventDefault();
  field.focus();

  const text = field.value.trim();
  if (!text) return;

  addMessage('You', text);
  field.value = '';
});
```

Call `initRovingTabindex` after adding a message, whoever sent it:

- With focus outside the list, the stop moves to the new message.
- With focus on a message, focus and the stop stay there, so a reader isn't
  pulled away. The stop goes to the newest message when focus leaves.

If the list itself can take focus, an arrow pressed there lands on the newest
message too, since that is where the stop is.

The widget supplies the messages, sending and announcing them. Here
[`role="log"`](https://www.w3.org/TR/wai-aria-1.2/#log) around the list marks it
as a live region for messages added in order. Focus goes back to the field after
a press on _Send_, since
[Safari doesn't focus a clicked button](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button#clicking_and_focus).

## Choosing between the two

Choose the tab order that fits the widget:

|                            | Plain tab stops             | Roving tabindex                            |
| -------------------------- | --------------------------- | ------------------------------------------ |
| <kbd class="kbd">Tab</kbd> | Steps through every item    | Steps past the whole group                 |
| Bound keys                 | Move between items          | Move between items                         |
| Cost to the page           | One stop per item           | One stop per group                         |
| Setup                      | `tabindex="0"` on each item | One `0`, the rest `-1`, plus the attribute |

Use plain tab stops when each item should be a separate destination in the
page's tab order. Use roving tabindex for a composite control such as a
[listbox](/docs/examples/listbox), [tree](/docs/examples/tree-view), grid or
[tab list](/docs/examples/tabs). See the
[ARIA keyboard practices](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/)
for widget-specific guidance. With roving tabindex,
[<kbd class="kbd">Tab</kbd> can leave a nested group](/docs/examples/nested-roots#getting-back-out)
without an extra exit handler.
