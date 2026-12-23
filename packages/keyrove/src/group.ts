import {
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_PREFERRED,
  KEYROVE_ATTR_ROOT,
  KEYROVE_ATTR_ROVING_TABINDEX,
  KEYROVE_ATTR_SKIP,
} from './attributes.js';
import {
  innerRoot,
  itemAround,
  outerRoot,
  ownerRoot,
  rootAt,
} from './nesting.js';
import { hasCaret, hasEnabledAttribute } from './utils.js';
import type {
  ActionResult,
  Group,
  GroupReader,
  IsPreferred,
  IsRoot,
  IsRoving,
  IsSkipped,
  MoveArgs,
  ReadItems,
  RovingTabindexOptions,
} from './types.js';

const attributeRoot: IsRoot = (element) =>
  hasEnabledAttribute(element, KEYROVE_ATTR_ROOT);

const attributeItems: ReadItems = (root) =>
  Array.from(root.querySelectorAll(`[${KEYROVE_ATTR_ITEM}]`)).filter((item) =>
    hasEnabledAttribute(item, KEYROVE_ATTR_ITEM),
  );

const attributeRoving: IsRoving = (from) =>
  hasEnabledAttribute(from, KEYROVE_ATTR_ROVING_TABINDEX);

export const attributeSkip: IsSkipped = (element) =>
  hasEnabledAttribute(element, KEYROVE_ATTR_SKIP);

const attributePreferred: IsPreferred = (item) =>
  hasEnabledAttribute(item, KEYROVE_ATTR_PREFERRED);

// A shadow root handed to `rove` is asked too, and has no `matches`.
const rootTest = ({ root }: RovingTabindexOptions): IsRoot =>
  root ? (element) => !!element.matches?.(root) : attributeRoot;

const itemsReader = ({ items }: RovingTabindexOptions): ReadItems => {
  if (!items) return attributeItems;

  if (typeof items === 'string') {
    return (root) => Array.from(root.querySelectorAll(items));
  }

  return items;
};

const skipTest = ({ skip }: RovingTabindexOptions): IsSkipped => {
  if (!skip) return attributeSkip;

  return typeof skip === 'string' ? (element) => element.matches(skip) : skip;
};

const preferredTest = ({ preferred }: RovingTabindexOptions): IsPreferred => {
  if (!preferred) return attributePreferred;

  return typeof preferred === 'string'
    ? (item) => item.matches(preferred)
    : preferred;
};

const rovingTest = ({ rovingTabindex }: RovingTabindexOptions): IsRoving =>
  rovingTabindex === undefined ? attributeRoving : () => rovingTabindex;

/** Inside a shadow root the document sees only the host, so ask the root. */
export const activeElementOf = (element: Element): Element | null =>
  (element.getRootNode() as Partial<DocumentOrShadowRoot>).activeElement ??
  null;

/**
 * `:focus-within`, asked of the tree: focus moves without mutating the DOM,
 * so a cached selector result can go stale where a walk cannot.
 */
export const holdsFocus = (element: Element): boolean => {
  const active = activeElementOf(element);

  return !!active && element.contains(active);
};

/**
 * `:disabled` covers controls in a `<fieldset disabled>`; the attribute
 * covers non-controls. `aria-disabled` elements still take focus.
 */
export const isDisabled = (element: Element) =>
  element.hasAttribute('disabled') || element.matches(':disabled');

export const NOT_EXTENDING = { extend: false };

const placeStop = (items: Element[], stop: Element | null) => {
  for (const item of items) {
    const tabindex = item === stop ? '0' : '-1';

    if (item.getAttribute('tabindex') !== tabindex) {
      item.setAttribute('tabindex', tabindex);
    }
  }
};

// Returns an undo that restores both `tabindex` values, absent included.
const carryStop = (from: Element, to: Element) => {
  const before = [from, to].map(
    (element) => [element, element.getAttribute('tabindex')] as const,
  );

  from.setAttribute('tabindex', '-1');
  to.setAttribute('tabindex', '0');

  return () => {
    for (const [element, value] of before) {
      if (value === null) element.removeAttribute('tabindex');
      else element.setAttribute('tabindex', value);
    }
  };
};

/**
 * Call only once the press is the handler's own: `preventDefault` is
 * unconditional. A `to` refusing focus (inert, hidden) gets its stop put back
 * and the walk goes on via `retarget`.
 */
