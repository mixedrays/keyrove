// Each setting is read field by field, options first, then the root's
// attribute, so markup and options mix freely.

import {
  KEYROVE_ATTR_COLS,
  KEYROVE_ATTR_EXTEND,
  KEYROVE_ATTR_FIELD_EDGES,
  KEYROVE_ATTR_FOCUS_KEY,
  KEYROVE_ATTR_LOOP,
  KEYROVE_ATTR_ORIENTATION,
  KEYROVE_ATTR_PAGE_LENGTH,
} from './attributes.js';
import { attributeSkip, isDisabled } from './group.js';
import { keyAttributes } from './keyAttributes.js';
import {
  count,
  hasEnabledAttribute,
  isComboSet,
  isSelector,
  parseAttributeInt,
  readAttribute,
} from './utils.js';
import type {
  ExplicitBinding,
  FocusKey,
  GroupConfig,
  GroupOptions,
  Layout,
} from './types.js';

// `all` is read only by `auto` columns, so pass it as a lazy getter.
type ConfigGroup = {
  readonly root: Element;
  readonly all: readonly Element[];
};

// `Node.DOCUMENT_FRAGMENT_NODE`, spelled out so reading it needs no global
// `Node`.
const DOCUMENT_FRAGMENT_NODE = 11;

export const shadowHost = (root: Node): Element | undefined =>
  root.nodeType === DOCUMENT_FRAGMENT_NODE
    ? (root as ShadowRoot).host
    : undefined;

// A shadow root has no box or style; its children lay out as the host's.
const boxOf = (root: Element): Element => shadowHost(root) ?? root;

// `dir` first, as the DOM resolves it and jsdom can read it; `dir="auto"`
// needs the browser, so it falls through to the computed style.
export const isRtl = (root: Element): boolean => {
  const box = boxOf(root);
  const dir = box.closest('[dir]')?.getAttribute('dir')?.toLowerCase();

  if (dir === 'rtl' || dir === 'ltr') return dir === 'rtl';

  return (
    typeof getComputedStyle !== 'undefined' &&
    getComputedStyle(box).direction === 'rtl'
  );
};

const TRACK = /^\d*\.?\d+px$/;

// The resolved value lists every track in px, `repeat(auto-fill, …)`
// included. Anything else (`none`, or unresolved with no layout) counts 1.
const countTracks = (root: Element): number => {
  if (typeof getComputedStyle === 'undefined') return 1;

  const tracks = getComputedStyle(boxOf(root))
    .getPropertyValue('grid-template-columns')
    .replace(/\[[^\]]*\]/g, ' ')
    .trim()
    .split(/\s+/);

  return tracks.every((track) => TRACK.test(track)) ? tracks.length : 1;
};

// A row scrolled under a sticky one overlaps it, but starts back at its left.
const sharesLine = (first: DOMRect, box: DOMRect | undefined): boolean =>
  !!box && box.top < first.bottom && box.left !== first.left;

// Stops at the first item starting below the first item's bottom, so items of
// different heights centred on one line count as that line. An item with no
// box (`display: none`, jsdom) ends the count.
const countFirstLine = (items: readonly Element[]): number => {
  const firstBox = (item: Element): DOMRect | undefined =>
    item.getClientRects()[0];
  const first = items[0] && firstBox(items[0]);

  if (!first || first.height === 0) return 1;

  let columns = 1;

  while (
    columns < items.length &&
    sharesLine(first, firstBox(items[columns]))
  ) {
    columns++;
  }

  return columns;
};

const countColumns = (group: ConfigGroup): number => {
  const tracks = countTracks(group.root);

  return tracks > 1 ? tracks : countFirstLine(group.all);
};

const readColumns = (
  group: ConfigGroup,
  cols: GroupOptions['cols'],
): number => {
  if (cols === 'auto') return countColumns(group);

  const option = count(cols);

  if (option) return option;

  const { root } = group;

  if (readAttribute(root, KEYROVE_ATTR_COLS)?.trim().toLowerCase() === 'auto') {
    return countColumns(group);
  }

  return parseAttributeInt(root, KEYROVE_ATTR_COLS, 1);
};

