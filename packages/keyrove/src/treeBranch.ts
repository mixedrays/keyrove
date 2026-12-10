import { isRtl } from './config.js';
import { readGroups } from './group.js';
import { walkOn } from './position.js';
import { editableField, matchesCombo, parseAttributeInt } from './utils.js';
import type {
  KeyRoveEvent,
  TreeBranchOptions,
  TreeBranchResult,
} from './types.js';

type Depth = (item: Element) => number;

const ariaExpanded = (item: Element): boolean | null => {
  const value = item.getAttribute('aria-expanded');

  return value === 'true' ? true : value === 'false' ? false : null;
};

// From 1, so it lines up with `aria-level`.
const depthInside =
  (root: Element): Depth =>
  (item) => {
    const level = parseAttributeInt(item, 'aria-level', 0);

    if (level) return level;

    let depth = 1;

    for (
      let at = item.parentElement;
      at && at !== root;
      at = at.parentElement
    ) {
      if (at.getAttribute('role') === 'group') depth++;
    }

    return depth;
  };

const descendants = (after: Element[], level: number, depth: Depth) =>
  function* (
    isNavigable: (item: Element) => boolean,
  ): Generator<Element, undefined> {
    for (const row of after) {
      if (depth(row) <= level) return;
      if (isNavigable(row)) yield row;
    }
  };

const ancestors = (before: Element[], level: number, depth: Depth) =>
  function* (
    isNavigable: (item: Element) => boolean,
  ): Generator<Element, undefined> {
    let below = level;

    for (const row of before.reverse()) {
      const rowLevel = depth(row);

      if (rowLevel >= below) continue;

      below = rowLevel;

      if (isNavigable(row)) yield row;
    }
  };

/**
 * Handles a tree's ← and →, as the APG tree pattern defines them, for the
 * focused row: → opens a closed folder or moves to an open folder's first
 * child, and ← closes an open folder or moves to the row's parent. The keys
 * swap in right to left.
 *
 * keyrove holds no state and writes no ARIA, so opening and closing go to
 * `onToggle`. The tree's shape is read from the markup the pattern already
 * needs: a row is a folder by its `aria-expanded`, and its depth is its
 * `aria-level`, or the `role="group"` elements around it. A first child is
 * the first navigable row after the folder that is deeper than it, and a
 * parent the nearest navigable row before it that is shallower, so nested
 * and flat trees both work.
 *
 * The group settings (`items`, `root`, `skip`, `rovingTabindex`) are the same
 * as `keyRove`'s, so one object can configure both handlers.
 * @param e - The keydown event, native or framework-synthetic.
 * @param options.onToggle - Opens or closes a folder.
 * @param options.expanded - Whether a row is open, closed or a leaf (`null`),
 * over `aria-expanded`.
 * @param options.level - A row's depth, over the markup.
 * @param options.onMove - Fired after focus moved — only when it actually did.
 * @returns A result with the `keyRove` contract: `null` when the key was left
 * untouched, which includes → on a leaf, ← on a top-level row, an open folder
 * with no navigable child and a press an earlier handler claimed; `{ action:
 * 'expand' | 'collapse', from: row, to: null }` after `onToggle`; `{ action:
 * 'child' | 'parent', from, to }` for a move, with `to: null` when the target
 * refused focus. Chain it after navigation: `keyRove(e) || treeBranch(e, …)`.
 */
export const treeBranch = (
  e: KeyRoveEvent,
  options: TreeBranchOptions,
): TreeBranchResult | null => {
  if (e.defaultPrevented || e.isComposing || editableField(e)) return null;

  const right = matchesCombo(e, 'ArrowRight');

  if (!right && !matchesCombo(e, 'ArrowLeft')) return null;

  const group = readGroups(options).at(
    e.target as Element | null,
    e.currentTarget,
  );
  const row = group?.focused;

  if (!group || !row) return null;

  const opens = right !== isRtl(group.root);
  const open = (options.expanded ?? ariaExpanded)(row);

  if (open === !opens) {
    e.preventDefault();
    options.onToggle(row, opens);

    return { action: opens ? 'expand' : 'collapse', from: row, to: null };
  }

  if (opens && open === null) return null;

  // `own`, not `items`: a disabled folder still parents the rows after it.
  const rows = group.own;
  const index = rows.indexOf(row);
  const depth = options.level ?? depthInside(group.root);
  const walk = opens
    ? descendants(rows.slice(index + 1), depth(row), depth)
    : ancestors(rows.slice(0, index), depth(row), depth);
  const { to, retarget } = walkOn(walk, group.isNavigable);

  if (!to) return null;

  return group.move({
    e,
    action: opens ? 'child' : 'parent',
    from: row,
    to,
    retarget,
    onMove: options.onMove,
  });
};
