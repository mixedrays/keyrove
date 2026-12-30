import {
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_PREFERRED,
  KEYROVE_ATTR_ROOT,
  KEYROVE_ATTR_ROVING_TABINDEX,
  KEYROVE_ATTR_SKIP,
} from '../attributes.js';
import { hasEnabledAttribute } from '../utils/attributeValues.js';
import type { IsRoot, IsRoving } from '../internalTypes.js';
import type {
  IsPreferred,
  IsSkipped,
  ReadItems,
  RovingTabindexOptions,
} from '../types.js';

export const attributeRoot: IsRoot = (element) =>
  hasEnabledAttribute(element, KEYROVE_ATTR_ROOT);

export const attributeItems: ReadItems = (root) =>
  Array.from(root.querySelectorAll(`[${KEYROVE_ATTR_ITEM}]`)).filter((item) =>
    hasEnabledAttribute(item, KEYROVE_ATTR_ITEM),
  );

export const attributeRoving: IsRoving = (from) =>
  hasEnabledAttribute(from, KEYROVE_ATTR_ROVING_TABINDEX);

export const attributeSkip: IsSkipped = (element) =>
  hasEnabledAttribute(element, KEYROVE_ATTR_SKIP);

export const attributePreferred: IsPreferred = (item) =>
  hasEnabledAttribute(item, KEYROVE_ATTR_PREFERRED);

// A shadow root handed to `rove` is asked too, and has no `matches`.
export const elementTest = (
  given: string | ((element: Element) => boolean) | undefined,
  fallback: (element: Element) => boolean,
): ((element: Element) => boolean) => {
  if (!given) return fallback;

  return typeof given === 'string'
    ? (element) => !!element.matches?.(given)
    : given;
};

export const itemsReader = ({ items }: RovingTabindexOptions): ReadItems => {
  if (!items) return attributeItems;

  if (typeof items === 'string') {
    return (root) => Array.from(root.querySelectorAll(items));
  }

  return items;
};

export const rovingTest = ({
  rovingTabindex,
}: RovingTabindexOptions): IsRoving =>
  rovingTabindex === undefined ? attributeRoving : () => rovingTabindex;
