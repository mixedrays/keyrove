import { describe, it, expect } from 'vitest';
import { walkStride, walkTargets } from '../../position';
import type { Layout, ResolveTargetArgs } from '../../types';
import { buildElements, idOf, isNavigable } from './testUtils';

const LIST: Layout = {
  kind: 'list',
  cols: 1,
  orientation: 'vertical',
  loop: false,
};
const LOOP: Layout = { ...LIST, loop: true };
const GRID: Layout = {
  kind: 'grid',
  cols: 3,
  orientation: 'horizontal',
  loop: false,
};

/**
 * The element an intent lands on, or `null`/`undefined` when there is nowhere
 * to go (a grid edge, an empty group): the first destination of its walk.
 */
const firstTarget = (args: ResolveTargetArgs): Element | null | undefined =>
  walkTargets(args).next().value;

type ResolveArgs = Pick<ResolveTargetArgs, 'intent' | 'fromIndex'> &
  Partial<ResolveTargetArgs>;

/** Resolves on a 4-item list with the default page length, unless overridden. */
const resolve = (args: ResolveArgs) =>
  firstTarget({
    elements: buildElements(4),
    layout: LIST,
    pageLength: 10,
    isNavigable,
    ...args,
  });

describe('walkTargets, the destination', () => {
  describe('entry', () => {
    it.each([LIST, LOOP])(
      'enters at the first element going forward, the last going back',
      (layout) => {
        expect(idOf(resolve({ intent: 'next', fromIndex: -1, layout }))).toBe(
          'e0',
        );
        expect(idOf(resolve({ intent: 'prev', fromIndex: -1, layout }))).toBe(
          'e3',
        );
      },
    );

    it.each([
      ['home', 'e0'],
      ['pageDown', 'e0'],
      ['end', 'e3'],
      ['pageUp', 'e3'],
    ] as const)('enters on %s at %s', (intent, id) => {
      expect(idOf(resolve({ intent, fromIndex: -1 }))).toBe(id);
    });

    it.each(['homeRow', 'endRow'] as const)(
      'does not enter on %s, with no row to go by',
      (intent) => {
        const layout = GRID;
        const elements = buildElements(9);

        expect(resolve({ intent, fromIndex: -1, elements, layout })).toBeNull();
      },
    );

    it('enters past skipped elements', () => {
      const elements = buildElements(4, [0]);

      expect(idOf(resolve({ intent: 'next', fromIndex: -1, elements }))).toBe(
        'e1',
      );
    });

    it('enters a grid at its first cell going forward, the last going back', () => {
      const elements = buildElements(8, [7]);
      const layout = GRID;

      expect(
        idOf(resolve({ intent: 'nextRow', fromIndex: -1, elements, layout })),
      ).toBe('e0');
      expect(
        idOf(resolve({ intent: 'prevRow', fromIndex: -1, elements, layout })),
      ).toBe('e6');
    });

    it('returns undefined for an empty group', () => {
      expect(
        resolve({ intent: 'next', fromIndex: -1, elements: [] }),
      ).toBeUndefined();
      expect(
        resolve({ intent: 'prev', fromIndex: -1, elements: [], layout: LOOP }),
      ).toBeUndefined();
    });
  });

  describe('home / end', () => {
    it('lands on the outermost navigable elements', () => {
      expect(idOf(resolve({ intent: 'home', fromIndex: 1 }))).toBe('e0');
      expect(idOf(resolve({ intent: 'end', fromIndex: 1 }))).toBe('e3');
    });

    it('steps past skipped elements at either end', () => {
      const elements = buildElements(4, [0, 3]);

      expect(idOf(resolve({ intent: 'home', fromIndex: 1, elements }))).toBe(
        'e1',
      );
      expect(idOf(resolve({ intent: 'end', fromIndex: 1, elements }))).toBe(
        'e2',
      );
    });

    it('lands nowhere when everything is skipped', () => {
      const elements = buildElements(3, [0, 1, 2]);

      expect(resolve({ intent: 'home', fromIndex: 1, elements })).toBeFalsy();
      expect(resolve({ intent: 'end', fromIndex: 1, elements })).toBeFalsy();
    });
  });

  describe('when every element is skipped', () => {
    // A skipped element is never a destination, not even as a group's end:
    // every move that goes by the ends has nowhere to land.
    const elements = buildElements(6, [0, 1, 2, 3, 4, 5]);

    it.each([
      ['a list', LIST],
      ['a looping list', LOOP],
      ['a grid', GRID],
    ])(
      'lands nowhere in %s, from nothing focused or a skipped item',
      (_, layout) => {
        for (const intent of [
          'next',
          'prev',
          'nextRow',
          'prevRow',
          'home',
          'end',
          'homeRow',
          'endRow',
          'pageUp',
          'pageDown',
        ] as const) {
          for (const fromIndex of [-1, 0, 2, 5]) {
            expect(
              resolve({ intent, fromIndex, elements, layout, pageLength: 1 }),
              `${intent} from ${fromIndex}`,
            ).toBeFalsy();
          }
        }
      },
    );
  });

  describe('next / prev in a list', () => {
    it('moves one position', () => {
      expect(idOf(resolve({ intent: 'next', fromIndex: 1 }))).toBe('e2');
      expect(idOf(resolve({ intent: 'prev', fromIndex: 1 }))).toBe('e0');
    });

    it('steps over skipped elements', () => {
      const elements = buildElements(4, [1, 2]);

      expect(idOf(resolve({ intent: 'next', fromIndex: 0, elements }))).toBe(
        'e3',
      );
      expect(idOf(resolve({ intent: 'prev', fromIndex: 3, elements }))).toBe(
        'e0',
      );
    });

    it('holds at the ends rather than wrapping', () => {
      expect(resolve({ intent: 'next', fromIndex: 3 })).toBeNull();
      expect(resolve({ intent: 'prev', fromIndex: 0 })).toBeNull();
    });

    it('wraps around the ends when looping', () => {
      const layout = LOOP;

      expect(idOf(resolve({ intent: 'next', fromIndex: 3, layout }))).toBe(
        'e0',
      );
      expect(idOf(resolve({ intent: 'prev', fromIndex: 0, layout }))).toBe(
        'e3',
      );
    });

    it('wraps to the first and last non-skipped element', () => {
      const elements = buildElements(4, [0, 3]);
      const layout = LOOP;

      expect(
        idOf(resolve({ intent: 'next', fromIndex: 2, elements, layout })),
      ).toBe('e1');
      expect(
        idOf(resolve({ intent: 'prev', fromIndex: 1, elements, layout })),
      ).toBe('e2');
    });

    it('does not wrap while a target still exists ahead', () => {
      const layout = LOOP;

      expect(idOf(resolve({ intent: 'next', fromIndex: 0, layout }))).toBe(
        'e1',
      );
      expect(idOf(resolve({ intent: 'prev', fromIndex: 3, layout }))).toBe(
        'e2',
      );
    });
  });

  describe('grid moves', () => {
    // 3 columns over 9 elements: e0 e1 e2 / e3 e4 e5 / e6 e7 e8
    const inGrid = (args: ResolveArgs) =>
      idOf(resolve({ elements: buildElements(9), layout: GRID, ...args }));

    it('moves a whole row', () => {
      expect(inGrid({ intent: 'nextRow', fromIndex: 4 })).toBe('e7');
      expect(inGrid({ intent: 'prevRow', fromIndex: 4 })).toBe('e1');
    });

    it('moves one cell, flowing across row ends', () => {
      expect(inGrid({ intent: 'next', fromIndex: 4 })).toBe('e5');
      expect(inGrid({ intent: 'prev', fromIndex: 4 })).toBe('e3');
      expect(inGrid({ intent: 'next', fromIndex: 2 })).toBe('e3');
    });

    it('steps further in the same direction over a skipped cell', () => {
      // 12 elements over 3 columns, so index 10 exists to step on to
      const elements = buildElements(12, [7]);

      expect(inGrid({ intent: 'nextRow', fromIndex: 4, elements })).toBe('e10');
    });

    it('returns null when every cell beyond the skipped one is off the end', () => {
      const elements = buildElements(9, [7]);

      expect(
        resolve({ intent: 'nextRow', fromIndex: 4, elements, layout: GRID }),
      ).toBeNull();
    });

    it('returns null at the edge instead of wrapping', () => {
      const edge = (args: ResolveArgs) =>
        resolve({ elements: buildElements(9), layout: GRID, ...args });

      expect(edge({ intent: 'nextRow', fromIndex: 7 })).toBeNull();
      expect(edge({ intent: 'prevRow', fromIndex: 1 })).toBeNull();
      expect(edge({ intent: 'next', fromIndex: 8 })).toBeNull();
      expect(edge({ intent: 'prev', fromIndex: 0 })).toBeNull();
    });

    it('lands on the first and last non-skipped cell of the row', () => {
      const elements = buildElements(9, [3]);

      expect(inGrid({ intent: 'homeRow', fromIndex: 5, elements })).toBe('e4');
      expect(inGrid({ intent: 'endRow', fromIndex: 4, elements })).toBe('e5');
    });

    it('returns null for a row end when the whole row is skipped', () => {
      const elements = buildElements(9, [3, 4, 5]);
      const layout = GRID;

      expect(
        resolve({ intent: 'homeRow', fromIndex: 4, elements, layout }),
      ).toBeNull();
      expect(
        resolve({ intent: 'endRow', fromIndex: 4, elements, layout }),
      ).toBeNull();
    });
  });

  describe('a short last row', () => {
    // 3 columns over 10 elements: e0 e1 e2 / e3 e4 e5 / e6 e7 e8 / e9
    const nextRow = (fromIndex: number, elements = buildElements(10)) =>
      resolve({ intent: 'nextRow', fromIndex, elements, layout: GRID });

    it.each([7, 8])(
      'moves from e%s, whose column the last row lacks, to the last row',
      (fromIndex) => {
        expect(idOf(nextRow(fromIndex))).toBe('e9');
      },
    );

    it('passes skipped cells in the column before trying the last row', () => {
      expect(idOf(nextRow(4, buildElements(10, [7])))).toBe('e9');
    });

    it('reaches the last row from higher up when the rest of the column is skipped', () => {
      expect(idOf(nextRow(2, buildElements(10, [5, 8])))).toBe('e9');
    });

    it('tries the last row from its end, past skipped cells', () => {
      expect(idOf(nextRow(8, buildElements(11, [10])))).toBe('e9');
    });

    it('returns null when the whole last row is skipped', () => {
      expect(nextRow(8, buildElements(11, [9, 10]))).toBeNull();
    });

    it('keeps the column when the last row has it', () => {
      expect(idOf(nextRow(7, buildElements(11)))).toBe('e10');
    });

    it('returns null rather than changing column when the cell below is skipped', () => {
      expect(nextRow(7, buildElements(11, [10]))).toBeNull();
    });

    it.each([9, 10])('returns null from e%s in the last row', (fromIndex) => {
      expect(nextRow(fromIndex, buildElements(11))).toBeNull();
    });

    it('moves up from the last row in the same column', () => {
      expect(
        idOf(
          resolve({
            intent: 'prevRow',
            fromIndex: 10,
            elements: buildElements(11),
            layout: GRID,
          }),
        ),
      ).toBe('e7');
    });
  });

  describe('page moves', () => {
    it('moves a full page', () => {
      const elements = buildElements(10);
      const pageLength = 3;

      expect(
        idOf(
          resolve({ intent: 'pageDown', fromIndex: 0, elements, pageLength }),
        ),
      ).toBe('e3');
      expect(
        idOf(resolve({ intent: 'pageUp', fromIndex: 6, elements, pageLength })),
      ).toBe('e3');
    });

    it('pages a grid by rows', () => {
      const elements = buildElements(12);

      expect(
        idOf(
          resolve({
            intent: 'pageDown',
            fromIndex: 1,
            elements,
            layout: GRID,
            pageLength: 2,
          }),
        ),
      ).toBe('e7');
    });

    it('keeps the column in a grid past a skipped cell it would have landed on', () => {
      const page = (intent: 'pageUp' | 'pageDown', fromIndex: number) =>
        idOf(
          resolve({
            intent,
            fromIndex,
            elements: buildElements(12, [4, 7]),
            layout: GRID,
            pageLength: 2,
          }),
        );

      expect(page('pageDown', 1)).toBe('e10');
      expect(page('pageUp', 10)).toBe('e1');
    });

    it('clamps to the last element when it overshoots the end', () => {
      expect(idOf(resolve({ intent: 'pageDown', fromIndex: 2 }))).toBe('e3');
    });

    it('clamps to the first element when it overshoots the start', () => {
      expect(idOf(resolve({ intent: 'pageUp', fromIndex: 1 }))).toBe('e0');
    });

    it('clamps past skipped elements at the edge', () => {
      const elements = buildElements(5, [4]);

      expect(
        idOf(resolve({ intent: 'pageDown', fromIndex: 0, elements })),
      ).toBe('e3');
    });

    it('steps over a skipped element it would have landed on', () => {
      const elements = buildElements(6, [3]);

      expect(
        idOf(
          resolve({
            intent: 'pageDown',
            fromIndex: 0,
            elements,
            pageLength: 3,
          }),
        ),
      ).toBe('e4');
    });

    it('clamps when only skipped elements lie from the landing onward', () => {
      const elements = buildElements(6, [4, 5]);

      expect(
        idOf(
          resolve({
            intent: 'pageDown',
            fromIndex: 0,
            elements,
            pageLength: 4,
          }),
        ),
      ).toBe('e3');
    });
  });
});

