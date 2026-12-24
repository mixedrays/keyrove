---
# Live page: https://keyrove.pages.dev/docs/testing
title: Testing
description: Test keyboard navigation with user-event, fireEvent or a real browser, and see what jsdom can't show.
keywords: [testing, jsdom, user-event, fireEvent, jest, vitest, playwright]
titleTag: Testing keyboard navigation — keyrove
group: Guide
order: 3.4
---

Focus an item, press a key, and check which element has focus. keyrove needs no
mock and no setup of its own:

```ts
import userEvent from '@testing-library/user-event';
import { keyRove } from '@mixedrays/keyrove';
import { expect, test } from 'vitest';

test('ArrowDown moves to the next folder', async () => {
  document.body.innerHTML = `
    <ul id="folders">
      <li id="inbox" data-keyrove-item tabindex="0">Inbox</li>
      <li id="drafts" data-keyrove-item tabindex="0">Drafts</li>
    </ul>`;

  const folders = document.querySelector<HTMLElement>('#folders')!;
  folders.addEventListener('keydown', (e) => keyRove(e));

  document.querySelector<HTMLElement>('#inbox')!.focus();
  await userEvent.keyboard('{ArrowDown}');

  expect(document.activeElement?.id).toBe('drafts');
});
```

Render your own component in place of the markup and the listener. Keep it
attached to the document, since an element outside the document can't take focus.

## Send the key's code

Bindings match `e.code`, the physical key, and typeahead reads `e.key`, the
character. user-event, Playwright and real browsers set both. `fireEvent` sends
only the fields you pass, so name the `code`:

```ts
fireEvent.keyDown(item, { code: 'ArrowDown' });
```

With `{ key: 'ArrowDown' }` alone, `keyRove` returns `null` and focus stays. An
event you build yourself also needs `bubbles: true` to reach the listener, and
`cancelable: true` for `preventDefault()` to have an effect.

## What to check

- **The move.** `document.activeElement` is the item you expect, and `onMove`
  ran once.
- **The ends.** The last item keeps focus, or the first one takes it in a
  [looping list](/docs/examples/looping-lists).
- **Keys left alone.** `fireEvent.keyDown` returns `false` for a key keyrove
  consumed, and `true` for one it left to the browser.
- **One tab stop.** In a [roving group](/docs/examples/roving-tabindex),
  `userEvent.tab()` enters once and leaves on the next press, and one item has
  `tabindex="0"`. Check it again after a render that adds or removes items.
- **Text fields.** Arrows pressed in a field inside the group
  [stay in the field](/docs/examples/editable-targets).

## What jsdom can't show

jsdom has no layout, so test these in a real browser, with Playwright or
Vitest's browser mode:

- **`cols: 'auto'`** counts one column, and the group moves as a list. Where the
  layout isn't what you're testing, pass a number.
- **Hidden items** take focus. A browser refuses, and the move passes over them.
  With [`focus: false`](/docs/api#from-and-focus), a hidden item is reported as
  the destination too.

## Typeahead

The typed prefix clears after 500 ms, or your `resetMs`. The handler compares
the clock on each press and sets no timer, so with fake timers that also replace
`Date`, advance by more than `resetMs` to start a new prefix. Create a new
handler for each test, or one test's prefix can carry into the next.

## Jest

The package is ESM-only, and Jest doesn't transform `node_modules` by default,
so the import fails with "Must use import to load ES Module". Let your Jest
transform include keyrove:

```js title="jest.config.js"
module.exports = {
  testEnvironment: 'jsdom',
  transformIgnorePatterns: [
    '/node_modules/(?!(\\.pnpm/)?@mixedrays[+/]keyrove)',
  ],
};
```

The pattern matches npm, Yarn and pnpm folder layouts. The transform itself has
to turn ES modules into CommonJS, as Babel's `@babel/preset-env` does.

If a test fails and the reason isn't clear, see
[troubleshooting](/docs/troubleshooting).
