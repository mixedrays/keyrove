import type {
  ActionResult,
  BoundaryAction,
  GroupOptions,
  KeyRoveEvent,
  StrideAction,
} from './types.js';

export type GroupConfig = {
  /** Read on first ask: with `auto`, it reads the page's layout. */
  readonly layout: Layout;
  explicit: ExplicitBinding;
  rtl: () => boolean;
  pageLength: number;
  extend: boolean;
  fieldEdges: boolean;
};

// `orientation` picks only the default arrows for `next`/`prev`.
export type Layout = {
  kind: 'list' | 'grid';
  cols: number;
  orientation: NonNullable<GroupOptions['orientation']>;
  loop: boolean;
};

// Nullish where the move keeps its default key; `none` where it has no key.
export type ExplicitBinding = (
  intent: StrideAction | BoundaryAction,
) => string | null | undefined;

export type FocusKey = {
  combo: string;
  target: Element;
};

export type IsRoot = (element: Element) => boolean;
export type IsRoving = (from: Element) => boolean;

/**
 * One group, resolved for one call. Each answer is read lazily and kept. The
 * two tests take no `this`, so they can be passed as callbacks.
 */
export type Group = {
  /** A root, the listener's element, or a shadow root (no attributes). */
  readonly root: Element;
  /** In DOM order. Nested, skipped and disabled items keep their place. */
  readonly all: Element[];
  /** `all` less the disabled ones. */
  readonly items: Element[];
  /** The innermost own item around focus, else a nested root's. */
  readonly focused: Element | null;
  /** `all` less a nested root's. */
  readonly own: Element[];
  /** The own items one stop is shared across. */
  readonly roving: Element[];
  /** The first enabled own item that {@link Group.holdsStop}. */
  readonly stop: Element | null;
  /** The first navigable roving item the preferred test matches. */
  readonly preferred: Element | null;
  /** Neither skipped nor disabled. */
  isNavigable: (item: Element) => boolean;
  /** Roving and `tabindex="0"`. */
  holdsStop: (item: Element) => boolean;
  /** Writes only changed attributes; a nested group's stop is left alone. */
  placeStop(stop: Element | null): void;
  /**
   * The item a move onto `to` takes the stop from: the one holding it, else
   * `from` where it is roving too. `null` where `to` carries no stop.
   */
  stopFor(to: Element, from: Element | null): Element | null;
  /** Takes the stop of the group `to` is in; any other group keeps its own. */
  move<Action extends string, Fields extends object = object>(
    move: MoveArgs<Action, Fields>,
  ): ActionResult<Action> & Fields;
};

export type GroupReader = {
  /**
   * The nearest root at or above `target`, else the listener's element.
   * Resolving from the target lets one listener serve several groups.
   */
  at: (
    target: Element | null | undefined,
    listener: EventTarget | null | undefined,
  ) => Group | null;
  of: (root: Element | ShadowRoot) => Group;
  /** `null` for `reach` (the listener's element) itself, or anything outside it. */
  around: (element: Element, reach: Element) => Group | null;
  inside: (item: Element) => Group | null;
  /**
   * Lands on `to` wherever it is. A roving item takes the stop of the group
   * above it, else of the listener's element.
   */
  land<Action extends string, Fields extends object = object>(
    move: MoveArgs<Action, Fields>,
    listener: EventTarget | null | undefined,
  ): ActionResult<Action> & Fields;
};

export type MoveArgs<Action extends string, Fields extends object = object> = {
  /** Absent for a move made from code. */
  e?: Pick<KeyRoveEvent, 'preventDefault'>;
  action: Action;
  from: Element | null;
  to: Element | null | undefined;
  /** Where to go in turn when `to` refuses focus. Without it a refusal ends the move. */
  rest?: Iterator<Element, undefined>;
  /** Where to collapse the caret of a text field `to`, once it holds focus. */
  caret?: (field: Element) => 'start' | 'end';
  /** Added to the result, such as `keyRove`'s `extend`. */
  fields?: Fields;
  onMove?: (
    move: ActionResult<Action> & NoInfer<Fields> & { to: Element },
  ) => void;
};
