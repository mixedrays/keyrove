// The item is gone by the time the app knows focus is lost, so its place in
// the item sequence is read before the change.

import { activeElementOf, holdsFocus, readGroups } from './group.js';
import type { Group, RovingTabindexOptions } from './types.js';

const outward = (sequence: Element[], index: number) => [
  ...sequence.slice(index),
  ...sequence.slice(0, index).reverse(),
];

type Snapshot = { root: Element; item: Element; own: Element[]; index: number };

const snapshot = ({ root, own }: Group, item: Element): Snapshot => ({
  root,
  item,
  own,
  index: own.indexOf(item),
});

const destinations = ({ own, index }: Snapshot, group: Group) => {
  const navigable = new Set(group.own.filter(group.isNavigable));
  const survivors = outward(own, index).filter((item) => navigable.has(item));

  return survivors.length
    ? survivors
    : outward(group.own, index).filter(group.isNavigable);
};

const isFocusLost = (group: Group, scope: Element) => {
  const active =
    activeElementOf(group.root) ?? group.root.ownerDocument.activeElement;

  return (
    !active ||
    active === active.ownerDocument.body ||
    active === group.root ||
    active === scope
  );
};

/**
 * Takes a snapshot of a group's position before a change that may remove the
 * focused item, and returns a function that restores it after the render.
 *
 * The group is found the way `followFocus` finds it: the nearest root above
 * the focused element, and the item of its group holding focus, asking the
 * groups around it as far as `root`. With focus in no item, the group at
 * `root` and the item holding its stop are taken instead. Where focus is in
 * a nested root, the item around it in each outer group is taken too, so a
 * change that removes the whole nested root restores the outer group.
 * Nothing is written.
 *
 * The restore reads the group again. When the captured item has left the
 * document, the first navigable item after it that is still in the group
 * takes its place, else the nearest one before it. When none of the earlier
 * items is left, as after a render that replaced every element, the navigable
 * item at its old position takes it, else the last one. That item gets the
 * stop, and gets focus too when the captured item held focus and focus is now
 * on nothing, `<body>`, or the root itself. Focus anywhere else is left there.
 * @param root - The group's root, or an element around the group: an element,
 * or the shadow root a listener is attached to. Nullish is a no-op.
 * @param options - The group settings that decide what its items are; see
 * {@link RovingTabindexOptions}. The attributes answer where they are left out.
 * @returns The restore, to call once after the render. It returns the item
 * now holding the stop, focused when focus was lost, or `null` when there is
 * nothing to restore: no item was captured, it is still in the document,
 * focus is on another item of its group, or no navigable item is left.
 */
export const captureFocus = (
  root: Element | ShadowRoot | null | undefined,
  options: RovingTabindexOptions = {},
): (() => Element | null) => {
  if (!root) return () => null;

  const scope = root as Element;
  const groups = readGroups(options);
  const active = activeElementOf(scope);
  // Innermost first: a nested root can go with the outer item around it.
  const snapshots: Snapshot[] = [];

  for (
    let group =
      active && scope.contains(active) ? groups.at(active, scope) : null;
    group;
    group = groups.around(group.root, scope)
  ) {
    if (group.focused) snapshots.push(snapshot(group, group.focused));
  }

  const hadFocus = snapshots.length > 0;

  if (!hadFocus) {
    const group = groups.at(scope, scope);

    if (group?.stop) snapshots.push(snapshot(group, group.stop));
  }

  return () => {
    const captured = snapshots.find(({ root }) => root.isConnected);

    if (!captured || captured.item.isConnected) return null;

    const group = groups.of(captured.root);

    if (group.focused) return null;

    const candidates = destinations(captured, group);
    const [first] = candidates;

    if (!first) return null;

    const placeStop = (to: Element) => {
      if (group.roving.includes(to)) group.placeStop(to);
    };

    if (hadFocus && isFocusLost(group, scope)) {
      for (const to of candidates) {
        placeStop(to);
        (to as HTMLElement).focus();

        if (holdsFocus(to)) return to;
      }
    }

    placeStop(first);

    return first;
  };
};
