// keyrove moves a stop but never creates one; call this after every render.
// It repairs rather than resets: a valid stop stays put unless a preferred
// item claims it while focus is outside the group.

import { holdsFocus, readGroups } from './group.js';
import type { InitRovingTabindexOptions } from './types.js';

/**
 * Gives a roving group exactly one tab stop, keeping the one it has where it
 * still can.
 *
 * The group's roving items are its own items, read as `keyRove` reads them —
 * the item attribute or `items`, `disabled` aside — that carry the stop:
 * the roving-tabindex attribute, or every item under `rovingTabindex: true`.
 * Items of a root nested inside are another group's, and are left alone.
 *
 * Of those, the stop goes to `initial` when it is a navigable one — neither
 * skipped nor disabled. Failing that, while focus is outside the group, it
 * goes to the preferred item: the first navigable one that matches
 * `preferred`, or carries the preferred attribute. Failing that, it goes to
 * the first navigable one that already has `tabindex="0"`, so a stop keyboard
 * moves have carried, or a template put on the selected item, survives the
 * call; and failing that, to the first navigable item. Every other roving
 * item gets `-1`, disabled and skipped ones included. Only attributes that
 * change are written.
 * @param root - The group's root: an element, or the shadow root a listener
 * is attached to. Nullish is a no-op.
 * @param options - The group settings that decide what its items and preferred
 * item are, and the `initial` item; see {@link InitRovingTabindexOptions}.
 * The attributes answer where the settings are left out.
 * @returns The item holding the stop, or `null` when no roving item is
 * navigable.
 */
export const initRovingTabindex = (
  root: Element | ShadowRoot | null | undefined,
  options: InitRovingTabindexOptions = {},
): Element | null => {
  if (!root) return null;

  const group = readGroups(options).of(root);
  const navigable = group.roving.filter(group.isNavigable);
  const stop =
    navigable.find((item) => item === options.initial) ??
    // Inside the group, a repair after a render must not pull the stop off
    // the focused item.
    (holdsFocus(group.root) ? null : group.preferred) ??
    navigable.find(group.holdsStop) ??
    navigable[0] ??
    null;

  group.placeStop(stop);

  return stop;
};