describe('walkTargets, over refusals', () => {
  /**
   * Walks to the end with every destination refusing focus, as `land` walks
   * a run of items that refuse it: the test turns down each item the walk has
   * handed out. Counts the navigable tests each item gets.
   */
  const walkRefusingAll = (args: ResolveArgs) => {
    const elements = args.elements ?? buildElements(4);
    const tests = new Map<Element, number>();
    const refused = new Set<Element>();
    const walk = walkTargets({
      layout: LIST,
      pageLength: 10,
      ...args,
      elements,
      isNavigable: (item) => {
        tests.set(item, (tests.get(item) ?? 0) + 1);
        return !refused.has(item);
      },
    });

    for (const item of walk) refused.add(item);

    return { elements, tests, refused };
  };

  it.each<[string, ResolveArgs]>([
    ['next, looping', { intent: 'next', fromIndex: 10, layout: LOOP }],
    ['pageDown', { intent: 'pageDown', fromIndex: 10, pageLength: 5 }],
    ['end', { intent: 'end', fromIndex: 10 }],
  ])('tests each item at most twice over a run of refusals: %s', (_, args) => {
    const { elements, tests, refused } = walkRefusingAll({
      elements: buildElements(50),
      ...args,
    });

    // The walk reached every item, and tested none more than twice.
    expect(refused.size).toBe(50);
    expect(
      Math.max(...elements.map((item) => tests.get(item) ?? 0)),
    ).toBeLessThanOrEqual(2);
  });

  it('hands out, one by one, what resolving again past each one would', () => {
    const elements = buildElements(11, [2, 7]);
    const layouts = { LIST, LOOP, GRID };
    const intents = [
      'next',
      'prev',
      'nextRow',
      'prevRow',
      'home',
      'end',
      'homeRow',
      'endRow',
      'pageUp',
      'pageDown',
    ] as const;

    for (const [name, layout] of Object.entries(layouts)) {
      for (const intent of intents) {
        if (layout.kind === 'list' && intent.endsWith('Row')) continue;

        for (let fromIndex = -1; fromIndex < elements.length; fromIndex++) {
          const args = { intent, fromIndex, elements, layout, pageLength: 2 };
          // One destination at a time, each resolved afresh past every one
          // before it, until there is none, or it is the one moved from.
          const resolved: (Element | null | undefined)[] = [];
          for (;;) {
            const to = firstTarget({
              ...args,
              isNavigable: (item) =>
                isNavigable(item) && !resolved.includes(item),
            });
            resolved.push(to);
            if (!to || to === elements[fromIndex]) break;
          }

          const walked: (Element | null | undefined)[] = [];
          const walk = walkTargets({
            ...args,
            isNavigable: (item) => isNavigable(item) && !walked.includes(item),
          });
          for (;;) {
            const to = walk.next().value;
            walked.push(to);
            if (!to || to === elements[fromIndex]) break;
          }

          expect(
            walked.map(idOf),
            `${name} ${intent} from ${fromIndex}`,
          ).toEqual(resolved.map(idOf));
        }
      }
    }
  });
});

describe('walkStride', () => {
  it('lands on the destination, then resumes past it with a stricter test', () => {
    const elements = buildElements(4, [2]);
    const { to, retarget } = walkStride(
      'next',
      elements[0],
      { all: elements, items: elements, isNavigable },
      { layout: LIST, pageLength: 10 },
      walkTargets,
    );

    expect(idOf(to)).toBe('e1');
    expect(
      idOf(retarget((item) => isNavigable(item) && item !== elements[1])),
    ).toBe('e3');
  });
});