// A grid's `next`/`prev` axis is sideways, and it never wraps (APG grid).
const readLayout = (
  group: ConfigGroup,
  { cols, orientation, loop }: GroupOptions,
): Layout => {
  const { root } = group;
  const columns = readColumns(group, cols);

  if (columns > 1) {
    return {
      kind: 'grid',
      cols: columns,
      orientation: 'horizontal',
      loop: false,
    };
  }

  const declared =
    orientation ??
    readAttribute(root, KEYROVE_ATTR_ORIENTATION)?.trim().toLowerCase();

  return {
    kind: 'list',
    cols: 1,
    orientation:
      declared === 'horizontal' || declared === 'both' ? declared : 'vertical',
    loop: loop ?? hasEnabledAttribute(root, KEYROVE_ATTR_LOOP),
  };
};

// Move by move, so a `keys` object naming `next` leaves every other move to
// its attribute.
const readExplicitBinding =
  (root: Element, { keys }: GroupOptions): ExplicitBinding =>
  (intent) => {
    const option = keys?.[intent];

    if (isComboSet(option)) return option;

    const attribute = readAttribute(root, keyAttributes[intent]);

    return isComboSet(attribute) ? attribute : undefined;
  };

// Any other code would need escaping in a selector, so it scans every key.
const SELECTOR_SAFE = /^\w+$/;

const scanFocusKeys = (scope: Element, code: string) =>
  scope.querySelectorAll(
    SELECTOR_SAFE.test(code)
      ? `[${KEYROVE_ATTR_FOCUS_KEY}*="${code}"]`
      : `[${KEYROVE_ATTR_FOCUS_KEY}]`,
  );

/**
 * Reads only keys whose combo names `code`; they may still not match. A
 * `focusKeys` map replaces the attribute scan, which alone honours the skip
 * attribute. Disabled targets and selectors matching nothing drop out.
 */
export const readFocusKeys = (
  scope: Element,
  { focusKeys }: GroupOptions,
  code: string,
): FocusKey[] => {
  if (!code) return [];

  const find = (selector: string) =>
    isSelector(selector) ? scope.querySelector(selector) : null;
  const declared: { combo: string; target: Element | null }[] = focusKeys
    ? Object.entries(focusKeys)
        .filter(([combo]) => combo.includes(code))
        .map(([combo, target]) => ({
          combo,
          target: typeof target === 'string' ? find(target) : target,
        }))
    : Array.from(scanFocusKeys(scope, code))
        .map((target) => ({
          combo: target.getAttribute(KEYROVE_ATTR_FOCUS_KEY) ?? '',
          target,
        }))
        .filter(
          ({ combo, target }) => combo.includes(code) && !attributeSkip(target),
        );

  return declared.filter(
    (key): key is FocusKey => !!key.target && !isDisabled(key.target),
  );
};

// Focus keys are read apart (`readFocusKeys`): they span the listener's
// reach, not the root.
export const readConfig = (
  group: ConfigGroup,
  options: GroupOptions,
): GroupConfig => {
  let layout: Layout | undefined;

  return {
    // Lazy: `auto` reads the page's layout, which most presses never need.
    get layout() {
      return (layout ??= readLayout(group, options));
    },
    explicit: readExplicitBinding(group.root, options),
    rtl: () => isRtl(group.root),
    pageLength:
      count(options.pageLength) ??
      parseAttributeInt(group.root, KEYROVE_ATTR_PAGE_LENGTH, 10),
    extend:
      options.extend ?? hasEnabledAttribute(group.root, KEYROVE_ATTR_EXTEND),
    fieldEdges:
      options.fieldEdges ??
      hasEnabledAttribute(group.root, KEYROVE_ATTR_FIELD_EDGES),
  };
};
