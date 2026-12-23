import { describe, it, expect, afterEach, vi } from 'vitest';
import { KEYROVE_ATTR_COLS, KEYROVE_ATTR_ROOT } from '../../attributes';
import type { Move, MoveResult } from '../../types';
import {
  activeId,
  createItem,
  pressKey,
  renderList,
  resetTestState,
  stops,
} from './testUtils';

afterEach(resetTestState);

const named = (result: MoveResult | null) =>
  result && {
    action: result.action,
    from: result.from?.id ?? null,
    to: result.to?.id ?? null,
  };

const GRID = { count: 9, containerAttrs: { [KEYROVE_ATTR_COLS]: '3' } };

/** As an item that is hidden or inert in a browser does. */
const refuseFocus = (...ids: string[]) => {
  for (const id of ids) {
    vi.spyOn(document.getElementById(id)!, 'focus').mockImplementation(
      () => {},
    );
  }
};

/** A roving group of `count` items from `i1`, with focus on its root. */
const renderEntered = ({
  count = 5,
  stop,
  skip = [],
  focusKeys = {},
  containerAttrs = {},
}: {
  count?: number;
  stop: string;
  skip?: string[];
  focusKeys?: Record<string, string>;
  containerAttrs?: Record<string, string>;
}) => {
  const results: ReturnType<typeof named>[] = [];
  const moves: ReturnType<typeof named>[] = [];
  const ids = Array.from({ length: count }, (_, i) => `i${i + 1}`);
  const root = renderList(
    ids.map((id) =>
      createItem(id, {
        roving: true,
        tabindex: id === stop ? '0' : '-1',
        skip: skip.includes(id),
        focusKey: focusKeys[id],
      }),
    ),
    {
      containerAttrs: { tabindex: '-1', ...containerAttrs },
      options: { onMove: (move: Move) => moves.push(named(move)) },
      onResult: (result) => results.push(named(result)),
    },
  );
  root.focus();

  return { root, results, moves };
};

