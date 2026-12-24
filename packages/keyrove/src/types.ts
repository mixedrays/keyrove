// Only the types re-exported from `index.ts` are public.

/**
 * The codes keyrove's own defaults use. Strict, so a typo is a compile error;
 * consumers get the wider {@link KeyRoveCode}.
 */
export type KnownCode =
  | 'ArrowUp'
  | 'ArrowDown'
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown';

/**
 * A `KeyboardEvent.code`. `(string & {})` keeps it assignable from the DOM's
 * and React's plain `string` while editors still complete keyrove's codes.
 */
export type KeyRoveCode = KnownCode | (string & {});

/**
 * One combo, `"ctrl+ArrowDown"`, or a comma-separated list, `"ArrowDown, KeyJ"`.
 * See `matchesCombo` for the grammar. Open like {@link KeyRoveCode}; not validated.
 */
export type KeyCombo = KnownCode | (string & {});

/**
 * Structural, so both DOM and React keyboard events fit without a React
 * dependency. Optional fields read as absent: not held, not composing, etc.
 */
export type KeyRoveEvent = {
  code: KeyRoveCode;
  target: EventTarget | null;
  currentTarget: EventTarget | null;
  preventDefault: () => void;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
  /**
   * Tells AltGr, which Windows reports as Ctrl+Alt, from a Ctrl+Alt command.
   * Narrowed to `'AltGraph'` so React's `ModifierKey` parameter fits.
   */
  getModifierState?: (key: 'AltGraph') => boolean;
  /** `KeyboardEvent.isComposing`: an IME owns every press mid-composition. */
  isComposing?: boolean;
  /** A press another handler already claimed is left alone. */
  defaultPrevented?: boolean;
  /** The produced character. Only typeahead reads it; bindings use `code`. */
  key?: string;
  /** Finds a field inside a shadow root, where `target` is the host. */
  composedPath?: () => EventTarget[];
  /** React's synthetic events have no `composedPath`; it is read here. */
  nativeEvent?: { composedPath?: () => EventTarget[] };
};

/**
 * A move from the focused position. `next`/`prev` are ±1 in DOM order, across
 * row ends in a grid. The `Row` actions exist only in grids; `nextRow` shifts
 * to the nearest navigable item if a last row below lacks the current column.
 */
export type StrideAction =
  | 'home'
  | 'end'
  | 'homeRow'
  | 'endRow'
  | 'next'
  | 'prev'
  | 'nextRow'
  | 'prevRow'
  | 'pageUp'
  | 'pageDown';

/**
 * `exit` to the group around a nested root, `enter` into the group inside an
 * item. No default key: Escape and Enter already mean something to the page.
 */
export type BoundaryAction = 'exit' | 'enter';

/**
 * Everything a keypress can resolve to. `focus` reaches an element by its own
 * `data-keyrove-focus-key`, from anywhere under the listener. `tabNext` and
 * `tabPrev` send Tab and Shift+Tab where the focused element's
 * `data-keyrove-tab-next` or `data-keyrove-tab-prev` says.
 */
export type MoveAction =
  StrideAction | BoundaryAction | 'focus' | 'tabNext' | 'tabPrev';

/**
 * `from` is the group's focused item, else the item holding its roving stop,
 * else null (for a focus key, the target's group). Three moves differ: a stride
 * action given the `from` option reports that item, or null if it is not one of
 * the group's, a focus key that jumps to a non-item reports null, and a Tab
 * redirect reports the focused element. `to` is null for a consumed no-op:
 * nowhere to go, no target takes focus, or the target is already focused.
 */
export type ActionResult<Action extends string> = {
  action: Action;
  from: Element | null;
  to: Element | null;
};

/** What `keyRove` returns for a consumed keypress. */
export type MoveResult = ActionResult<MoveAction> & {
  /**
   * Whether Shift was held on a stride action's key in a group with
   * `extend` set, so a widget extends its selection to `to`.
   */
  extend: boolean;
};

