// The item is gone by the time the app knows focus is lost, so its place in
// the item sequence is read before the change.

import {
  activeElementOf,
  holdsFocus,
  isDisabled,
  readGroups,
} from './group.js';
import { FOLLOWING, itemAround } from './nesting.js';
import type { Group, GroupReader, RovingTabindexOptions } from './types.js';

const outward = (sequence: Element[], index: number) => [
  ...sequence.slice(index),
  ...sequence.slice(0, index).reverse(),
];

type Snapshot = { root: Element; item: Element; own: Element[]; index: number };

// Not `own.indexOf(item)`: a nested root's item is only in `all`, or in neither
// where `items` leaves it out. Document order places its root then.
const snapshot = (
  { root, all, own }: Group,
  item: Element,
  nested: Element = item,
): Snapshot => {
  const at = all.indexOf(item);
  const before = new Set(all.slice(0, at));
  const index = own.filter((each) =>
    at < 0
      ? each.compareDocumentPosition(nested) & FOLLOWING
      : before.has(each),
  ).length;

  return { root, item, own, index };
};

const destinations = ({ own, index }: Snapshot, group: Group) => {
  const navigable = new Set(group.own.filter(group.isNavigable));
  const survivors = outward(own, index).filter((item) => navigable.has(item));

  return survivors.length
    ? survivors
    : outward(group.own, index).filter(group.isNavigable);
};

// While a slotted item has focus, its host's tree has the active element.
// A detached `<a>` is its own root node, and its `host` is a string.
const activeIn = (element: Element): Element | null => {
  const { host } = element.getRootNode() as Partial<ShadowRoot>;

  return (
    activeElementOf(element) ??
    (host && element.isConnected
      ? activeIn(host)
      : element.ownerDocument.activeElement)
  );
};

const isFocusLost = (active: Element | null, roots: Element[]) =>
  !active || active === active.ownerDocument.body || roots.includes(active);

const sameId = (item: Element, rootNode: Node) =>
  item.id
    ? ((rootNode as Partial<NonElementParentNode>).getElementById?.(item.id) ??
      null)
    : null;

type Owner = { group: Group; item: Element };

const ownerOf = (
  groups: GroupReader,
  target: Element,
  scope: Element,
): Owner | null => {
  for (
    let group = groups.at(target, scope);
    group;
    group = groups.around(group.root, scope)
  ) {
    const item = itemAround(group.items, target);

    if (item) return { group, item };
  }

  return null;
};

const takesStop = (group: Group, item: Element) =>
  group.roving.includes(item) && group.isNavigable(item);

const placeStop = (group: Group, item: Element) => {
  if (takesStop(group, item)) group.placeStop(item);
};

// Returns the item left with the stop, `null` where the group has none left, or
// `undefined` where `target` refused or dropped focus. Focus a handler sent on
// elsewhere stays there.
const focusIn = (
  groups: GroupReader,
  group: Group,
  item: Element,
  target: Element,
  scope: Element,
) => {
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

const neighbour = (
  snapshots: Snapshot[],
  groups: GroupReader,
  hadFocus: boolean,
  scope: Element,
) => {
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

/**
 * Takes a snapshot of a group's position before a change that may move,
 * replace or remove the focused item, and returns a function that restores
 * focus and the stop after the render.
 *
 * The group is found the way `followFocus` finds it: the nearest root above
 * the focused element, and the item of its group holding focus, asking the
 * groups around it as far as `root`. With focus in no item, the group at
 * `root` and the item holding its stop are taken instead. Where focus is in
 * a nested root, the item around it in each outer group is taken too, or the
 * nested root's place in the document where the outer group has no such item,
 * so a change that removes the whole nested root restores the nearest outer
 * group left with a navigable item. Nothing is written.
 *
 * The restore looks for the item again: the element `find` returns for it,
 * else the item itself while it is in the document, else the element with its
 * `id` in the document or shadow root the item was in. The group now holding
 * it is found from there, as `followFocus` finds it, so an item moved into
 * another group or nested root is restored there. It takes that group's stop,
 * and focus too when the captured item held focus and focus is now on nothing,
 * `<body>` or a root. Focus still on it or a control inside it stays; focus
 * anywhere else, such as on an item nested in it, is left alone, and nothing
 * is written.
 *
 * When the item is not found, is disabled or refuses focus, its old group is
 * read again. The first navigable item after it that is still in the group
 * takes its place, else the nearest one before it. When none of the earlier
 * items is left, as after a render that replaced every element, the navigable
 * item at its old position takes it, else the last one. That item gets the
 * stop, and gets focus too when the captured item held focus and focus is now
 * on nothing, `<body>`, or the root itself. Focus anywhere else is left there.
 *
 * An item that sends focus on as it takes it keeps the stop, and focus stays
 * where it was sent. Sent to another navigable item of the group, that item
 * takes the stop and is returned. An item that also removes or disables itself
 * leaves the stop to the nearest navigable item.
 * @param root - The group's root, or an element around the group: an element,
 * or the shadow root a listener is attached to. Nullish is a no-op.
 * @param options - The group settings that decide what its items are; see
 * {@link RovingTabindexOptions}. The attributes answer where they are left out.
 * @returns The restore, to call once after the render. Its optional `find`
 * receives the captured item and returns its element now, or an element inside
 * it, to focus. It returns the item now holding the stop. That item is focused
 * if focus was lost, unless it sent focus on. It returns `null` when there is
 * nothing to restore: no item was captured, focus moved away from the item
 * found, focus is on another item of its old group, or no navigable item is
 * left.
 */
export const captureFocus = (
  root: Element | ShadowRoot | null | undefined,
  options: RovingTabindexOptions = {},
): ((find?: (item: Element) => Element | null) => Element | null) => {
  if (!root) return () => null;

  const scope = root as Element;
  const groups = readGroups(options);
  const active = activeElementOf(scope);
  // Innermost first: a nested root can go with the outer item around it.
  const snapshots: Snapshot[] = [];

  for (
    let group =
      !active || scope.contains(active)
        ? groups.at(active ?? scope, scope)
        : null;
    group;
    group = groups.around(group.root, scope)
  ) {
    const [first] = snapshots;
    const item = group.focused ?? first?.item;

    if (item) snapshots.push(snapshot(group, item, first?.root));
  }

  const hadFocus = snapshots.length > 0;

  if (!hadFocus) {
    const group = groups.at(scope, scope);

    if (group?.stop) snapshots.push(snapshot(group, group.stop));
  }

  const [innermost] = snapshots;

  if (!innermost) return () => null;

  const { item, own } = innermost;
  const rootNode = item.getRootNode();

  return (find) => {
    const target = find
      ? find(item)
      : item.isConnected
        ? item
        : sameId(item, rootNode);
    const found =
      target?.isConnected &&
      !isDisabled(target) &&
      ownerOf(groups, target, scope);

    if (found) {
      const active = activeIn(scope);

      if (!hadFocus || found.group.focused === found.item) {
        placeStop(found.group, found.item);

        return found.item;
      }

      const isOnOldItem =
        found.item !== item && itemAround(own, active) === item;
      const roots = [scope, found.group.root, innermost.root];

      if (!isOnOldItem && !isFocusLost(active, roots)) return null;

      const stop = focusIn(groups, found.group, found.item, target, scope);

      if (stop) return stop;
    }

    return neighbour(snapshots, groups, hadFocus, scope);
  };
};
