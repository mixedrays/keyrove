// Each setting is read field by field, options first, then the root's
// attribute, so markup and options mix freely.

import {
  KEYROVE_ATTR_EXTEND,
  KEYROVE_ATTR_FIELD_EDGES,
  KEYROVE_ATTR_LOOP,
  KEYROVE_ATTR_ORIENTATION,
  KEYROVE_ATTR_PAGE_LENGTH,
} from '../attributes.js';
import { keyAttributes } from '../keyAttributes.js';
import {
  count,
  hasEnabledAttribute,
  parseAttributeInt,
  readAttribute,
} from '../utils/attributeValues.js';
import { isComboSet } from '../utils/matchesCombo.js';
import { readColumns } from './columns.js';
import { isRtl } from './direction.js';
import type { ExplicitBinding, GroupConfig, Layout } from '../internalTypes.js';
import type { GroupOptions } from '../types.js';
import type { ConfigGroup } from './columns.js';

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