/** The argument `onMove` receives: a move that actually happened. */
export type Move = MoveResult & { to: Element };

/**
 * A group's settings in JavaScript. Each field falls back on its own to its
 * `data-keyrove-*` attribute, so options and markup mix freely.
 */
export type GroupOptions = {
  /**
   * A selector run inside the root, or a function. Defaults to the item
   * attribute. Disabled items are never navigable.
   */
  items?: string | ReadItems;
  /**
   * The selector a root answers to, matched at or above the event's target.
   * Defaults to the root attribute; either way the listener's element stands
   * in when nothing above the target matches.
   */
  root?: string;
  /**
   * Above 1 the group is a grid. `'auto'` counts the root's CSS grid tracks on
   * each keypress, else the items on a wrapping layout's first line.
   */
  cols?: number | 'auto';
  /** Whether `next`/`prev` wrap at the ends. Lists only. */
  loop?: boolean;
  /**
   * Which axis `next`/`prev` take their default arrows from. `'both'` gives
   * them the arrows of both axes. Lists only.
   */
  orientation?: 'horizontal' | 'vertical' | 'both';
  /** Rows per page jump — items, in a list. Defaults to 10. */
  pageLength?: number;
  /**
   * Whether each default key also answers with Shift added, for range
   * selection, and a list's Home and End with Ctrl+Shift too. The result's
   * `extend` says Shift was held. Explicit keys get no Shift variant.
   */
  extend?: boolean;
  /**
   * Whether a bare arrow leaves a text field at the caret's edge: ← and → when
   * nothing is selected and the caret is at the end they point to, ↑ and ↓
   * always from a single-line input. A move landing on a text field puts its
   * caret at the end the move pointed to.
   */
  fieldEdges?: boolean;
  /**
   * `{ next: 'ArrowDown, KeyJ', exit: 'Escape' }`. A move left out keeps its
   * attribute, then its default. `'none'` frees the default key.
   */
  keys?: Partial<Record<StrideAction | BoundaryAction, KeyCombo | 'none'>>;
  /**
   * {@link KeyCombo} → element, or a selector resolved within the listener's
   * reach. Replaces the focus-key attribute scan.
   */
  focusKeys?: Record<string, string | Element>;
  /**
   * Where Tab goes from the focused element: an element, a selector resolved
   * in its document or shadow root, or `null` to leave Tab to the browser.
   * Replaces the tab-next attribute read.
   */
  tabNext?: (focused: Element) => Element | string | null;
  /** Where Shift+Tab goes, as {@link GroupOptions.tabNext} does for Tab. */
  tabPrev?: (focused: Element) => Element | string | null;
  /** Which items a move passes over. Defaults to the skip attribute. */
  skip?: string | IsSkipped;
  /**
   * Which items the roving stop returns to when focus leaves the group, such
   * as `'[aria-selected="true"]'`: the first navigable roving one that
   * matches. Defaults to the preferred attribute.
   */
  preferred?: string | IsPreferred;
  /** One tab stop that follows focus, for the whole group. The attribute is per item. */
  rovingTabindex?: boolean;
};

/**
 * What `keyRove` and `rove` take: the group's settings, where a move starts,
 * whether it moves focus, and `onMove`.
 */
export type KeyRoveOptions = GroupOptions & {
  /**
   * The item a stride action starts from, such as a current item the app keeps
   * itself. `null`, or an element that isn't one of the group's items, enters
   * the group. Defaults to the focused item, then the item holding the stop.
   */
  from?: Element | null;
  /**
   * `false` makes a stride action report its item without focusing it or
   * writing `tabindex`, passing over inert and hidden items as focus would.
   * Every other action still moves focus. Defaults to `true`.
   */
  focus?: boolean;
  /**
   * Fired only when focus actually moved or, with `focus: false`, when there is
   * an item to move to.
   */
  onMove?: (move: Move) => void;
};

/**
 * {@link KeyRoveOptions} under its earlier name, kept for existing imports.
 *
 * @deprecated Use {@link KeyRoveOptions}. `Options` will be removed in the
 * next major version.
 */
