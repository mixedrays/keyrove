import { KEYROVE_ATTR_FOCUS_KEY } from '../attributes.js';
import { isDisabled } from '../group/focus.js';
import { attributeSkip } from '../group/readings.js';
import { isSelector } from '../utils/attributeValues.js';
import type { FocusKey } from '../internalTypes.js';
import type { GroupOptions } from '../types.js';

// Any other code would need escaping in a selector, so it scans every key.
const SELECTOR_SAFE = /^\w+$/;

const scanFocusKeys = (scope: Element, code: string) =>
  scope.querySelectorAll(
    SELECTOR_SAFE.test(code)
      ? `[${KEYROVE_ATTR_FOCUS_KEY}*="${code}"]`
      : `[${KEYROVE_ATTR_FOCUS_KEY}]`,
  );

/**
 * Reads only keys whose combo names `code`; they may still not match. A
 * `focusKeys` map replaces the attribute scan, which alone honours the skip
 * attribute. Disabled targets and selectors matching nothing drop out.
 */
export const readFocusKeys = (
  scope: Element,
  { focusKeys }: GroupOptions,
  code: string,
): FocusKey[] => {
  if (!code) return [];

  const find = (selector: string) =>
    isSelector(selector) ? scope.querySelector(selector) : null;
  const declared: { combo: string; target: Element | null }[] = focusKeys
    ? Object.entries(focusKeys)
        .filter(([combo]) => combo.includes(code))
        .map(([combo, target]) => ({
          combo,
          target: typeof target === 'string' ? find(target) : target,
        }))
    : Array.from(scanFocusKeys(scope, code))
        .map((target) => ({
          combo: target.getAttribute(KEYROVE_ATTR_FOCUS_KEY) ?? '',
          target,
        }))
        .filter(
          ({ combo, target }) => combo.includes(code) && !attributeSkip(target),
        );

  return declared.filter(
    (key): key is FocusKey => !!key.target && !isDisabled(key.target),
  );
};
