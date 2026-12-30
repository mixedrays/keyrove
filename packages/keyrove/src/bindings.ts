// The only layer where reading direction matters: it picks the default key of
// an unset inline-axis move. Explicit bindings are never flipped.

import { keyAttributes } from './keyAttributes.js';
import { matchesCombo } from './utils/matchesCombo.js';
import type { ExplicitBinding, FocusKey, Layout } from './internalTypes.js';
import type {
  BoundaryAction,
  KeyRoveEvent,
  KnownCode,
  StrideAction,
} from './types.js';

type Binding =
  | { combo: string; intent: StrideAction | BoundaryAction }
  | { combo: string; intent: 'focus'; target: Element };

export type BuildBindingsArgs = {
  explicit: ExplicitBinding;
  layout: Layout;
  /** Called only when an unbound inline-axis `next`/`prev` default could flip. */
  rtl: () => boolean;
  /** Adds a Shift variant to each default. */
  extend?: boolean;
};

// A tuple rather than an object, so the table minifies to its values.
type DefaultRow = [
  intent: StrideAction,
  combo: KnownCode | `ctrl+${KnownCode}` | `${KnownCode}, ${KnownCode}`,
];

type StrideArrows = [prev: DefaultRow[1], next: DefaultRow[1]];

// No default key: in the table only where a root binds them.
const BOUNDARY: BoundaryAction[] = ['exit', 'enter'];

const GRID_ROWS: DefaultRow[] = [
  ['prevRow', 'ArrowUp'],
  ['nextRow', 'ArrowDown'],
  ['homeRow', 'Home'],
  ['endRow', 'End'],
  ['home', 'ctrl+Home'],
  ['end', 'ctrl+End'],
];
const LIST_ROWS: DefaultRow[] = [
  ['home', 'Home'],
  ['end', 'End'],
];

const STRIDE_ARROWS: Record<
  Layout['orientation'],
  [ltr: StrideArrows, rtl: StrideArrows]
> = {
  vertical: [
    ['ArrowUp', 'ArrowDown'],
    ['ArrowUp', 'ArrowDown'],
  ],
  horizontal: [
    ['ArrowLeft', 'ArrowRight'],
    ['ArrowRight', 'ArrowLeft'],
  ],
  both: [
    ['ArrowUp, ArrowLeft', 'ArrowDown, ArrowRight'],
    ['ArrowUp, ArrowRight', 'ArrowDown, ArrowLeft'],
  ],
};

// Mirrors the documented keys table.
const defaultTable = (
  { kind, orientation }: Layout,
  flip: boolean,
): DefaultRow[] => {
  const [prev, next] = STRIDE_ARROWS[orientation][flip ? 1 : 0];

  return [
    ['prev', prev],
    ['next', next],
    ...(kind === 'grid' ? GRID_ROWS : LIST_ROWS),
    ['pageUp', 'PageUp'],
    ['pageDown', 'PageDown'],
  ];
};

const DEFAULT_CODES = /^(Arrow|Home|End|Page)/;
const MOVES = /* @__PURE__ */ Object.keys(
  keyAttributes,
) as (keyof typeof keyAttributes)[];

// May say yes where no table then matches, never the reverse: a "no" lets
// the caller skip reading the layout.
const couldMove = (e: KeyRoveEvent, explicit: ExplicitBinding) =>
  DEFAULT_CODES.test(e.code) ||
  MOVES.some((intent) => {
    const combo = explicit(intent);

    return !!combo && combo.includes(e.code) && matchesCombo(e, combo);
  });

// A list's ends also take Ctrl+Shift, the APG listbox's range keys; a bare
// Ctrl+Home still moves nothing there.
const withShift = (
  intent: StrideAction,
  combo: string,
  kind: Layout['kind'],
): string => {
  const isListEnd = kind === 'list' && (intent === 'home' || intent === 'end');
  const shiftable = isListEnd ? `${combo}, ctrl+${combo}` : combo;

  return `${combo}, ${shiftable.replace(/(^|, )/g, '$1shift+')}`;
};

/**
 * The first entry matching a press claims it, so order is precedence: explicit
 * root bindings, then defaults of unbound moves. `none` matches no press, yet
 * still replaces its default, leaving that key to the browser.
 */
export const buildBindings = ({
  explicit,
  layout,
  rtl,
  extend,
}: BuildBindingsArgs): Binding[] => {
  // Direction is read only when a default could flip.
  const flip =
    layout.orientation !== 'vertical' &&
    !(explicit('next') && explicit('prev')) &&
    rtl();
  const rebound: Binding[] = [];
  const defaults: Binding[] = [];

  for (const [intent, fallback] of defaultTable(layout, flip)) {
    const combo = explicit(intent);

    if (!combo) {
      defaults.push({
        combo: extend ? withShift(intent, fallback, layout.kind) : fallback,
        intent,
      });
    } else {
      rebound.push({ combo, intent });
    }
  }

  for (const intent of BOUNDARY) {
    const combo = explicit(intent);

    if (combo) {
      rebound.push({ combo, intent });
    }
  }

  return [...rebound, ...defaults];
};

// An element's own key is the most specific declaration. `config.layout`,
// which `auto` reads off the page, is read only past `couldMove`.
export const findBinding = (
  e: KeyRoveEvent,
  config: BuildBindingsArgs,
  focus: readonly FocusKey[],
): Binding | undefined => {
  const matches = ({ combo }: { combo: string }) => matchesCombo(e, combo);
  const focusKey = focus.find(matches);

  if (focusKey) return { intent: 'focus', ...focusKey };

  return couldMove(e, config.explicit)
    ? buildBindings(config).find(matches)
    : undefined;
};
