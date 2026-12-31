import { isRtl } from './config/direction.js';
import { hasCaret } from './utils/editableField.js';
import type { KeyRoveEvent } from './types.js';

const isInlineArrow = (code: string) =>
  code === 'ArrowLeft' || code === 'ArrowRight';

// In the field's own direction, which can differ from its group's.
const edgeAhead = (code: string, field: Element) =>
  (code === 'ArrowLeft') !== isRtl(field) ? 'start' : 'end';

/** The end to land a caret at, so that the same press again leaves `field`. */
export const landingEdge = (
  { code }: KeyRoveEvent,
  field: Element,
  isForward: boolean,
): 'start' | 'end' => {
  if (isInlineArrow(code)) return edgeAhead(code, field);

  return isForward ? 'end' : 'start';
};

/**
 * Whether a bare arrow leaves `field`: ↑ and ↓ always from a single-line
 * input, ← and → only from a collapsed caret at the end they point to, in the
 * field's own direction. A field with no readable caret keeps every arrow.
 */
export const leavesField = (e: KeyRoveEvent, field: Element): boolean => {
  const vertical = e.code === 'ArrowUp' || e.code === 'ArrowDown';
  const modified = e.ctrlKey || e.altKey || e.shiftKey || e.metaKey;

  if (modified || !hasCaret(field)) return false;
  if (vertical) return field.tagName === 'INPUT';
  if (!isInlineArrow(e.code)) return false;

  const { selectionStart: start, selectionEnd: end, value } = field;
  const atStart = start === 0;
  const atEnd = start === value.length;

  if (start !== end || (!atStart && !atEnd)) return false;

  return edgeAhead(e.code, field) === 'start' ? atStart : atEnd;
};
