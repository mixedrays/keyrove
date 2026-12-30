import { KEYROVE_ATTR_COLS } from '../attributes.js';
import {
  count,
  parseAttributeInt,
  readAttribute,
} from '../utils/attributeValues.js';
import { boxOf } from './direction.js';
import type { GroupOptions } from '../types.js';

// `all` is read only by `auto` columns, so pass it as a lazy getter.
export type ConfigGroup = {
  readonly root: Element;
  readonly all: readonly Element[];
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

export const readColumns = (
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
