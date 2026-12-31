import { originOf } from './keyEvent.js';
import type { KeyRoveEvent } from '../types.js';

// `closest` so a `contenteditable` region's descendants count, and the nearest
// attribute decides, so a `contenteditable="false"` island opts back out.
const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable]';

// The attribute doesn't make a text field read-only.
const ISLAND_SELECTOR = '[contenteditable="false" i]:not(textarea):not(select)';

// Types where every key keyrove binds is inert. Unknown types stay guarded.
const INERT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'reset',
  'submit',
]);

const editableAt = (target: EventTarget | null): Element | null => {
  const editable = (target as Element | null)?.closest?.(EDITABLE_SELECTOR);

  if (!editable) return null;

  if (editable.tagName === 'INPUT') {
    return INERT_INPUT_TYPES.has((editable as HTMLInputElement).type)
      ? null
      : editable;
  }

  return editable.matches(ISLAND_SELECTOR) ? null : editable;
};

/**
 * The field a press began in. Checks both the origin and `target`: `closest`
 * stops at a shadow root, so neither alone covers a field in a shadow tree and
 * a shadow tree inside a light-DOM `contenteditable`.
 */
export const editableField = (e: KeyRoveEvent): Element | null => {
  const field = editableAt(e.target);

  if (field) return field;

  const origin = originOf(e);

  return origin === e.target ? null : editableAt(origin);
};

type TextField = HTMLInputElement | HTMLTextAreaElement;

// `null` on an input with no caret API, like `email` or `number`, and absent
// on a `select` or editable content.
export const hasCaret = (element: Element): element is TextField =>
  typeof (element as TextField).selectionStart === 'number';
