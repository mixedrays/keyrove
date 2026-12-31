/** Inside a shadow root the document sees only the host, so ask the root. */
export const activeElementOf = (element: Element): Element | null =>
  (element.getRootNode() as Partial<DocumentOrShadowRoot>).activeElement ??
  null;

/**
 * `:focus-within`, asked of the tree: focus moves without mutating the DOM,
 * so a cached selector result can go stale where a walk cannot.
 */
export const holdsFocus = (element: Element): boolean =>
  element.contains(activeElementOf(element));

/**
 * `:disabled` covers controls in a `<fieldset disabled>`; the attribute
 * covers non-controls. `aria-disabled` elements still take focus.
 */
export const isDisabled = (element: Element) =>
  element.hasAttribute('disabled') || element.matches(':disabled');
