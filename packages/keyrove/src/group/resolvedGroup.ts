import { itemAround, ownerRoot } from '../nesting.js';
import { activeElementOf, holdsFocus, isDisabled } from './focus.js';
import { land } from './landing.js';
import { placeStop } from './stop.js';
import type { Group, IsRoot, IsRoving, MoveArgs } from '../internalTypes.js';
import type { ActionResult, IsPreferred, ReadItems } from '../types.js';

export type Readings = {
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
export class ResolvedGroup implements Group {
  readonly root: Element;
  readonly isNavigable: (item: Element) => boolean;
  readonly holdsStop: (item: Element) => boolean;
  private readonly readings: Readings;
  // `undefined` until first asked for.
  private read?: Element[];
  private sequence?: Element[];
  private focus?: Element | null;
  private owned?: Element[];
  private shared?: Element[];
  private holder?: Element | null;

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
      const tree = root.getRootNode() as Partial<ShadowRoot>;
      const target = root.contains(active) ? active : null;

      // An item in another tree, such as a nested shadow root or the light DOM
      // of a slot, holds focus by that tree's own active element.
      this.focus =
        target || tree.host
          ? itemAround(
              this.items,
              target,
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
    // Asked again at each refusal, so a scan every time would be quadratic.
    if (this.holder === undefined) {
      // Not `own`, which looks for the root around every item.
      this.holder =
        this.items.find((item) => this.holdsStop(item) && this.isOwn(item)) ??
        null;
    }

    return this.holder;
  }

  get preferred() {
    const { isPreferred } = this.readings;

    return (
      this.roving.find((item) => this.isNavigable(item) && isPreferred(item)) ??
      null
    );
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

    return land(move, (to) => {
      const owner = ownerRoot(to, root, readings.isRoot);

      return owner === root ? this : readings.of(owner);
    });
  }
}
