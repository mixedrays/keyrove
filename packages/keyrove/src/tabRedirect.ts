import { KEYROVE_ATTR_TAB_NEXT, KEYROVE_ATTR_TAB_PREV } from './attributes.js';
import { isDisabled } from './group/focus.js';
import { NOT_EXTENDING } from './group/landing.js';
import { scan } from './position.js';
import { readAttribute } from './utils/attributeValues.js';
import { originOf } from './utils/keyEvent.js';
import type { GroupReader } from './internalTypes.js';
import type { KeyRoveEvent, KeyRoveOptions, MoveResult } from './types.js';

type TabAction = 'tabNext' | 'tabPrev';

// Not `matchesCombo`: every keypress comes through here.
const tabAction = (e: KeyRoveEvent): TabAction | null => {
  if (e.code !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return null;

  return e.shiftKey ? 'tabPrev' : 'tabNext';
};

// `null` where nothing is named, a blank selector included.
const matches = (
  target: Element | string | null | undefined,
  scope: Element,
): Element[] | null => {
  if (typeof target !== 'string') return target ? [target] : null;

  return target.trim()
    ? Array.from((scope.getRootNode() as ParentNode).querySelectorAll(target))
    : null;
};

/**
 * A roving group is one tab stop, so its root speaks for each item that
 * holds it; the item's own attribute comes first.
 */
const redirectTargets = (
  e: KeyRoveEvent,
  origin: Element,
  action: TabAction,
  options: KeyRoveOptions,
  groups: GroupReader,
): Element[] | null => {
  const option = options[action];

  if (option) return matches(option(origin), origin);

  const attribute =
    action === 'tabNext' ? KEYROVE_ATTR_TAB_NEXT : KEYROVE_ATTR_TAB_PREV;
  const own = matches(readAttribute(origin, attribute), origin);

  if (own) return own;

  const group = groups.at(e.target as Element | null, e.currentTarget);

  if (group?.focused !== origin || !group.roving.includes(origin)) return null;

  return matches(readAttribute(group.root, attribute), group.root);
};

/**
 * `null` where nothing names a target, so the press goes on to the bindings.
 * Matches that all refuse focus make a consumed no-op.
 */
export const redirectTab = (
  e: KeyRoveEvent,
  options: KeyRoveOptions,
  groups: GroupReader,
): MoveResult | null => {
  const action = tabAction(e);

  if (!action) return null;

  const origin = originOf(e) as Element | null;

  if (!origin) return null;

  const targets = redirectTargets(e, origin, action, options, groups);

  if (!targets?.length) return null;

  const enabled = scan(targets, 0, 1, (target) => !isDisabled(target));

  return groups.land(
    {
      e,
      action,
      from: origin,
      to: enabled.next().value,
      rest: enabled,
      fields: NOT_EXTENDING,
      onMove: options.onMove,
    },
    e.currentTarget,
  );
};
