---
# Live page: https://keyrove.pages.dev/docs/examples/date-picker
title: Date picker
description: Build a calendar grid where the arrow keys cross from month to month, PageUp and PageDown turn the month, and only one day is a tab stop.
keywords: [date picker, calendar, date grid, month navigation, aria-selected]
titleTag: Accessible date picker with keyboard navigation — keyrove
group: Widget examples
order: 23.6
---

Render a month as a grid of seven columns and pass its keys to `keyRove`. When an
arrow finds no more days, the result has `to: null`, and the widget shows the
month that holds the next one. The widget supplies the ARIA roles, the dates and
selection.

- The arrows move by day and by week, on into the previous and next months.
- <kbd class="kbd">Home</kbd> and <kbd class="kbd">End</kbd> move to the ends of
  the week.
- <kbd class="kbd">PageUp</kbd> and <kbd class="kbd">PageDown</kbd> go to the same
  day of the previous and next months, or to the last day of a shorter one.
- <kbd class="kbd">Enter</kbd>, <kbd class="kbd">Space</kbd> or a click selects a
  day.

Today is underlined, and you can pick a date up to three months before or after it.

<div data-demo="date-picker" data-demo-label="invoice date"></div>

```ts
import {
  followFocus,
  type KeyRoveOptions,
  keyRove,
  matchesCombo,
} from '@mixedrays/keyrove';

const picker = document.querySelector<HTMLElement>('#invoice-date')!;
const heading = document.querySelector<HTMLElement>('#invoice-month')!;
const previous = document.querySelector<HTMLElement>('#previous-month')!;
const following = document.querySelector<HTMLElement>('#next-month')!;
const grid = document.querySelector<HTMLTableElement>('#invoice-days')!;

const config: KeyRoveOptions = {
  items: 'td',
  cols: 7,
  skip: ':not([data-date]), [aria-disabled="true"]',
  keys: { pageUp: 'none', pageDown: 'none' },
};

const DAYS: Record<string, number> = {
  next: 1,
  prev: -1,
  nextRow: 7,
  prevRow: -7,
};

const monthName = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const iso = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

const addDays = (date: string, days: number) => {
  const [year, month, day] = date.split('-').map(Number);
  return iso(year, month, day + days);
};

const addMonths = (date: string, months: number) => {
  const [year, month, day] = date.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return iso(year, month + months, Math.min(day, last));
};

const now = new Date();
const today = iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
const min = addMonths(today, -3);
const max = addMonths(today, 3);
let selected = '';

const monthOf = (date: string) => date.slice(0, 7);
const dayCell = (date: string) =>
  grid.querySelector<HTMLElement>(`[data-date="${date}"]`);
const current = () =>
  grid.querySelector<HTMLElement>('[tabindex="0"]')!.dataset.date!;

const render = (date: string) => {
  const month = monthOf(date);
  const end = addMonths(`${month}-01`, 1);
  let day = addDays(`${month}-01`, -new Date(`${month}-01`).getUTCDay());

  heading.textContent = monthName.format(new Date(date));
  previous.setAttribute('aria-disabled', String(month === monthOf(min)));
  following.setAttribute('aria-disabled', String(month === monthOf(max)));

  const body = grid.tBodies[0];
  body.replaceChildren();

  while (day < end) {
    const row = body.insertRow();

    for (let i = 0; i < 7; i++, day = addDays(day, 1)) {
      const cell = row.insertCell();
      if (monthOf(day) !== month) continue;

      cell.dataset.date = day;
      cell.textContent = String(Number(day.slice(8)));
      if (day === today) cell.setAttribute('aria-current', 'date');
      if (day === selected) cell.setAttribute('aria-selected', 'true');
      if (day < min || day > max) {
        cell.setAttribute('aria-disabled', 'true');
      } else {
        cell.dataset.keyroveRovingTabindex = '';
        cell.tabIndex = day === date ? 0 : -1;
      }
    }
  }
};

const goTo = (date: string) => {
  if (!dayCell(date)) render(date);
  dayCell(date)!.focus();
};

const inMonths = (months: number) => {
  const date = addMonths(current(), months);
  return date < min ? min : date > max ? max : date;
};

const select = (date: string) => {
  selected = date;
  grid.querySelector('[aria-selected]')?.removeAttribute('aria-selected');
  goTo(date);
  dayCell(date)!.setAttribute('aria-selected', 'true');
};

const turn = (button: Element, months: number) => {
  if (button.getAttribute('aria-disabled') === 'true') return;

  const date = inMonths(months);
  const hadFocus = grid.contains(document.activeElement);
  render(date);
  if (hadFocus) goTo(date);
};

grid.addEventListener('keydown', (e) => {
  const move = keyRove(e, config);

  if (move) {
    const days = DAYS[move.action];
    if (move.to || !days) return;

    const date = addDays(current(), days);
    if (date >= min && date <= max) goTo(date);
    return;
  }

  const back = matchesCombo(e, 'PageUp');

  if (back || matchesCombo(e, 'PageDown')) {
    e.preventDefault();
    goTo(inMonths(back ? -1 : 1));
  } else if (matchesCombo(e, 'Enter, Space')) {
    e.preventDefault();
    if (!e.repeat) select(current());
  }
});

grid.addEventListener('click', (e) => {
  const cell = (e.target as Element).closest<HTMLElement>(
    '[data-date]:not([aria-disabled])',
  );
  if (cell) select(cell.dataset.date!);
});

grid.addEventListener('focusin', (e) => followFocus(e, config));
picker.addEventListener('mousedown', (e) => e.preventDefault());
previous.addEventListener('click', () => turn(previous, -1));
following.addEventListener('click', () => turn(following, 1));

render(today);
```

