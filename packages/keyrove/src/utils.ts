import type { KeyCombo, KeyRoveEvent, ToggleTabIndexArgs } from './types.js';

// `userAgentData` is Chromium's, and missing from the DOM types.
const isMacLike = () =>
  typeof navigator !== 'undefined' &&
  /mac|iphone|ipad|ipod/i.test(
    (navigator as { userAgentData?: { platform: string } }).userAgentData
      ?.platform || navigator.platform,
  );

const EVENT_KEYS = ['ctrlKey', 'altKey', 'shiftKey', 'metaKey'] as const;

// A `Map` so a lookup can never land on an inherited property name.
const MODIFIER_KEYS = new Map<string, (typeof EVENT_KEYS)[number]>([
  ['ctrl', 'ctrlKey'],
  ['control', 'ctrlKey'],
  ['alt', 'altKey'],
  ['option', 'altKey'],
  ['shift', 'shiftKey'],
  ['meta', 'metaKey'],
  ['cmd', 'metaKey'],
  ['command', 'metaKey'],
]);

// An entry with no code matches nothing, not even an event with an empty
// code, as Android's virtual keyboards send.
const matchesEntry = (e: KeyRoveEvent, entry: string): boolean => {
  const parts = entry.split('+');
  const code = parts.pop()?.trim();

  if (!code || code !== e.code) return false;

  const declared = parts.map((part) => {
    const name = part.trim().toLowerCase();

    return MODIFIER_KEYS.get(
      name === 'mod' ? (isMacLike() ? 'meta' : 'ctrl') : name,
    );
  });

  return (
    !declared.includes(undefined) &&
    EVENT_KEYS.every((key) => !!e[key] === declared.includes(key))
  );
};

/**
 * Whether the event matches a key combo like `"ctrl+ArrowDown"` or `"KeyJ"`,
 * or any of a comma-separated list of them: `"ArrowDown, KeyJ"`.
 *
 * Grammar: zero or more of `mod+` / `ctrl+` / `alt+` / `shift+` / `meta+`
 * (any order, any case) followed by a `KeyboardEvent.code`. `mod` resolves to
 * `meta` on Apple platforms and `ctrl` elsewhere; `control`, `option`, `cmd`
 * and `command` are the longer spellings of `ctrl`, `alt` and `meta`. No code
 * contains a comma — the comma key is `Comma` — so it is free to separate
 * entries.
 *
 * Matching is exact: every declared modifier must be held and every undeclared
 * one must not be, so a bare `"ArrowDown"` means "ArrowDown with no modifiers"
 * and leaves shortcuts like Ctrl+ArrowDown alone. The code is matched on
 * `e.code` — the physical key, independent of keyboard layout.
 *
 * Each entry of a list is matched on its own: an empty entry, or one naming an
 * unknown modifier, matches nothing and does not stop the others matching.
 */
export const matchesCombo = (e: KeyRoveEvent, combo: KeyCombo): boolean =>
  combo.includes(e.code) &&
  combo.split(',').some((entry) => matchesEntry(e, entry));

/** An empty, blank or comma-only value is unset. */
export const isComboSet = (value: string | null | undefined): value is string =>
  !!value && /[^\s,]/.test(value);

/** Blank is unset, as for key attributes: `querySelector('')` throws. */
export const isSelector = (value: string | null | undefined): value is string =>
  !!value && /\S/.test(value);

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

// `closest` so a `contenteditable` region's descendants count, and the nearest
// attribute decides, so a `contenteditable="false"` island opts back out.
const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable]';

// The attribute doesn't make a text field read-only.
const ISLAND_SELECTOR = '[contenteditable="false" i]:not(textarea):not(select)';

// Types where every key keyrove binds is inert. Unknown types stay guarded.
const INERT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'reset',
  'submit',
]);

const editableAt = (target: EventTarget | null): Element | null => {
  const editable = (target as Element | null)?.closest?.(EDITABLE_SELECTOR);

  if (!editable) return null;

  if (editable.tagName === 'INPUT') {
    return INERT_INPUT_TYPES.has((editable as HTMLInputElement).type)
      ? null
      : editable;
  }

  return editable.matches(ISLAND_SELECTOR) ? null : editable;
};

// Outside a shadow root `target` is the host; the path starts inside. React's
// synthetic events lack a path. A path read after dispatch is empty.
export const originOf = (e: KeyRoveEvent): EventTarget | null =>
  e.composedPath?.()[0] ?? e.nativeEvent?.composedPath?.()[0] ?? e.target;

/**
 * The field a press began in. Checks both the origin and `target`: `closest`
 * stops at a shadow root, so neither alone covers a field in a shadow tree and
 * a shadow tree inside a light-DOM `contenteditable`.
 */
export const editableField = (e: KeyRoveEvent): Element | null => {
  const field = editableAt(e.target);

  if (field) return field;

  const origin = originOf(e);

  return origin === e.target ? null : editableAt(origin);
};

type TextField = HTMLInputElement | HTMLTextAreaElement;

// `null` on an input with no caret API, like `email` or `number`, and absent
// on a `select` or editable content.
export const hasCaret = (element: Element): element is TextField =>
  typeof (element as TextField).selectionStart === 'number';

/**
 * Sets `tabindex` to `0` / `-1` on `root`.
 *
 * Descendant `tabindex` values are deliberately left alone — they belong to the
 * consumer. Roving tabindex only needs the item itself to carry the tab stop.
 *
 * @deprecated For a roving group, `initRovingTabindex` keeps its one tab stop
 * and `followFocus` moves it with focus. For a stop you manage yourself, set
 * `element.tabIndex`. `toggleTabIndex` will be removed in the next major
 * version.
 */
export const toggleTabIndex = ({ root, isActive }: ToggleTabIndexArgs) => {
  if (!root) return;

  root.setAttribute('tabindex', isActive ? '0' : '-1');
};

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
