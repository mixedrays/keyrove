/** Blank is unset, as for key attributes: `querySelector('')` throws. */
export const isSelector = (value: string | null | undefined): value is string =>
  !!value && /\S/.test(value);

/** A shadow root has no `getAttribute`, so every read of it is `null`. */
export const readAttribute = (
  element: Element,
  attribute: string,
): string | null => element.getAttribute?.(attribute) ?? null;

/**
 * `undefined` below 1: a group is never zero columns wide, a negative page
 * length would flip a jump, and a fractional stride would step between items.
 */
export const count = (value: number | undefined): number | undefined => {
  const whole = Math.floor(value ?? NaN);

  return whole >= 1 ? whole : undefined;
};

export const parseAttributeInt = (
  element: Element,
  attribute: string,
  fallback: number,
): number =>
  count(parseInt(readAttribute(element, attribute) ?? '')) ?? fallback;

/** A bare attribute is enabled; only "false" disables it. */
export const hasEnabledAttribute = (element: Element, attribute: string) => {
  const value = readAttribute(element, attribute);

  return value !== null && value.trim().toLowerCase() !== 'false';
};