## The pieces

- **The markup.** `role="grid"` on the table, named by the month, and a `<th>` for
  each weekday, whose `abbr` holds the full name, as in the
  [APG date picker example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).
  `aria-live` on the month announces it when it changes. keyrove writes none of
  these.
- **Whole weeks.** `render` adds an empty cell for each day of the first and last
  weeks that belongs to another month. `skip` passes over them, and each
  [keeps its place](/docs/examples/skipped-items), so
  <kbd class="kbd">↑</kbd> and <kbd class="kbd">↓</kbd> stay on one weekday.
  Without the empty cells at the end, <kbd class="kbd">↓</kbd> would land on the
  [last day of a short row](/docs/examples/grid#moves-in-a-grid).
- **One tab stop.** `render` gives the current day `tabindex="0"` and the others
  `-1`. keyrove moves the stop with the arrows, and `followFocus` with every
  other change of focus. Only days with `data-keyrove-roving-tabindex` take part, so
  the empty cells and the days that can't be picked never become focusable.
- **Three states.** Focus shows where the keys are. `aria-selected` marks the
  picked day and `aria-current="date"` marks today. Moving focus changes neither.
- **The mouse.** Preventing `mousedown` keeps focus on the day while the reader
  presses a month button. `turn` then puts it on the same day of the new month,
  and leaves focus on the button when the keyboard pressed it.

The arrows follow the text direction. In a right-to-left calendar
<kbd class="kbd">←</kbd> is the next day, and since `move.action` is still
`next`, the month changes the same way.

## Changing the month

A bound arrow is always handled inside the grid. When it finds no day to land on,
`keyRove` returns the move with [`to: null`](/docs/api#return-value). `DAYS` turns
its action into a number of days, and the date that many days away is the next
one, whatever month it is in. <kbd class="kbd">Home</kbd> and
<kbd class="kbd">End</kbd> also give `to: null` at the ends of a week, and `DAYS`
leaves them out.

`goTo` renders the month when the date isn't on the page, then focuses its cell.

The same result comes back when only skipped days lie ahead, such as those past
the last day that can be picked. Comparing the date with `min` and `max` tells the
two apart: past either, focus stays where it is.

<kbd class="kbd">PageUp</kbd> and <kbd class="kbd">PageDown</kbd> would move by
rows, so `keys` sets them to [`none`](/docs/examples/custom-keys) and the listener
handles them itself. To add the APG example's
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">PageUp</kbd> and
<kbd class="kbd">Shift</kbd>+<kbd class="kbd">PageDown</kbd>, which move by a year,
match `shift+PageUp` and `shift+PageDown` and pass `-12` and `12` to `inMonths`.

## Days that can't be picked

Days before `min` or after `max` are `aria-disabled`. `skip` keeps the arrows off
them, the `click` listener ignores them, and `inMonths` stops at the first or last
day that can be picked.

For a closed day between them, such as a holiday, set `aria-disabled="true"` and an
attribute of your own, such as `data-closed`, and leave it out of `skip`:

```ts
const skip = ':not([data-date]), [aria-disabled="true"]:not([data-closed])';
```

The arrows then reach it, so a screen reader can say that it's unavailable. Return
early from `select` for these days, since <kbd class="kbd">Enter</kbd> on one calls
it.

## Dates without time zones

Every date here is a string such as `2027-03-05`, the format of an
`<input type="date">` value, so two dates compare as text. The arithmetic runs in
UTC from start to end, so a clock change or the reader's time zone never shifts a
day. Only `today` reads the local date.

Avoid mixing the two: `new Date('2027-03-05')` is midnight
[in UTC](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date#date_time_string_format),
and in New York `getDate()` gives `4` for it.

## In a dialog

To open the calendar from a button, put it in a `<dialog>` and call
`goTo(selected || today)` after `showModal()`. Call `close()` once a day is
selected. A held <kbd class="kbd">Enter</kbd> then keeps clicking the button that
has focus again, so give that button the menu button's
[`e.repeat` check](/docs/examples/menu-button#the-pieces), or the dialog reopens.
See [dialogs and overlays](/docs/examples/dialogs) for what the browser
does, including returning focus to the button.
