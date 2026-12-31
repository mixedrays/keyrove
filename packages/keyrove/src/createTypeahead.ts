// A factory so the buffer lives in a closure and `keyRove` stays stateless.
// `Date.now()` per press instead of a timer leaves nothing to clean up.

import { KEYROVE_ATTR_TYPEAHEAD } from './attributes.js';
import { readGroups } from './group/readGroups.js';
import { scan } from './position.js';
import { editableField } from './utils/editableField.js';
import { hasCommandModifier, shouldIgnoreKey } from './utils/keyEvent.js';
import type {
  KeyRoveEvent,
  TypeaheadOptions,
  TypeaheadResult,
} from './types.js';

// `||`, not `??`: an empty reading falls through instead of making the item
// unmatchable. Whitespace collapses as rendered, so wrapped labels match.
const getLabel = (item: Element, label?: (item: Element) => string) =>
  label?.(item) ||
  item.getAttribute(KEYROVE_ATTR_TYPEAHEAD) ||
  item.textContent?.replace(/\s+/g, ' ').trim() ||
  '';

// Lower-cased before NFD, since lower-casing can add a mark: "İ" becomes "i"
// plus a dot above. Letters with no decomposition (ø, ł, ß) stay.
const lowerCase = (text: string) => text.toLowerCase();
const foldMarks = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

// Not a plain spread, where an explicit `undefined` would hide a creation value.
const override = (
  created: TypeaheadOptions,
  callOptions: TypeaheadOptions,
): TypeaheadOptions => {
  const settings: Record<string, unknown> = { ...created };

  for (const [field, value] of Object.entries(callOptions)) {
    if (value !== undefined) settings[field] = value;
  }

  return settings;
};

/**
 * Creates a keydown handler that focuses items as their labels are typed.
 *
 * Printable characters accumulate in a buffer (reset after `resetMs` of
 * silence), and focus moves to the first navigable item whose label — the
 * `label` option, falling back to the `data-keyrove-typeahead` attribute and
 * then to trimmed `textContent` — starts with it, ignoring case and, by
 * default, accents and other combining marks. Typing inside editable elements
 * is never captured, modified presses (Ctrl/Alt/Meta, unless AltGr is held)
 * are left to their shortcuts, and a press an earlier handler already claimed
 * with `preventDefault()` is left alone, buffer included. In `cycle` mode a
 * single character moves to the next match after the focused item instead,
 * wrapping, and repeating it cycles through those matches rather than growing
 * the buffer.
 *
 * @param options - See {@link TypeaheadOptions}. The group settings (`items`,
 * `root`, `skip`, `rovingTabindex`) are `keyRove`'s, so one object can
 * configure both handlers.
 * @returns A handler with the `keyRove` contract: `null` when the key was
 * left untouched; `{ action: 'typeahead', from, to }` when it was consumed,
 * with `to: null` when the match is the item already focused or a space typed
 * mid-buffer matches nothing. Chain it after navigation so bound keys win:
 * `keyRove(e) || typeahead(e)`. Options passed to it, as in
 * `typeahead(e, options)`, override the creation ones for that press, one
 * field at a time; a field left out or `undefined` keeps its creation value.
 * The buffer survives a change of options.
 */
export const createTypeahead = (options: TypeaheadOptions = {}) => {
  const created = { ...options };
  const createdGroups = readGroups(created);
  let buffer = '';
  let lastPressTime = 0;
  let lastRoot: Element | null = null;

  return (
    e: KeyRoveEvent,
    callOptions?: TypeaheadOptions,
  ): TypeaheadResult | null => {
    if (shouldIgnoreKey(e)) return null;

    // Printable keys have a one-character `key`; "ArrowDown", "F6" don't.
    if (e.key?.length !== 1 || hasCommandModifier(e)) return null;

    if (editableField(e)) return null;

    const settings = callOptions ? override(created, callOptions) : created;
    const {
      label,
      resetMs = 500,
      matchMode,
      foldDiacritics = true,
      onMove,
    } = settings;
    const fold = foldDiacritics ? foldMarks : lowerCase;
    const groups = callOptions ? readGroups(settings) : createdGroups;
    const group = groups.at(e.target as Element | null, e.currentTarget);

    if (!group) return null;

    const { root } = group;

    // Reset before the leading-space guard, so a stale buffer can't make a
    // fresh space look mid-match. One listener may serve several groups.
    const now = Date.now();

    if (root !== lastRoot || now - lastPressTime > resetMs) buffer = '';

    lastRoot = root;

    // A leading space scrolls and activates buttons; mid-buffer it types on.
    if (e.key === ' ' && !buffer) return null;

    // A lone combining mark folds to nothing, which would match every label.
    const character = fold(e.key);

    if (!character) return null;

    lastPressTime = now;

    if (matchMode !== 'cycle' || buffer !== character) buffer += character;

    const { items, focused } = group;

    const start =
      matchMode === 'cycle' && buffer === character && focused
        ? items.indexOf(focused) + 1
        : 0;
    const rotation = [...items.slice(start), ...items.slice(0, start)];
    const targets = scan(
      rotation,
      0,
      1,
      (item) =>
        group.isNavigable(item) &&
        fold(getLabel(item, label)).startsWith(buffer),
    );
    const target = targets.next().value;

    // The character stays buffered, so a mistyped prefix goes quiet until
    // the reset. A space is still consumed: left alone, it would scroll or
    // activate the focused item mid-label.
    if (!target && e.key !== ' ') return null;

    return group.move({
      e,
      action: 'typeahead',
      from: focused ?? group.stop,
      to: target,
      rest: targets,
      onMove,
    });
  };
};