export type Options = KeyRoveOptions;

/**
 * What `initRovingTabindex`, `followFocus` and `captureFocus` take: the
 * {@link GroupOptions} fields that decide a group's roving items, and which
 * one the stop returns to.
 */
export type RovingTabindexOptions = Pick<
  GroupOptions,
  'items' | 'root' | 'skip' | 'rovingTabindex' | 'preferred'
>;

/** Group settings that can be written as attributes on a root. */
export type RootAttributeOptions = Pick<
  GroupOptions,
  | 'cols'
  | 'loop'
  | 'orientation'
  | 'pageLength'
  | 'extend'
  | 'fieldEdges'
  | 'keys'
>;

/** Settings on one item, rather than on the whole group. */
export type ItemAttributeOptions = {
  skip?: boolean;
  preferred?: boolean;
  rovingTabindex?: boolean;
  focusKey?: KeyCombo;
  typeahead?: string;
  /** A selector: where Tab goes from this element. */
  tabNext?: string;
  /** A selector: where Shift+Tab goes from this element. */
  tabPrev?: string;
};

/** The attribute spelling of a camel-cased action. */
type KebabCase<S extends string> = S extends `${infer Head}${infer Tail}`
  ? `${Head extends Lowercase<Head> ? Head : `-${Lowercase<Head>}`}${KebabCase<Tail>}`
  : S;

export type KeyAttributeName =
  `data-keyrove-${KebabCase<keyof NonNullable<GroupOptions['keys']>>}-key`;

/** A spreadable root marker and the settings supplied to its builder. */
export type RootAttributes = {
  'data-keyrove-root': 'true';
  'data-keyrove-cols'?: string;
  'data-keyrove-loop'?: string;
  'data-keyrove-orientation'?: string;
  'data-keyrove-page-length'?: string;
  'data-keyrove-extend'?: string;
  'data-keyrove-field-edges'?: string;
} & Partial<Record<KeyAttributeName, string>>;

/** A spreadable item marker and the settings supplied to its builder. */
export type ItemAttributes = {
  'data-keyrove-item': 'true';
  'data-keyrove-skip'?: string;
  'data-keyrove-preferred'?: string;
  'data-keyrove-roving-tabindex'?: string;
  'data-keyrove-focus-key'?: string;
  'data-keyrove-typeahead'?: string;
  'data-keyrove-tab-next'?: string;
  'data-keyrove-tab-prev'?: string;
};

export type GroupConfig = {
  /** Read on first ask: with `auto`, it reads the page's layout. */
  readonly layout: Layout;
  explicit: ExplicitBinding;
  rtl: () => boolean;
  pageLength: number;
  extend: boolean;
  fieldEdges: boolean;
};

/**
 * The typeahead handler's options. The group fields match {@link GroupOptions},
 * so one object can serve both handlers.
 */
export type TypeaheadOptions = RovingTabindexOptions & {
  /** Falls back, when empty, to the typeahead attribute, then `textContent`. */
  label?: (item: Element) => string;
  /** Milliseconds of typing silence after which the buffer resets. Defaults to 500. */
  resetMs?: number;
  /**
   * How repeated characters match. `'prefix'` extends the prefix; `'cycle'`
   * moves each single-character press to the next item after the focused one
   * starting with it, wrapping, so repeats cycle. Defaults to `'prefix'`.
   */
  matchMode?: 'prefix' | 'cycle';
  /**
   * Whether accents and other combining marks are ignored on both sides of
   * the match, so "e" reaches "Émilie" and "É" reaches "emilie". Turn it off
   * where an accent tells two items apart. Defaults to `true`.
   */
  foldDiacritics?: boolean;
  /** Fired only when focus actually moved. */
  onMove?: (move: TypeaheadMove) => void;
};

/**
 * What a typeahead handler returns for a consumed keypress. `to` is null when
 * the match is already focused or a space typed mid-buffer matches nothing.
 */
