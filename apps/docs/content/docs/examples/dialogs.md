---
# Live page: https://keyrove.pages.dev/docs/examples/dialogs
title: Dialogs and overlays
description: Put a keyboard-navigable group in a modal dialog with showModal(), or in an overlay with inert, and return focus when it closes.
keywords: [modal dialog, showModal, inert, overlay, focus trap, return focus]
titleTag: Keyboard navigation in modal dialogs and overlays — keyrove
group: Focus examples
order: 19.7
---

Open a modal `<dialog>` with
[`showModal()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal)
and let the browser handle the modal part. Inside it, a keyrove group works as
it does anywhere else: mark the items and pass `keydown` events to `keyRove`.

- <kbd class="kbd">Enter</kbd> on _Move to…_ opens the dialog, with focus on
  _Inbox_.
- <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> move between folders,
  and <kbd class="kbd">Tab</kbd> goes from the folders to _Cancel_.
- <kbd class="kbd">Enter</kbd> picks a folder and closes the dialog.
  <kbd class="kbd">Escape</kbd> and _Cancel_ close it too. Focus returns to
  _Move to…_.

<div data-demo="dialog" data-demo-label="move dialog"></div>

```ts
import { followFocus, keyRove } from '@mixedrays/keyrove';

const open = document.querySelector<HTMLElement>('#move-open')!;
const dialog = document.querySelector<HTMLDialogElement>('#move')!;
const cancel = document.querySelector<HTMLElement>('#move-cancel')!;

dialog.addEventListener('keydown', (e) => keyRove(e));
dialog.addEventListener('focusin', (e) => followFocus(e));

open.addEventListener('click', () => dialog.showModal());
cancel.addEventListener('click', () => dialog.close());
```

The folders are submit buttons in a `method="dialog"` form, so picking one
closes the dialog. The form's `submit` event names the folder in
`e.submitter`.

## What showModal() does

- **On opening,** it moves focus into the dialog and makes the rest of the page
  inert: <kbd class="kbd">Tab</kbd>, clicks and assistive technology can't
  reach it.
- **On <kbd class="kbd">Escape</kbd>,** it closes the dialog.
- **On closing,** by <kbd class="kbd">Escape</kbd>, `close()` or the form, it
  returns focus to the element that had it before the dialog opened.

Safari doesn't focus a button when it is clicked, so there the dialog has no
button to return focus to. Call `open.focus()` before `showModal()` to return
to the button however it was pressed.

<kbd class="kbd">Tab</kbd> from the last element goes on to the browser's own
controls. The
[APG dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
asks for <kbd class="kbd">Tab</kbd> to wrap inside the dialog instead. Where
you want that, add
[Tab redirects that return to the group's stop](/docs/examples/tab-redirects#a-roving-list-in-the-loop).

## A group inside the dialog

The roving folders are one tab stop, as in
[roving tabindex](/docs/examples/roving-tabindex). The arrows move between
folders and stop at the first and last. From _Cancel_, an arrow goes to the
folder holding the stop.

`showModal()` focuses the element with `autofocus`. Without one, the browser
picks the first element it can focus, which may not be the item holding the
stop: Safari also counts items with `tabindex="-1"`. Put `autofocus` on the
item that should have focus first, and give it the tab stop.

In the demo, `autofocus` stays on _Inbox_, so every opening starts there, and
`followFocus` moves the stop back to it. To reopen on the folder the user left,
move `autofocus` to the stop before opening. Replace the `open` listener above
with this one:

```ts
import { initRovingTabindex } from '@mixedrays/keyrove';

const folders = document.querySelector<HTMLElement>('#folders')!;

open.addEventListener('click', () => {
  const stop = initRovingTabindex(folders);

  for (const folder of folders.querySelectorAll('button')) {
    folder.autofocus = folder === stop;
  }

  dialog.showModal();
});
```

`initRovingTabindex` returns the item holding the stop, and gives the group one
when folders rendered from data have no `tabindex` yet.

If folders are removed or rendered again while the dialog is open, wrap the
change in [`captureFocus`](/docs/api#capturefocus-root-options) to keep focus
in the list.

## Overlays without a dialog element

For a drawer, a sheet or a full-screen menu that isn't a `<dialog>`, set
[`inert`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert)
on everything beside it while it is open. The overlay sits outside the inert
element, since `inert` covers everything inside:

```html
<div id="page">
  <button id="menu-open">Menu</button>
  <main>…</main>
</div>
<div id="menu" role="dialog" aria-modal="true" aria-label="Menu" hidden>
  <a href="/projects" data-keyrove-item>Projects</a>
  <a href="/reports" data-keyrove-item>Reports</a>
  <a href="/settings" data-keyrove-item>Settings</a>
  <button id="menu-close">Close</button>
</div>
```

```ts
import { keyRove, matchesCombo } from '@mixedrays/keyrove';

const page = document.querySelector<HTMLElement>('#page')!;
const menu = document.querySelector<HTMLElement>('#menu')!;
const openMenu = document.querySelector<HTMLElement>('#menu-open')!;
const closeMenu = document.querySelector<HTMLElement>('#menu-close')!;

const setOpen = (isOpen: boolean) => {
  menu.hidden = !isOpen;
  page.inert = isOpen;

  if (isOpen) menu.querySelector('a')?.focus();
  else openMenu.focus();
};

openMenu.addEventListener('click', () => setOpen(true));
closeMenu.addEventListener('click', () => setOpen(false));

menu.addEventListener('keydown', (e) => keyRove(e));

document.addEventListener('keydown', (e) => {
  if (menu.hidden || e.defaultPrevented) return;
  if (matchesCombo(e, 'Escape')) setOpen(false);
});
```

`inert` blocks <kbd class="kbd">Tab</kbd>, clicks and assistive technology, as
`showModal()` does. The rest is your code's job: moving focus in, closing on
<kbd class="kbd">Escape</kbd> and returning focus. Listen for
<kbd class="kbd">Escape</kbd> on the document, since a click on the overlay's
background can leave focus on `<body>`. A press another handler consumed is
left alone.

On closing, remove `inert` before you focus the button. An inert element
refuses focus, so `openMenu.focus()` would do nothing until then.

`inert` changes nothing on screen. Dim or cover the page yourself.

## Why keyrove has no focus trap

A focus trap has to know the first and last elements
<kbd class="kbd">Tab</kbd> reaches, and browsers disagree on them. Safari's
default <kbd class="kbd">Tab</kbd> passes over buttons and links, while Chrome
and Firefox also stop on scroll containers with no `tabindex`. `showModal()`
and `inert` leave that order to the browser, and they block clicks and
assistive technology as well.

keyrove moves focus and leaves `inert`, `aria-modal` and roles to you. To keep
<kbd class="kbd">Tab</kbd> inside one part of a page that stays usable, name
the ends yourself with [Tab redirects](/docs/examples/tab-redirects).
