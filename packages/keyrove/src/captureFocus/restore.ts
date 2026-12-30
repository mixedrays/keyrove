import { holdsFocus, isDisabled } from '../group/focus.js';
import { activeIn, isFocusLost } from './lostFocus.js';
import { destinations, snapshot } from './snapshot.js';
import type { Group, GroupReader } from '../internalTypes.js';
import type { Snapshot } from './snapshot.js';

const takesStop = (group: Group, item: Element) =>
  group.roving.includes(item) && group.isNavigable(item);

export const placeStop = (group: Group, item: Element): void => {
  if (takesStop(group, item)) group.placeStop(item);
};

// Returns the item left with the stop, `null` where the group has none left, or
// `undefined` where `target` refused or dropped focus. Focus a handler sent on
// elsewhere stays there.
export const focusIn = (
  groups: GroupReader,
  group: Group,
  item: Element,
  target: Element,
  scope: Element,
): Element | null | undefined => {
  const { root } = group;
  const before = activeIn(root);
  const previous =
    group.roving.find((each) => each !== item && group.holdsStop(each)) ?? item;

  // Stop before focus: `tabindex="0"` is what makes a bare item focusable.
  placeStop(group, item);
  (target as HTMLElement).focus();

  const active = activeIn(root);

  if (
    holdsFocus(target) ||
    (active !== before && !isFocusLost(active, [root, scope]))
  ) {
    const now = groups.of(root);
    // The handler may have removed or disabled the item too.
    const [nearest = null] = now.items.includes(item)
      ? [item]
      : destinations(snapshot(group, item), now);
    const stop =
      now.own.filter(now.isNavigable).find((each) => each === now.focused) ??
      nearest;

    if (stop) placeStop(now, stop);

    return stop;
  }

  if (takesStop(group, item)) group.placeStop(previous);

  return undefined;
};

export const neighbour = (
  snapshots: Snapshot[],
  groups: GroupReader,
  hadFocus: boolean,
  scope: Element,
): Element | null => {
  // An innermost root still in the document ends the restore, even if emptied.
  const captured = snapshots.find(
    (each, index) =>
      each.root.isConnected &&
      (!index || destinations(each, groups.of(each.root)).length),
  );

  if (!captured) return null;

  const { item } = captured;
  const group = groups.of(captured.root);
  const { focused } = group;
  const active = activeIn(group.root);
  // The browser blurs an item disabled under focus only at its next render, and
  // until then an item around it counts as focused.
  const isLosingFocus = isDisabled(item) && item.contains(active);

  if (focused && !(isLosingFocus && focused.contains(item))) return null;

  const candidates = destinations(captured, group);
  const [first] = candidates;

  if (!first) return null;

  if (hadFocus && (isLosingFocus || isFocusLost(active, [group.root, scope]))) {
    for (const to of candidates) {
      const stop = focusIn(groups, group, to, to, scope);

      if (stop !== undefined) return stop;
    }
  }

  placeStop(group, first);

  return first;
};
