// keyrove moves a stop but never creates one; call this after every render.
// It repairs rather than resets: a valid stop stays put unless a preferred
// item claims it while focus is outside the group.

import { holdsFocus, isDisabled, readGroups } from './group.js';
import type { InitRovingTabindexOptions, IsEligible } from './types.js';

const eligibleTest = ({ eligible }: InitRovingTabindexOptions): IsEligible => {
  if (!eligible) return () => true;

  return typeof eligible === 'string'
    ? (item) => item.matches(eligible)
    : eligible;
};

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
 * the first navigable one that already has `tabindex="0"` and is eligible or
 * holds focus, so a stop keyboard moves have carried, or a template put on the
 * selected item, survives the call; failing that, to the first eligible
 * navigable item; and failing that, to the first navigable item. Without
 * `eligible`, every item is eligible.
 *
 * A group with no navigable roving item still gets a stop, so Tab reaches it,
 * chosen the same way among its skipped roving items: the first that already
 * has `tabindex="0"` and is eligible or holds focus, else the first eligible
 * one, else the first. Arrows from it move nowhere, and the next call after an
 * item becomes navigable moves the stop there. Disabled items never hold the
 * stop. Every other roving item gets `-1`. Only attributes that change are
 * written.
 * @param root - The group's root: an element, or the shadow root a listener
 * is attached to. Nullish is a no-op.
 * @param options - The group settings that decide what its items and preferred
 * item are, the `initial` item and which items are `eligible`; see
 * {@link InitRovingTabindexOptions}.
 * The attributes answer where the settings are left out.
 * @returns The item holding the stop, or `null` when every roving item is
 * disabled or the group has none.
 */
export const initRovingTabindex = (
  root: Element | ShadowRoot | null | undefined,
  options: InitRovingTabindexOptions = {},
): Element | null => {
  if (!root) return null;

  const group = readGroups(options).of(root);
  const isEligible = eligibleTest(options);
  const keepsStop = (item: Element) =>
    group.holdsStop(item) && (isEligible(item) || holdsFocus(item));
  const navigable = group.roving.filter(group.isNavigable);
  // APG keeps unavailable controls discoverable, so an all-skipped group stays
  // in the Tab order.
  const holders = navigable.length
    ? navigable
    : group.roving.filter((item) => !isDisabled(item));
  const stop =
    navigable.find((item) => item === options.initial) ??
    // Inside the group, a repair after a render must not pull the stop off
    // the focused item.
    (holdsFocus(group.root) ? null : group.preferred) ??
    holders.find(keepsStop) ??
    holders.find(isEligible) ??
    holders[0] ??
    null;

  group.placeStop(stop);

  return stop;
};
