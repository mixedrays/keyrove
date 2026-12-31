// The stride `keyRove` and `rove` share. They differ only in how a move enters
// a group with no current item.

import { shadowHost } from './nesting.js';
import { walkTargets } from './position.js';
import type { Group, GroupConfig, MoveArgs } from './internalTypes.js';
import type {
  KeyRoveOptions,
  Move,
  MoveResult,
  StrideAction,
} from './types.js';

/** What only a keypress brings to a stride. */
type Press = Pick<MoveArgs<StrideAction>, 'e' | 'caret'> & { extend: boolean };

// What `focus()` refuses, asked without focusing. jsdom has no `checkVisibility`.
const canTakeFocus = (element: Element) => {
  let ancestor: Element | null = element;

  while (ancestor) {
    if (ancestor.closest('[inert]')) return false;
    ancestor = shadowHost(ancestor.getRootNode());
  }

  return element.checkVisibility?.({ visibilityProperty: true }) !== false;
};

/** `null` where the key is left alone, or there is no move to make. */
export const makeStride = (
  action: StrideAction,
  group: Group,
  { layout, pageLength }: Pick<GroupConfig, 'layout' | 'pageLength'>,
  { from: named, focus, onMove }: KeyRoveOptions,
  enter: typeof walkTargets,
  { e, caret, extend }: Press,
): MoveResult | null => {
  const elements = layout.kind === 'grid' ? group.all : group.items;
  const start = named === undefined ? (group.focused ?? group.stop) : named;
  const fromIndex = start ? elements.indexOf(start) : -1;
  const from = elements[fromIndex] ?? null;
  const current = named === undefined ? group.focused : from;
  const rest = (current ? walkTargets : enter)({
    intent: action,
    elements,
    fromIndex,
    layout,
    pageLength,
    isNavigable: group.isNavigable,
  });
  let to = rest.next().value;

  if (!to && !from) return null;

  // From an item the press is ours, even at an edge: the group owns its bound
  // keys up to its boundary. An entry is ours only once it lands.
  if (current) e?.preventDefault();

  let move: MoveResult;

  if (focus === false) {
    while (to && !canTakeFocus(to)) to = rest.next().value;

    move = { action, from, to: to && to !== current ? to : null, extend };
    if (move.to) onMove?.(move as Move);
  } else {
    const fields = { extend };

    move = group.move({ action, from, to, rest, caret, fields, onMove });
  }

  if (!current && e) {
    if (!move.to) return null;

    e.preventDefault();
  }

  return move;
};
