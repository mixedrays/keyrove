// Focus by pointer, `element.focus()` or Tab onto an inner control leaves the
// stop behind, so Tab away and back would return somewhere else.

import { holdsFocus } from './group/focus.js';
import { readGroups } from './group/readGroups.js';
import { listenerElement } from './nesting.js';
import type { Group, GroupReader } from './internalTypes.js';
import type { KeyRoveEvent, RovingTabindexOptions } from './types.js';

// `relatedTarget` is optional: a listener on a shadow root gets a plain `Event`.
type FocusChange = Pick<KeyRoveEvent, 'target' | 'currentTarget'> & {
  relatedTarget?: EventTarget | null;
  type?: string;
};

const follow = (
  groups: GroupReader,
  start: Group | null,
  scope: Element | null,
): Element | null => {
  let group = start;

  while (group) {
    const { root, focused } = group;

    if (focused) {
      if (!group.isNavigable(focused) || !group.roving.includes(focused)) {
        return null;
      }

      group.placeStop(focused);

      return focused;
    }

    group = scope && groups.around(root, scope);
  }

  return null;
};

// With no `relatedTarget`, focus may be going nowhere (a click on the page)
// or staying put while the window loses focus; the active element tells.
const leave = (
  groups: GroupReader,
  start: Group | null,
  scope: Element | null,
  next: Node | null,
): Element | null => {
  let group = start;
  let placed: Element | null = null;

  while (group) {
    const { root, preferred } = group;

    if (next ? root.contains(next) : holdsFocus(root)) break;

    if (preferred) {
      group.placeStop(preferred);
      placed ??= preferred;
    }

    group = scope && groups.around(root, scope);
  }

  return placed;
};

/**
 * Moves the roving tab stop with focus. Attach it to `focusin` and
 * `focusout`, beside `keyRove` on `keydown`.
 *
 * On `focusin`, the stop moves to the item focus landed in. The item is found
 * the way a keypress finds its position: the nearest root above the target,
 * and the item of its group holding focus, the innermost where items nest.
 * Where that root has none — focus on a panel that is itself a root and an
 * item of the group around it, or on a control of a nested root inside an
 * outer item — the group around it is asked next, as far as the listener's
 * element. The item takes the stop when it carries it and is not skipped;
 * every other roving item of its group gets `-1`. Focus on a skipped item
 * writes nothing, so a stop `initRovingTabindex` gave one stays put.
 *
 * On `focusout` (or React's `onBlur`), each group focus leaves returns its
 * stop to its preferred item: the first navigable roving item that matches
 * `preferred`, or carries the preferred attribute. The walk starts at the
 * group around the target and goes outward until a group still holds focus.
 * A group with no preferred item keeps its stop. Focus is never moved.
 *
 * A nested group's stop is its own and is never touched by an outer group.
 * Only attributes that change are written, so the `focusin` that follows one
 * of keyRove's own moves, which has already carried the stop, writes nothing.
 * @param e - The focusin or focusout event, native or framework-synthetic.
 * An event with no `type` is read as focusin.
 * @param options - The group settings that decide what its items are, and
 * which one is preferred; see {@link RovingTabindexOptions}. The attributes
 * answer where they are left out.
 * @returns On focusin, the item now holding the stop, or `null` when focus is
 * in no item, or in one that carries no stop or is skipped. On focusout, the
 * preferred item that took the stop in the innermost group focus left, or
 * `null` when none did.
 */
export const followFocus = (
  e: FocusChange,
  options: RovingTabindexOptions = {},
): Element | null => {
  const groups = readGroups(options);
  const scope = listenerElement(e.currentTarget);
  const group = groups.at(e.target as Element | null, e.currentTarget);

  return e.type === 'focusout' || e.type === 'blur'
    ? leave(groups, group, scope, (e.relatedTarget ?? null) as Node | null)
    : follow(groups, group, scope);
};
