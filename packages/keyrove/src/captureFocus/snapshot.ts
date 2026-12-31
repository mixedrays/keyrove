import { FOLLOWING } from '../nesting.js';
import type { Group } from '../internalTypes.js';

const outward = (sequence: Element[], index: number) => [
  ...sequence.slice(index),
  ...sequence.slice(0, index).reverse(),
];

export type Snapshot = {
  root: Element;
  item: Element;
  own: Element[];
  index: number;
};

// Not `own.indexOf(item)`: a nested root's item is only in `all`, or in neither
// where `items` leaves it out. Document order places its root then.
export const snapshot = (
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

export const destinations = (
  { own, index }: Snapshot,
  group: Group,
): Element[] => {
  const navigable = new Set(group.own.filter(group.isNavigable));
  const survivors = outward(own, index).filter((item) => navigable.has(item));

  return survivors.length
    ? survivors
    : outward(group.own, index).filter(group.isNavigable);
};
