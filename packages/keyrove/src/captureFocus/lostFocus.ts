import { activeElementOf } from '../group/focus.js';
import { shadowHost } from '../nesting.js';

// While a slotted item has focus, its host's tree has the active element.
export const activeIn = (element: Element): Element | null => {
  const host = shadowHost(element.getRootNode());

  return (
    activeElementOf(element) ??
    (host ? activeIn(host) : element.ownerDocument.activeElement)
  );
};

export const isFocusLost = (
  active: Element | null,
  roots: Element[],
): boolean =>
  !active || active === active.ownerDocument.body || roots.includes(active);