describe('keyRove', () => {
  describe('entering a roving group from its root', () => {
    it('lands on the stop, then moves on from it', () => {
      const { root, results, moves } = renderEntered({ stop: 'i3' });

      const event = pressKey('ArrowDown');

      const resumed = { action: 'next', from: 'i3', to: 'i3' };
      expect(activeId()).toBe('i3');
      expect(event.defaultPrevented).toBe(true);
      expect(results).toEqual([resumed]);
      expect(moves).toEqual([resumed]);
      expect(stops(root)).toEqual(['i3']);

      pressKey('ArrowDown');

      expect(activeId()).toBe('i4');
      expect(stops(root)).toEqual(['i4']);
    });

    it('lands on the stop going back too', () => {
      const { results } = renderEntered({ stop: 'i3' });

      pressKey('ArrowUp');

      expect(activeId()).toBe('i3');
      expect(results).toEqual([{ action: 'prev', from: 'i3', to: 'i3' }]);
    });

    it.each([
      ['ArrowDown', 'nextRow'],
      ['ArrowUp', 'prevRow'],
      ['ArrowRight', 'next'],
      ['ArrowLeft', 'prev'],
    ])("lands on a grid's stop on %s", (code, action) => {
      const { root, results } = renderEntered({
        ...GRID,
        stop: 'i5',
      });

      pressKey(code);

      expect(activeId()).toBe('i5');
      expect(results).toEqual([{ action, from: 'i5', to: 'i5' }]);
      expect(stops(root)).toEqual(['i5']);
    });

    it('leaves Home, End and the page keys untouched', () => {
      const { root, results } = renderEntered({ stop: 'i3' });

      const events = ['Home', 'End', 'PageUp', 'PageDown'].map((code) =>
        pressKey(code),
      );

      expect(results).toEqual([null, null, null, null]);
      expect(events.some((event) => event.defaultPrevented)).toBe(false);
      expect(document.activeElement).toBe(root);
      expect(stops(root)).toEqual(['i3']);
    });

    it.each([
      ['ArrowDown', 'next', 'i4'],
      ['ArrowUp', 'prev', 'i2'],
    ])('steps off a skipped stop on %s', (code, action, to) => {
      const { root, results } = renderEntered({ stop: 'i3', skip: ['i3'] });

      pressKey(code);

      expect(activeId()).toBe(to);
      expect(results).toEqual([{ action, from: 'i3', to }]);
      expect(stops(root)).toEqual([to]);
    });

    it.each([
      ['ArrowDown', 'i8'],
      ['ArrowUp', 'i2'],
    ])("keeps a skipped stop's column on %s in a grid", (code, to) => {
      renderEntered({ ...GRID, stop: 'i5', skip: ['i5'] });

      pressKey(code);

      expect(activeId()).toBe(to);
    });

    it('passes over a stop that refuses focus, and moves the stop on', () => {
      const { root, moves } = renderEntered({ stop: 'i3' });
      refuseFocus('i3');

      pressKey('ArrowDown');

      expect(activeId()).toBe('i4');
      expect(moves).toEqual([{ action: 'next', from: 'i3', to: 'i4' }]);
      expect(stops(root)).toEqual(['i4']);
    });

    it.each([
      ['ArrowDown', 'next', 'i5', 'i1'],
      ['ArrowUp', 'prev', 'i1', 'i5'],
    ])(
      'enters by direction on %s with nothing past a skipped stop',
      (code, action, stop, to) => {
        const { root, results } = renderEntered({ stop, skip: [stop] });

        pressKey(code);

        expect(activeId()).toBe(to);
        expect(results).toEqual([{ action, from: stop, to }]);
        expect(stops(root)).toEqual([to]);
      },
    );

    it('enters by direction when the stop and every item past it refuse focus', () => {
      const { root, results, moves } = renderEntered({ stop: 'i4' });
      refuseFocus('i4', 'i5');

      pressKey('ArrowDown');

      const entered = { action: 'next', from: 'i4', to: 'i1' };
      expect(activeId()).toBe('i1');
      expect(results).toEqual([entered]);
      expect(moves).toEqual([entered]);
      expect(stops(root)).toEqual(['i1']);
    });

    it.each(['ArrowDown', 'ArrowUp'])(
      'leaves %s untouched when no item takes focus, and the stop in place',
      (code) => {
        const { root, results, moves } = renderEntered({ stop: 'i3' });
        refuseFocus('i1', 'i2', 'i3', 'i4', 'i5');

        const event = pressKey(code);

        expect(results).toEqual([null]);
        expect(moves).toEqual([]);
        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(root);
        expect(stops(root)).toEqual(['i3']);
      },
    );
  });

  describe('a focus key pressed with no item of its group focused', () => {
    it('moves from the stop to its item', () => {
      const { root, results } = renderEntered({
        stop: 'i1',
        focusKeys: { i3: 'KeyF' },
      });

      pressKey('KeyF');

      expect(activeId()).toBe('i3');
      expect(results).toEqual([{ action: 'focus', from: 'i1', to: 'i3' }]);
      expect(stops(root)).toEqual(['i3']);
    });

    it('is a move when its item already holds the stop', () => {
      const { results, moves } = renderEntered({
        stop: 'i2',
        focusKeys: { i2: 'KeyF' },
      });

      pressKey('KeyF');

      const resumed = { action: 'focus', from: 'i2', to: 'i2' };
      expect(activeId()).toBe('i2');
      expect(results).toEqual([resumed]);
      expect(moves).toEqual([resumed]);
    });

    it("moves from its own group's stop, leaving a sibling group's in place", () => {
      const sibling = (first: Element, second: Element) => {
        const root = document.createElement('div');
        root.setAttribute(KEYROVE_ATTR_ROOT, '');
        root.append(first, second);

        return root;
      };
      const left = sibling(
        createItem('l1', { roving: true, tabindex: '0' }),
        createItem('l2', { roving: true, tabindex: '-1' }),
      );
      const right = sibling(
        createItem('r1', { roving: true, tabindex: '0' }),
        createItem('r2', { roving: true, tabindex: '-1', focusKey: 'KeyF' }),
      );
      const results: ReturnType<typeof named>[] = [];
      renderList([left, right], {
        onResult: (result) => results.push(named(result)),
      });
      document.getElementById('l1')!.focus();

      pressKey('KeyF');

      expect(results).toEqual([{ action: 'focus', from: 'r1', to: 'r2' }]);
      expect(stops(left)).toEqual(['l1']);
      expect(stops(right)).toEqual(['r2']);
    });
  });
});
