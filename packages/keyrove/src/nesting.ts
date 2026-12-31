import type { IsRoot } from './internalTypes.js';

// `Node`'s own constants, spelled out so reading them needs no global `Node`.
const DOCUMENT_NODE = 9;
const DOCUMENT_FRAGMENT_NODE = 11;
export const FOLLOWING = 4;

/**
 * `<html>` stands in for the document or window. A shadow root is returned
 * as is: no single element contains every top-level child.
 */
export const listenerElement = (
  listener: EventTarget | null | undefined,
): Element | null => {
  if (!listener) return null;

  // Compare values, not `in`: a form exposes controls as named properties, so
  // `<input name="document">` makes `'document' in form` true.
  if ((listener as Node).nodeType === DOCUMENT_NODE) {
    return (listener as Document).documentElement;
  }
  if ((listener as Window).window === listener) {
    return (listener as Window).document.documentElement;
  }

  return listener as Element;
};

// By node type: a link's `host` is a string, and a form or document exposes a
// child named "host" under that name.
export const shadowHost = (root: Node): Element | null =>
  root.nodeType === DOCUMENT_FRAGMENT_NODE ? (root as ShadowRoot).host : null;

// `reach`, or from an element slotted into its tree, the shadow host around it.
// By parent, since a host isn't slotted into itself.
const walkEnd = (element: Element, reach: Element | null): Element | null =>
  reach && !reach.contains(element.parentElement)
    ? walkEnd(element, shadowHost(reach.getRootNode()))
    : reach;

/** At or above `start`, and below `end`. */
const nearestRoot = (
  start: Element | null | undefined,
  end: Element | null | undefined,
  isRoot: IsRoot,
): Element | null => {
  if (!start || start === end) return null;

  return isRoot(start) ? start : nearestRoot(start.parentElement, end, isRoot);
};

/**
 * Not bounded by the listener, so settings on a wrapper root reach a listener
 * on an inner element. A slotted target's host comes last.
 */
export const rootAt = (
  target: Element | null | undefined,
  listener: EventTarget | null | undefined,
  isRoot: IsRoot,
  start = target,
): Element | null => {
  const reach = listenerElement(listener);
  const end = target && walkEnd(target, reach);

  return (
    nearestRoot(start, end, isRoot) ??
    nearestRoot(reach, null, isRoot) ??
    (end && isRoot(end) ? end : reach)
  );
};

/** An item that is itself a root belongs to the group around it. */
export const ownerRoot = (
  item: Element,
  root: Element,
  isRoot: IsRoot,
): Element =>
  nearestRoot(item.parentElement, walkEnd(item, root), isRoot) ?? root;

/** `null` for `reach`, the listener's element, or anything outside it. */
export const outerRoot = (
  element: Element,
  reach: Element,
  isRoot: IsRoot,
): Element | null =>
  element === reach || !reach.contains(element)
    ? null
    : ownerRoot(element, reach, isRoot);

/** Outermost first. */
export const innerRoot = (item: Element, isRoot: IsRoot): Element | null =>
  Array.from(item.querySelectorAll('*')).find(isRoot) ?? null;

// `contains` stops at a shadow root.
export const isAround = (outer: Element, item: Element | null): boolean =>
  !!item &&
  (outer.contains(item) || isAround(outer, shadowHost(item.getRootNode())));

const inner = (item: Element, current: Element | null) =>
  !current || isAround(current, item) ? item : current;

/**
 * The innermost item around `target`, one that `comesFirst` before any other.
 * By containment: an `items` function can return any order.
 */
export const itemAround = (
  items: Element[],
  target: Element | null,
  comesFirst: (item: Element) => boolean = () => true,
  alsoHolds?: (item: Element) => boolean,
): Element | null => {
  let first: Element | null = null;
  let other: Element | null = null;

  for (const item of items) {
    if (!item.contains(target) && !alsoHolds?.(item)) continue;

    if (comesFirst(item)) first = inner(item, first);
    else other = inner(item, other);
  }

  return first ?? other;
};
