import type { KeyRoveEvent } from '../types.js';

// React exposes composition state only on the native keyboard event.
export const shouldIgnoreKey = (e: KeyRoveEvent): boolean => {
  const native: Partial<KeyboardEvent> | undefined = e.nativeEvent;

  return !!(e.defaultPrevented || e.isComposing || native?.isComposing);
};

/**
 * Shift is typing, so it doesn't count. Nor does AltGr, which Windows reports
 * as Ctrl+Alt yet types "@" or "€" on a German layout.
 */
export const hasCommandModifier = (e: KeyRoveEvent): boolean =>
  !e.getModifierState?.('AltGraph') && !!(e.ctrlKey || e.altKey || e.metaKey);

// Outside a shadow root `target` is the host; the path starts inside. React's
// synthetic events lack a path. A path read after dispatch is empty.
export const originOf = (e: KeyRoveEvent): EventTarget | null =>
  e.composedPath?.()[0] ?? e.nativeEvent?.composedPath?.()[0] ?? e.target;
