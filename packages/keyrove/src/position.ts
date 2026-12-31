// Pure stride arithmetic. Reading direction never reaches this layer; the
// binding table resolves it.

import type { Layout } from './internalTypes.js';
import type { StrideAction } from './types.js';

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

// A row end has no row to go by, so it never enters.
const ENTRY: Record<StrideAction, 'first' | 'last' | null> = {
  home: 'first',
  next: 'first',
  nextRow: 'first',
  pageDown: 'first',
  end: 'last',
  prev: 'last',
  prevRow: 'last',
  pageUp: 'last',
  homeRow: null,
  endRow: null,
};

// By key, Home, End and page jumps move only within a group, never into one.
const KEY_ENTERS = /^(next|prev)/;

export function* scan(
  elements: Element[],
  i: number,
  step: number,
  isNavigable: ResolveTargetArgs['isNavigable'],
): Generator<Element, undefined> {
  for (; i >= 0 && i < elements.length; i += step) {
    if (isNavigable(elements[i])) yield elements[i];
  }
}

/** Yields the move's destination, then fallbacks for when it refuses focus. */
export function* walkTargets({
  intent,
  elements,
  fromIndex,
  layout: { kind, cols, loop },
  pageLength,
  isNavigable,
}: ResolveTargetArgs): Generator<Element, undefined> {
  const lastIndex = elements.length - 1;
  const walk = (i: number, step: number, sequence = elements) =>
    scan(sequence, i, step, isNavigable);
  const first = () => walk(0, 1);
  const last = () => walk(lastIndex, -1);

  if (fromIndex < 0) {
    const entry = ENTRY[intent];

    if (entry) yield* entry === 'first' ? first() : last();
    return;
  }

  switch (intent) {
    // A grid never wraps, per the APG grid pattern.
    case 'next':
      yield* walk(fromIndex + 1, 1);
      if (loop && kind !== 'grid') yield* first();
      return;
    case 'prev':
      yield* walk(fromIndex - 1, -1);
      if (loop && kind !== 'grid') yield* last();
      return;
    case 'nextRow': {
      yield* walk(fromIndex + cols, cols);
      const lastRowLacksColumn = fromIndex % cols > lastIndex % cols;
      if (lastRowLacksColumn) {
        const lastRow = elements.slice(lastIndex - (lastIndex % cols));
        yield* walk(lastRow.length - 1, -1, lastRow);
      }
      return;
    }
    case 'prevRow':
      yield* walk(fromIndex - cols, -cols);
      return;
    case 'home':
      return yield* first();
    case 'end':
      return yield* last();
    case 'homeRow':
    case 'endRow': {
      // A row of only skipped cells is a no-op, even if other rows have cells.
      const rowStart = fromIndex - (fromIndex % cols);
      const row = elements.slice(rowStart, rowStart + cols);

      yield* intent === 'homeRow'
        ? walk(0, 1, row)
        : walk(row.length - 1, -1, row);
      return;
    }
    // A page jump travels as far as possible: overshooting clamps to the end,
    // and never goes back past its start.
    case 'pageUp':
    case 'pageDown': {
      const direction = intent === 'pageUp' ? -1 : 1;
      const landing = fromIndex + pageLength * cols * direction;

      if (landing >= 0 && landing <= lastIndex) {
        yield* walk(landing, cols * direction);
      }
      return yield* walk(
        0,
        1,
        direction < 0
          ? elements.slice(0, fromIndex + 1)
          : elements.slice(fromIndex).reverse(),
      );
    }
  }
}

/**
 * A key with no item focused. An arrow lands on the stop at `fromIndex`
 * before stepping on, since a stop without focus isn't visible.
 */
export function* walkEntry(
  move: ResolveTargetArgs,
): Generator<Element, undefined> {
  const { intent, elements, fromIndex, isNavigable } = move;

  if (!KEY_ENTERS.test(intent)) return;

  if (fromIndex >= 0) {
    if (isNavigable(elements[fromIndex])) yield elements[fromIndex];
    yield* walkTargets(move);
  }

  yield* walkTargets({ ...move, fromIndex: -1 });
}

/**
 * A move from code with no item focused. It steps from the stop, since the
 * button asking takes focus back each time, and settles for it at an edge.
 */
export function* walkFromStop(
  move: ResolveTargetArgs,
): Generator<Element, undefined> {
  const { elements, fromIndex, isNavigable } = move;

  yield* walkTargets(move);

  if (fromIndex >= 0 && isNavigable(elements[fromIndex])) {
    yield elements[fromIndex];
  }
}