export type TypeaheadResult = ActionResult<'typeahead'>;

/** The argument a typeahead `onMove` receives: a move that actually happened. */
export type TypeaheadMove = TypeaheadResult & { to: Element };

/**
 * The `onMove` argument when one config object serves `keyRove`,
 * `createTypeahead` and `treeBranch`; {@link Move} alone fits only `keyRove`.
 */
export type AnyMove = Move | TypeaheadMove | TreeBranchMove;

/**
 * `treeBranch`'s options. The group fields match {@link GroupOptions}, so one
 * object can serve every handler.
 */
export type TreeBranchOptions = RovingTabindexOptions & {
  /**
   * Opens or closes a folder. keyrove writes no ARIA, so this updates
   * `aria-expanded` and shows or hides the folder's rows.
   */
  onToggle: (item: Element, open: boolean) => void;
  /**
   * Whether a row is an open folder, a closed one or a leaf (`null`). Defaults
   * to reading `aria-expanded`.
   */
  expanded?: (item: Element) => boolean | null;
  /**
   * A row's depth. Defaults to `aria-level`, then to one more than the number
   * of `role="group"` elements around the row inside the root.
   */
  level?: (item: Element) => number;
  /** Fired only when focus actually moved: to a child or to the parent. */
  onMove?: (move: TreeBranchMove) => void;
};

/**
 * What `treeBranch` returns for a consumed keypress. `to` is null for an
 * expand or a collapse, which leave focus on the row.
 */
export type TreeBranchResult = ActionResult<
  'expand' | 'collapse' | 'child' | 'parent'
>;

/** The argument a `treeBranch` `onMove` receives: a move that actually happened. */
export type TreeBranchMove = ActionResult<'child' | 'parent'> & { to: Element };

export type InitRovingTabindexOptions = RovingTabindexOptions & {
  /**
   * The item to hold the stop, such as a listbox's selected option; wins over
   * the preferred item, an existing stop and eligible items. Ignored unless a
   * navigable roving item, so nullish is fine.
   */
  initial?: Element | null;
  /**
   * Which items a fresh stop goes to before the others, such as
   * `':not([aria-disabled="true"])'`; arrows still reach the rest. An existing
   * stop on an item that isn't eligible moves unless focus is in it. Defaults
   * to every item.
   */
  eligible?: string | IsEligible;
};

// `orientation` picks only the default arrows for `next`/`prev`.
export type Layout = {
  kind: 'list' | 'grid';
  cols: number;
  orientation: NonNullable<GroupOptions['orientation']>;
  loop: boolean;
};

export type Binding =
  | { combo: string; intent: StrideAction | BoundaryAction }
  | { combo: string; intent: 'focus'; target: Element };

// Nullish where the move keeps its default key; `none` where it has no key.
export type ExplicitBinding = (
  intent: StrideAction | BoundaryAction,
) => string | null | undefined;

export type FocusKey = {
  combo: string;
  target: Element;
};

export type ReadItems = (root: Element) => Element[];
export type IsSkipped = (element: Element) => boolean;
export type IsPreferred = (item: Element) => boolean;
export type IsEligible = (item: Element) => boolean;
export type IsRoot = (element: Element) => boolean;
export type IsRoving = (from: Element) => boolean;

export type BuildBindingsArgs = {
  explicit: ExplicitBinding;
  layout: Layout;
  /** Called only when an unbound inline-axis `next`/`prev` default could flip. */
  rtl: () => boolean;
  /** Adds a Shift variant to each default. */
  extend?: boolean;
};

export type ResolveTargetArgs = {
  intent: StrideAction;
  elements: Element[];
  /** Index of the focused item, else of the stop, or -1 with neither. */
  fromIndex: number;
  layout: Layout;
  pageLength: number;
  /** Elements it rejects keep their place in the sequence and their grid cell. */
  isNavigable: (element: Element) => boolean;
};

export type ToggleTabIndexArgs = {
  root: Element | null | undefined;
  isActive: boolean;
};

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