const land = <Action extends string, Fields extends object>(
  {
    e,
    action,
    from,
    to,
    retarget,
    caret,
    fields,
    onMove,
  }: MoveArgs<Action, Fields>,
  isNavigable: (item: Element) => boolean,
  groupOf: (to: Element) => Group | null,
): ActionResult<Action> & Fields => {
  // Left out only where `Fields` is its default, so nothing is missing.
  const extra = fields as Fields;

  e?.preventDefault();

  let refused: Set<Element> | undefined;

  // A `retarget` handing back a refused item would loop forever.
  while (to && !(to === from && holdsFocus(to)) && !refused?.has(to)) {
    // Stop before focus: `tabindex="0"` is what makes a bare item focusable.
    const stop = groupOf(to)?.stopFor(to, from);
    const putBack = stop && stop !== to ? carryStop(stop, to) : undefined;
    const before = activeElementOf(to);

    (to as HTMLElement).focus();

    // `focus()` fails silently, and `to` may already have been around focus.
    if (holdsFocus(to) && (before === to || activeElementOf(to) !== before)) {
      if (caret && hasCaret(to)) {
        const offset = caret(to) === 'end' ? to.value.length : 0;
        to.setSelectionRange(offset, offset);
      }

      const move = { action, from, to, ...extra };
      onMove?.(move);

      return move;
    }

    putBack?.();

    if (!retarget) break;

    const passed = (refused ??= new Set());
    passed.add(to);
    to = retarget((item) => !passed.has(item) && isNavigable(item));
  }

  return { action, from, to: null, ...extra };
};

type Readings = {
  isRoot: IsRoot;
  readItems: ReadItems;
  isRoving: IsRoving;
  isPreferred: IsPreferred;
  isNavigable: (item: Element) => boolean;
  holdsStop: (item: Element) => boolean;
  of: (root: Element | ShadowRoot) => Group;
};

// A class, not an object literal: getters live on the prototype, so resolving
// a group allocates one object per keypress.
class ResolvedGroup implements Group {
  readonly root: Element;
  readonly isNavigable: (item: Element) => boolean;
  readonly holdsStop: (item: Element) => boolean;
  private readonly readings: Readings;
  // `undefined` until first asked for.
  private read: Element[] | undefined = undefined;
  private sequence: Element[] | undefined = undefined;
  private focus: Element | null | undefined = undefined;
  private owned: Element[] | undefined = undefined;
  private shared: Element[] | undefined = undefined;
  private holder: Element | null | undefined = undefined;
  private preference: Element | null | undefined = undefined;

  constructor(root: Element | ShadowRoot, readings: Readings) {
    // A shadow root is read as a root with no attributes.
    this.root = root as Element;
    this.readings = readings;
    this.isNavigable = readings.isNavigable;
    this.holdsStop = readings.holdsStop;
  }

  get all() {
    return (this.read ??= this.readings.readItems(this.root));
  }

  private isOwn(item: Element) {
    return ownerRoot(item, this.root, this.readings.isRoot) === this.root;
  }

  get items() {
    return (this.sequence ??= this.all.filter((item) => !isDisabled(item)));
  }

  get focused() {
    if (this.focus === undefined) {
      const { root } = this;
      const active = activeElementOf(root);
      const tree = root.getRootNode();

      // An item in another tree, such as a nested shadow root, holds focus by
      // that tree's own active element.
      this.focus =
        active && root.contains(active)
          ? itemAround(
              this.items,
              active,
              (item) => this.isOwn(item),
              (item) => item.getRootNode() !== tree && holdsFocus(item),
            )
          : null;
    }

    return this.focus;
  }

  get own() {
    // Not `items`, which keep a nested root's items; a nested stop is its own.
    return (this.owned ??= this.all.filter((item) => this.isOwn(item)));
  }

  get roving() {
    return (this.shared ??= this.own.filter(this.readings.isRoving));
  }

  get stop() {
    if (this.holder === undefined) {
      // Not `own`, which looks for the root around every item.
      this.holder =
        this.items.find((item) => this.holdsStop(item) && this.isOwn(item)) ??
        null;
    }

    return this.holder;
  }

  get preferred() {
    if (this.preference === undefined) {
      const { isPreferred } = this.readings;

      this.preference =
        this.roving.find(
          (item) => this.isNavigable(item) && isPreferred(item),
        ) ?? null;
    }

    return this.preference;
  }

  placeStop(stop: Element | null) {
    placeStop(this.roving, stop);
  }

  stopFor(to: Element, from: Element | null) {
    if (!this.readings.isRoving(to) || !this.items.includes(to)) return null;

    // `stop` passes over a disabled item, but one still gives its stop up.
    const holder = this.stop ?? this.roving.find(this.holdsStop);

    if (holder) return holder;

    return from && this.roving.includes(from) ? from : null;
  }

  move<Action extends string, Fields extends object = object>(
    move: MoveArgs<Action, Fields>,
  ): ActionResult<Action> & Fields {
    const { root, readings } = this;

    return land(move, readings.isNavigable, (to) => {
      const owner = ownerRoot(to, root, readings.isRoot);

      return owner === root ? this : readings.of(owner);
    });
  }
}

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
      land(move, readings.isNavigable, (to) => at(to.parentElement, listener)),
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
        rootTest(options),
        itemsReader(options),
        skipTest(options),
        rovingTest(options),
        preferredTest(options),
      );
