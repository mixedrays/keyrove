import { KEYROVE_ATTR_TAB_NEXT, KEYROVE_ATTR_TAB_PREV } from './attributes.js';
import { readGroups } from './group.js';
import { originOf, readAttribute } from './utils.js';
import type {
  GroupReader,
  KeyRoveEvent,
  KeyRoveOptions,
  MoveResult,
} from './types.js';

type TabAction = 'tabNext' | 'tabPrev';

const ATTRIBUTES = {
  tabNext: KEYROVE_ATTR_TAB_NEXT,
  tabPrev: KEYROVE_ATTR_TAB_PREV,
} as const;

const NOT_EXTENDING = { extend: false };

// Not `matchesCombo`: every keypress comes through here.
const tabAction = (e: KeyRoveEvent): TabAction | null => {
  if (e.code !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey) return null;

  return e.shiftKey ? 'tabPrev' : 'tabNext';
};

// Blank is unset, as for key attributes: `querySelectorAll('')` throws.
const isSelector = (value: string | null | undefined): value is string =>
  !!value && /\S/.test(value);

const matches = (target: Element | string, scope: Element): Element[] =>
  typeof target === 'string'
    ? Array.from((scope.getRootNode() as ParentNode).querySelectorAll(target))
    : [target];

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
): Element[] => {
  const option = options[action];

  if (option) {
    const target = option(origin);

    return target && (typeof target !== 'string' || isSelector(target))
      ? matches(target, origin)
      : [];
  }

  const attribute = ATTRIBUTES[action];
  const own = readAttribute(origin, attribute);

  if (isSelector(own)) return matches(own, origin);

  const group = groups.at(e.target as Element | null, e.currentTarget);

  if (group?.focused !== origin || !group.roving.includes(origin)) return [];

  const shared = readAttribute(group.root, attribute);

  return isSelector(shared) ? matches(shared, group.root) : [];
};

/**
 * `null` where nothing names a target, so the press goes on to the bindings.
 * Matches that all refuse focus make a consumed no-op.
 */
export const redirectTab = (
  e: KeyRoveEvent,
  options: KeyRoveOptions,
): MoveResult | null => {
  const action = tabAction(e);

  if (!action) return null;

  const origin = originOf(e) as Element | null;

  if (!origin) return null;

  const groups = readGroups(options);
  const targets = redirectTargets(e, origin, action, options, groups);

  if (!targets.length) return null;

  let index = 0;

  return groups.land(
    {
      e,
      action,
      from: origin,
      to: targets[0],
      retarget: () => targets[++index],
      fields: NOT_EXTENDING,
      onMove: options.onMove,
    },
    e.currentTarget,
  );
};
