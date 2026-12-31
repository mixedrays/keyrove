import type { KeyCombo, KeyRoveEvent } from '../types.js';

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
