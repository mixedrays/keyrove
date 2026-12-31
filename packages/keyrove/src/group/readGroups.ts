import { innerRoot, outerRoot, rootAt } from '../nesting.js';
import { isDisabled } from './focus.js';
import { land } from './landing.js';
import {
  attributeItems,
  attributePreferred,
  attributeRoot,
  attributeRoving,
  attributeSkip,
  elementTest,
  itemsReader,
  rovingTest,
} from './readings.js';
import { ResolvedGroup } from './resolvedGroup.js';
import type { GroupReader, IsRoot, IsRoving } from '../internalTypes.js';
import type {
  IsPreferred,
  IsSkipped,
  ReadItems,
  RovingTabindexOptions,
} from '../types.js';
import type { Readings } from './resolvedGroup.js';

const createReader = (
  isRoot: IsRoot,
  readItems: ReadItems,
  isSkipped: IsSkipped,
  isRoving: IsRoving,
  isPreferred: IsPreferred,
): GroupReader => {
  const readings: Readings = {
    isRoot,
    readItems,
    isRoving,
    isPreferred,
    isNavigable: (item) => !isDisabled(item) && !isSkipped(item),
    holdsStop: (item) =>
      item.getAttribute('tabindex') === '0' && isRoving(item),
    of: (root) => new ResolvedGroup(root, readings),
  };

  const ofFound = (root: Element | null) => (root ? readings.of(root) : null);
  const at: GroupReader['at'] = (target, listener) =>
    ofFound(rootAt(target, listener, isRoot));

  return {
    at,
    of: readings.of,
    around: (element, reach) => ofFound(outerRoot(element, reach, isRoot)),
    inside: (item) => ofFound(innerRoot(item, isRoot)),
    land: (move, listener) =>
      land(move, (to) =>
        ofFound(rootAt(to, listener, isRoot, to.parentElement)),
      ),
  };
};

// Shared by every call that names none of the five readings.
const attributeReader = /* @__PURE__ */ createReader(
  attributeRoot,
  attributeItems,
  attributeSkip,
  attributeRoving,
  attributePreferred,
);

export const readGroups = (options: RovingTabindexOptions): GroupReader =>
  !options.root &&
  !options.items &&
  !options.skip &&
  !options.preferred &&
  options.rovingTabindex === undefined
    ? attributeReader
    : createReader(
        elementTest(options.root, attributeRoot),
        itemsReader(options),
        elementTest(options.skip, attributeSkip),
        rovingTest(options),
        elementTest(options.preferred, attributePreferred),
      );
