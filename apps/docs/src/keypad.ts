// On-screen keys, for readers with no keyboard and for the landing page's hero;
// each sends a real keydown.
// Imports nothing from keyrove, so the build can stamp the markup.

const KEYS = [
  ['ArrowLeft', '←', 'Left arrow'],
  ['ArrowUp', '↑', 'Up arrow'],
  ['ArrowDown', '↓', 'Down arrow'],
  ['ArrowRight', '→', 'Right arrow'],
  ['Home', 'Home', 'Home'],
  ['End', 'End', 'End'],
] as const;

const PAGE_KEYS = [
  ['PageUp', 'PgUp', 'Page up'],
  ['PageDown', 'PgDn', 'Page down'],
] as const;

/** Out of the Tab order, so buttons never take focus from the item. */
const keypadHtml = (keys: typeof KEYS | typeof PAGE_KEYS) =>
  `<div class="demo-keypad" role="group" aria-label="On-screen keys">` +
  keys
    .map(
      ([key, glyph, name]) =>
        `<button type="button" tabindex="-1" value="${key}" aria-label="${name}">${glyph}</button>`,
    )
    .join('') +
  `</div>`;

export const KEYPAD_HTML = keypadHtml(KEYS);
export const PAGE_KEYPAD_HTML = keypadHtml(PAGE_KEYS);

// A dispatched arrow leaves the caret where it is, stranding it in a field
// that the arrows leave only from an edge.
const moveCaret = (field: HTMLInputElement, key: string) => {
  const { selectionStart: start, selectionEnd: end } = field;
  if (start === null || end === null) return;

  const step = start === end ? 1 : 0;
  if (key === 'ArrowLeft') {
    const caret = Math.max(0, start - step);
    field.setSelectionRange(caret, caret);
  } else if (key === 'ArrowRight') {
    field.setSelectionRange(end + step, end + step);
  }
};

/**
 * A tap with focus outside the demo only focuses the `entry` element, as a
 * first key does. Listeners come off when `signal` aborts.
 */
export const wireKeypad = (
  root: HTMLElement,
  surface: HTMLElement,
  entry: () => HTMLElement | null,
  signal: AbortSignal,
) => {
  const pad = root.querySelector<HTMLElement>('.demo-keypad');
  if (!pad) return;

  // Keeps focus on the item: a pressed button would otherwise take it.
  const keepFocus = (e: Event) => e.preventDefault();
  pad.addEventListener('pointerdown', keepFocus, { signal });
  pad.addEventListener('mousedown', keepFocus, { signal });

  // A click has `:active`, and sends no keyup to undo this.
  const press = (key?: string) => {
    for (const cap of pad.querySelectorAll('button')) {
      cap.toggleAttribute('data-pressed', cap.value === key);
    }
  };
  surface.addEventListener('keydown', (e) => e.isTrusted && press(e.key), {
    signal,
  });
  // On the window: focus can leave the demo while a key is still down.
  addEventListener('keyup', () => press(), { signal });
  addEventListener('blur', () => press(), { signal });

  pad.addEventListener(
    'click',
    (e) => {
      const key = (e.target as Element).closest('button')?.value;
      if (!key) return;

      const active = document.activeElement;
      if (!(active instanceof HTMLElement) || !surface.contains(active)) {
        entry()?.focus();
        return;
      }

      const unclaimed = active.dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          code: key,
          bubbles: true,
          cancelable: true,
        }),
      );
      if (unclaimed && active instanceof HTMLInputElement) {
        moveCaret(active, key);
      }
    },
    { signal },
  );
};
