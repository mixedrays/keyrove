// Pure stride arithmetic. Reading direction never reaches this layer; the
// binding table resolves it.

import type {
  Group,
  GroupConfig,
  ResolveTargetArgs,
  StrideAction,
} from './types.js';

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

/**
 * `retarget` resumes the walk with a stricter test. Since the test only
 * grows stricter, resuming lands where restarting would, in one pass.
 */
export const walkOn = (
  walk: (
    isNavigable: (item: Element) => boolean,
  ) => Iterator<Element, null | undefined>,
  isNavigable: (item: Element) => boolean,
) => {
  let test = isNavigable;
  const targets = walk((item) => test(item));

  return {
    to: targets.next().value,
    retarget: (stricter: (item: Element) => boolean) => {
      test = stricter;

      return targets.next().value;
    },
  };
};

// Tests each item only when reached, so a test that grows stricter mid-walk
// is honoured.
function* scan(
  elements: Element[],
  i: number,
  step: number,
  isNavigable: ResolveTargetArgs['isNavigable'],
): Generator<Element, undefined> {
  for (; i >= 0 && i < elements.length; i += step) {
    if (isNavigable(elements[i])) yield elements[i];
  }
}

/**
 * Yields the move's destination, then fallbacks for when it refuses focus.
 * Returns `null` for a move stopped at an edge, `undefined` for one that
 * goes by the group's ends and found none.
 */
export function* walkTargets({
  intent,
  elements,
  fromIndex,
  layout: { kind, cols, loop },
  pageLength,
  isNavigable,
}: ResolveTargetArgs): Generator<Element, null | undefined> {
  const lastIndex = elements.length - 1;
  const walk = (i: number, step: number, sequence = elements) =>
    scan(sequence, i, step, isNavigable);
  const first = () => walk(0, 1);
  const last = () => walk(lastIndex, -1);

  if (fromIndex < 0) {
    const entry = ENTRY[intent];

    return entry ? yield* entry === 'first' ? first() : last() : null;
  }

  switch (intent) {
    // A grid never wraps, per the APG grid pattern.
    case 'next':
      yield* walk(fromIndex + 1, 1);
      return loop && kind !== 'grid' ? yield* first() : null;
    case 'prev':
      yield* walk(fromIndex - 1, -1);
      return loop && kind !== 'grid' ? yield* last() : null;
    case 'nextRow': {
      yield* walk(fromIndex + cols, cols);
      const lastRowLacksColumn = fromIndex % cols > lastIndex % cols;
      if (lastRowLacksColumn) {
        const lastRow = elements.slice(lastIndex - (lastIndex % cols));
        yield* walk(lastRow.length - 1, -1, lastRow);
      }
      return null;
    }
    case 'prevRow':
      yield* walk(fromIndex - cols, -cols);
      return null;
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
      return null;
    }
    // A page jump travels as far as possible: overshooting clamps to the end.
    case 'pageUp':
    case 'pageDown': {
      const direction = intent === 'pageUp' ? -1 : 1;
      const landing = fromIndex + pageLength * cols * direction;

      if (landing >= 0 && landing <= lastIndex) {
        yield* walk(landing, cols * direction);
      }
      return yield* direction < 0 ? first() : last();
    }
  }
}

/**
 * An arrow with no item focused. It lands on the stop at `fromIndex` before
 * stepping on, since a stop without focus isn't visible.
 */
export function* walkEntry(
  move: ResolveTargetArgs,
): Generator<Element, null | undefined> {
  const { elements, fromIndex, isNavigable } = move;

  if (fromIndex >= 0) {
    if (isNavigable(elements[fromIndex])) yield elements[fromIndex];
    yield* walkTargets(move);
  }

  return yield* walkTargets({ ...move, fromIndex: -1 });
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

/** Resumed with a stricter test when a target refuses focus. */
export const walkStride = (
  intent: StrideAction,
  from: Element | null,
  group: Pick<Group, 'all' | 'items' | 'isNavigable'>,
  { layout, pageLength }: Pick<GroupConfig, 'layout' | 'pageLength'>,
  walk: typeof walkTargets,
) => {
  // On screen a disabled cell still takes up its column.
  const elements = layout.kind === 'grid' ? group.all : group.items;
  const fromIndex = from ? elements.indexOf(from) : -1;

  return walkOn(
    (isNavigable) =>
      walk({
        intent,
        elements,
        fromIndex,
        layout,
        pageLength,
        isNavigable,
      }),
    group.isNavigable,
  );
};
