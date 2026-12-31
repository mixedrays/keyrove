import { isAround } from '../nesting.js';
import { hasCaret } from '../utils/editableField.js';
import { activeElementOf, holdsFocus } from './focus.js';
import { carryStop } from './stop.js';
import type { Group, MoveArgs } from '../internalTypes.js';
import type { ActionResult } from '../types.js';

export const NOT_EXTENDING = { extend: false };

// A shadow host is its tree's active element while `from` inside it has focus.
const activeAround = (to: Element, from: Element | null) => {
  const active = activeElementOf(to);

  return active === to && from && isAround(to, from) && holdsFocus(from)
    ? from
    : active;
};

/**
 * Call only once the press is ours: `preventDefault` is unconditional. A `to`
 * that refuses or drops focus gets its stop put back and the move goes on to the
 * next of `rest`; one that sends focus on to another element ends the move.
 */
export const land = <Action extends string, Fields extends object>(
  {
    e,
    action,
    from,
    to,
    rest,
    caret,
    fields,
    onMove,
  }: MoveArgs<Action, Fields>,
  groupOf: (to: Element) => Group | null,
): ActionResult<Action> & Fields => {
  // Left out only where `Fields` is its default, so nothing is missing.
  const extra = fields as Fields;

  e?.preventDefault();

  for (; to; to = rest?.next().value) {
    const before = activeAround(to, from);
    if (before === to || (to === from && to.contains(before))) break;

    // Stop before focus: `tabindex="0"` is what makes a bare item focusable.
    const stop = groupOf(to)?.stopFor(to, from);
    const putBack = stop && stop !== to ? carryStop(stop, to) : undefined;
    const { ownerDocument } = to;
    const pageBefore = ownerDocument.activeElement;

    (to as HTMLElement).focus();

    // `focus()` fails silently, and `to` may already have been around focus.
    const after = activeAround(to, from);
    if (after !== before && to.contains(after)) {
      if (caret && hasCaret(to)) {
        const offset = caret(to) === 'end' ? to.value.length : 0;
        to.setSelectionRange(offset, offset);
      }

      const move = { action, from, to, ...extra };
      onMove?.(move);

      return move;
    }

    putBack?.();

    const { activeElement, body } = ownerDocument;
    const moved = after !== before || activeElement !== pageBefore;

    // On `<body>`, focus was dropped, not sent on.
    if (moved && activeElement !== body) break;
  }

  return { action, from, to: null, ...extra };
};
