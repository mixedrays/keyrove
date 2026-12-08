import { isRtl } from './config.js';
import { hasCaret } from './utils.js';
import type { KeyRoveEvent } from './types.js';

/**
 * Whether a bare arrow leaves `field`: ↑ and ↓ always from a single-line
 * input, ← and → only from a collapsed caret at the end they point to, in the
 * field's own direction. A field with no readable caret keeps every arrow.
 */
export const leavesField = (e: KeyRoveEvent, field: Element): boolean => {
  const vertical = e.code === 'ArrowUp' || e.code === 'ArrowDown';
  const inline = e.code === 'ArrowLeft' || e.code === 'ArrowRight';
  const modified = e.ctrlKey || e.altKey || e.shiftKey || e.metaKey;

  if ((!vertical && !inline) || modified || !hasCaret(field)) return false;

  if (vertical) return field.tagName === 'INPUT';

  const { selectionStart: start, selectionEnd: end, value } = field;
  const atStart = start === 0;
  const atEnd = start === value.length;

  if (start !== end || (!atStart && !atEnd)) return false;

  return (e.code === 'ArrowLeft') !== isRtl(field) ? atStart : atEnd;
};
