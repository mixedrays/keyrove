import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  KEYROVE_ATTR_COLS,
  KEYROVE_ATTR_NEXT_KEY,
  KEYROVE_ATTR_NEXT_ROW_KEY,
  KEYROVE_ATTR_PAGE_LENGTH,
  KEYROVE_ATTR_PREV_KEY,
  KEYROVE_ATTR_PREV_ROW_KEY,
} from '../../attributes';
import { keyRove } from '../../keyRove';
import {
  activeId,
  createItem,
  pressKey,
  renderGrid,
  renderList,
  resetTestState,
} from './testUtils';
import type { RenderOptions, RoveResult } from './testUtils';

afterEach(resetTestState);

describe('keyRove', () => {
  describe('grid navigation (columns)', () => {
    it('moves to the item directly below on ArrowDown (by a full row)', () => {
      renderGrid(9, 3);
      document.getElementById('1')!.focus();

      pressKey('ArrowDown');

      // index 1 + 3 columns = index 4, not the next item by DOM order (2)
      expect(activeId()).toBe('4');
    });

    it('moves to the item directly above on ArrowUp (by a full row)', () => {
      renderGrid(9, 3);
      document.getElementById('7')!.focus();

      pressKey('ArrowUp');

      expect(activeId()).toBe('4');
    });

    it('moves one cell on ArrowRight/ArrowLeft', () => {
      renderGrid(9, 3);
      document.getElementById('4')!.focus();

      pressKey('ArrowRight');
      expect(activeId()).toBe('5');

      pressKey('ArrowLeft');
      expect(activeId()).toBe('4');
    });

    it('flows a cell move across the row end, following DOM order', () => {
      renderGrid(9, 3);
      document.getElementById('2')!.focus();

      pressKey('ArrowRight');
      // end of row 1 -> first cell of row 2, like a caret in text
      expect(activeId()).toBe('3');

      pressKey('ArrowLeft');
      expect(activeId()).toBe('2');
    });

    it('keeps focus when there is no row below (bottom edge)', () => {
      renderGrid(9, 3);
      document.getElementById('7')!.focus();

      pressKey('ArrowDown');

      // index 7 + 3 = 10 is out of bounds -> stays put
      expect(activeId()).toBe('7');
    });

    it('keeps focus when there is no row above (top edge)', () => {
      renderGrid(9, 3);
      document.getElementById('1')!.focus();

      pressKey('ArrowUp');

      expect(activeId()).toBe('1');
    });

    it('moves to the last item when the last row is short', () => {
      renderGrid(5, 3);
      document.getElementById('2')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('4');
    });

    it('consumes ArrowDown without moving when the whole short last row is skipped', () => {
      const items = Array.from({ length: 11 }, (_, i) =>
        createItem(`${i}`, { skip: i >= 9 }),
      );
      renderList(items, { containerAttrs: { [KEYROVE_ATTR_COLS]: '3' } });
      document.getElementById('8')!.focus();

      const event = pressKey('ArrowDown');

      expect(event.defaultPrevented).toBe(true);
      expect(activeId()).toBe('8');
    });

    it('steps over skipped cells while staying in the same column', () => {
      // 3 columns, index 4 is skipped:
      //   0 1 2
      //   3 [4] 5
      //   6 7 8
      const items = Array.from({ length: 9 }, (_, i) =>
        createItem(`${i}`, { skip: i === 4 }),
      );
      renderList(items, {
        containerAttrs: { [KEYROVE_ATTR_COLS]: '3' },
      });
      document.getElementById('1')!.focus();

      pressKey('ArrowDown');

      // 1 -> 4 (skipped) -> 7, still in the middle column
      expect(activeId()).toBe('7');
    });

    it('fires onMove naming the row and cell moves apart', () => {
      const onMove = vi.fn();
      renderGrid(9, 3, { options: { onMove } });
      document.getElementById('4')!.focus();

      pressKey('ArrowDown');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'nextRow',
        from: document.getElementById('4'),
        to: document.getElementById('7'),
        extend: false,
      });

      document.getElementById('4')!.focus();
      pressKey('ArrowUp');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'prevRow',
        from: document.getElementById('4'),
        to: document.getElementById('1'),
        extend: false,
      });

      document.getElementById('4')!.focus();
      pressKey('ArrowRight');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'next',
        from: document.getElementById('4'),
        to: document.getElementById('5'),
        extend: false,
      });

      pressKey('ArrowLeft');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'prev',
        from: document.getElementById('5'),
        to: document.getElementById('4'),
        extend: false,
      });
    });

    it('moves the roving tab stop to the grid target', () => {
      const items = Array.from({ length: 9 }, (_, i) =>
        createItem(`${i}`, { roving: true, tabindex: i === 0 ? '0' : '-1' }),
      );
      renderList(items, {
        containerAttrs: { [KEYROVE_ATTR_COLS]: '3' },
      });
      const from = document.getElementById('0')!;
      from.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('3');
      expect(from.getAttribute('tabindex')).toBe('-1');
      expect(document.getElementById('3')!.getAttribute('tabindex')).toBe('0');
    });

    it('keeps the roving tab stop when a grid move hits an edge', () => {
      const items = Array.from({ length: 9 }, (_, i) =>
        createItem(`${i}`, { roving: true, tabindex: i === 7 ? '0' : '-1' }),
      );
      renderList(items, {
        containerAttrs: { [KEYROVE_ATTR_COLS]: '3' },
      });
      const from = document.getElementById('7')!;
      from.focus();

      pressKey('ArrowDown'); // no row below -> no-op

      expect(activeId()).toBe('7');
      // the tab stop must not be lost when the move is a no-op
      expect(from.getAttribute('tabindex')).toBe('0');
    });

    it('enters the grid at the first cell when no item has focus', () => {
      const container = renderGrid(9, 3);
      container.setAttribute('tabindex', '0');
      container.focus();

      const event = pressKey('ArrowDown', container);

      // directional keys are a way *into* a group — grids included
      expect(activeId()).toBe('0');
      expect(event.defaultPrevented).toBe(true);
    });

    it('enters the grid at the last cell on ArrowUp', () => {
      const container = renderGrid(8, 3);
      container.setAttribute('tabindex', '0');
      container.focus();

      const event = pressKey('ArrowUp', container);

      expect(activeId()).toBe('7');
      expect(event.defaultPrevented).toBe(true);
    });

    it('still consumes the key at an edge, where the group owns the move', () => {
      renderGrid(9, 3);
      document.getElementById('7')!.focus();

      const event = pressKey('ArrowDown'); // no row below -> no-op

      expect(activeId()).toBe('7');
      // focus is inside the grid, so the grid owns the key up to its boundary
      // and the page must not scroll instead
      expect(event.defaultPrevented).toBe(true);
    });

    it('still consumes a cell move at the end of the grid', () => {
      renderGrid(9, 3);
      document.getElementById('8')!.focus();

      const event = pressKey('ArrowRight');

      expect(activeId()).toBe('8');
      expect(event.defaultPrevented).toBe(true);
    });

    it('falls back to linear navigation when columns is 1', () => {
      renderList([createItem('a'), createItem('b'), createItem('c')], {
        containerAttrs: { [KEYROVE_ATTR_COLS]: '1' },
      });
      document.getElementById('a')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
    });

    it.each(['0', '-3'])(
      'falls back to linear navigation when columns is %s',
      (cols) => {
        renderList([createItem('a'), createItem('b'), createItem('c')], {
          containerAttrs: { [KEYROVE_ATTR_COLS]: cols },
        });
        document.getElementById('a')!.focus();

        pressKey('ArrowDown');

        expect(activeId()).toBe('b');
      },
    );
  });

  describe('disabled cells', () => {
    const cell = (n: number, attributes = '') =>
      `<button id="c${n}" data-keyrove-item ${attributes}>${n}</button>`;

    /** Rows of seven, c15 alone on the last one, with `fourth` as c4. */
    const renderWithFourth = (fourth: string) => {
      const root = document.createElement('div');
      root.setAttribute(KEYROVE_ATTR_COLS, '7');
      root.setAttribute(KEYROVE_ATTR_PAGE_LENGTH, '1');
      root.innerHTML = Array.from({ length: 15 }, (_, i) =>
        i === 3 ? fourth : cell(i + 1),
      ).join('');
      root.addEventListener('keydown', (e) => keyRove(e));
      document.body.appendChild(root);
    };

    describe.each([
      ['disabled itself', cell(4, 'disabled')],
      [
        'disabled by a fieldset',
        `<fieldset disabled style="display: contents">${cell(4)}</fieldset>`,
      ],
    ])('with a cell %s', (_, fourth) => {
      it.each([
        ['ArrowDown', 'c1', 'c8'],
        ['ArrowUp', 'c9', 'c2'],
        ['End', 'c1', 'c7'],
        ['Home', 'c8', 'c8'],
        ['End', 'c8', 'c14'],
        ['PageDown', 'c1', 'c8'],
        ['PageUp', 'c9', 'c2'],
        ['ArrowDown', 'c9', 'c15'],
        ['ArrowRight', 'c3', 'c5'],
        ['ArrowUp', 'c11', 'c11'],
      ])('takes %s from %s to %s', (key, from, to) => {
        renderWithFourth(fourth);
        document.getElementById(from)!.focus();

        pressKey(key);

        expect(activeId()).toBe(to);
      });
    });

    it('consumes ArrowDown without moving onto a disabled cell at the end of the last row', () => {
      const items = Array.from({ length: 6 }, (_, i) =>
        createItem(`${i}`, { disabled: i === 5 }),
      );
      renderList(items, { containerAttrs: { [KEYROVE_ATTR_COLS]: '3' } });
      document.getElementById('2')!.focus();

      const event = pressKey('ArrowDown');

      expect(event.defaultPrevented).toBe(true);
      expect(activeId()).toBe('2');
    });

    it('enters at the first cell from a disabled one, reporting no origin', () => {
      const results: RoveResult[] = [];
      renderList(
        ['a', 'b', 'c', 'd'].map((id) =>
          createItem(id, { disabled: id === 'c' }),
        ),
        {
          containerAttrs: { [KEYROVE_ATTR_COLS]: '2' },
          onResult: (result) => results.push(result),
        },
      );
      document.getElementById('c')!.focus();

      const home = pressKey('Home');
      expect(home.defaultPrevented).toBe(false);

      pressKey('ArrowDown');
      expect(activeId()).toBe('a');
      expect(results).toEqual([
        null,
        expect.objectContaining({ action: 'nextRow', from: null }),
      ]);
    });
  });

  describe('columns counted from CSS (cols="auto")', () => {
    // jsdom lays nothing out, so the resolved `grid-template-columns` a
    // browser would report is stubbed in.
    const resolveColumns = (template: string) =>
      vi.spyOn(window, 'getComputedStyle').mockImplementation(
        () =>
          ({
            direction: 'ltr',
            getPropertyValue: (property: string) =>
              property === 'grid-template-columns' ? template : '',
          }) as CSSStyleDeclaration,
      );

    const renderAuto = (renderOptions: RenderOptions = {}) =>
      renderList(
        Array.from({ length: 9 }, (_, i) => createItem(`${i}`)),
        {
          ...renderOptions,
          containerAttrs: {
            [KEYROVE_ATTR_COLS]: 'auto',
            ...renderOptions.containerAttrs,
          },
        },
      );

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('folds rows by the tracks on screen', () => {
      resolveColumns('120px 120px 120px');
      renderAuto();
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');
      expect(activeId()).toBe('3');

      pressKey('ArrowRight');
      expect(activeId()).toBe('4');
    });

    it('does not count named lines as tracks', () => {
      resolveColumns('[full-start] 96.5px 96.5px [mid] 96.5px [full-end]');
      renderAuto();
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('3');
    });

    it('re-counts on every keypress, as the layout changes', () => {
      const style = resolveColumns('100px 100px 100px');
      renderAuto();
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');
      expect(activeId()).toBe('3');

      style.mockImplementation(
        () =>
          ({
            direction: 'ltr',
            getPropertyValue: () => '100px 100px',
          }) as unknown as CSSStyleDeclaration,
      );
      pressKey('ArrowDown');
      expect(activeId()).toBe('5');
    });

    it('reads the attribute in any case', () => {
      resolveColumns('100px 100px 100px');
      renderAuto({ containerAttrs: { [KEYROVE_ATTR_COLS]: ' AUTO ' } });
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('3');
    });

    it.each([
      ['a root that is no grid', 'none'],
      ['a value with nothing laid out', ''],
      ['a declared value left unresolved', 'repeat(3, minmax(0, 1fr))'],
    ])('makes a list of %s', (_, template) => {
      resolveColumns(template);
      renderAuto();
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');
      expect(activeId()).toBe('1');

      const cellMove = pressKey('ArrowRight');
      expect(cellMove.defaultPrevented).toBe(false);
    });

    it('makes a list where jsdom resolves the grid without layout', () => {
      const root = renderAuto();
      root.style.display = 'grid';
      root.style.gridTemplateColumns = 'repeat(3, 1fr)';
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('1');
    });

    it('makes a list without getComputedStyle', () => {
      vi.stubGlobal('getComputedStyle', undefined);
      renderAuto();
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('1');
    });

    it("takes 'auto' as an option, over a numeric attribute", () => {
      resolveColumns('100px 100px 100px');
      renderAuto({
        containerAttrs: { [KEYROVE_ATTR_COLS]: '2' },
        options: { cols: 'auto' },
      });
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('3');
    });

    it("lets a numeric option win over an 'auto' attribute", () => {
      // Three tracks on screen; the option's two columns fold the rows.
      resolveColumns('100px 100px 100px');
      renderAuto({ options: { cols: 2 } });
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('2');
    });

    it('reads no layout for a key no move is bound to', () => {
      const style = resolveColumns('100px 100px 100px');
      const rects = vi.spyOn(Element.prototype, 'getClientRects');
      renderAuto();
      document.getElementById('0')!.focus();

      const press = pressKey('KeyQ');

      expect(press.defaultPrevented).toBe(false);
      expect(style).not.toHaveBeenCalled();
      expect(rects).not.toHaveBeenCalled();
    });

    it('reads no layout for a focus key', () => {
      const style = resolveColumns('100px 100px 100px');
      const rects = vi.spyOn(Element.prototype, 'getClientRects');
      const root = renderAuto();
      root.children[5].setAttribute('data-keyrove-focus-key', 'alt+KeyF');
      document.getElementById('0')!.focus();

      pressKey('KeyF', undefined, { altKey: true });

      expect(activeId()).toBe('5');
      expect(style).not.toHaveBeenCalled();
      expect(rects).not.toHaveBeenCalled();
    });

    it('reads the layout for a row move bound to another key', () => {
      resolveColumns('100px 100px 100px');
      renderAuto({ containerAttrs: { [KEYROVE_ATTR_NEXT_ROW_KEY]: 'KeyJ' } });
      document.getElementById('0')!.focus();

      pressKey('KeyJ');

      expect(activeId()).toBe('3');
    });

    it('counts the first line with one getClientRects call per item', () => {
      // No grid tracks, and three items a line: each item's first box sits
      // on the row its index puts it in.
      resolveColumns('none');
      const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect');
      const rects = vi
        .spyOn(Element.prototype, 'getClientRects')
        .mockImplementation(function (this: Element) {
          const top = Math.floor(Number(this.id) / 3) * 20;
          const left = (Number(this.id) % 3) * 20;
          return [
            { top, left, bottom: top + 20, height: 20 },
          ] as unknown as DOMRectList;
        });
      renderAuto();
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('3');
      expect(rect).not.toHaveBeenCalled();
      // The first line's three items, and the one starting the next line.
      expect(rects).toHaveBeenCalledTimes(4);
    });

    it('reads no layout for a numeric count', () => {
      const style = vi.spyOn(CSSStyleDeclaration.prototype, 'getPropertyValue');
      const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect');
      const rects = vi.spyOn(Element.prototype, 'getClientRects');
      renderGrid(9, 3);
      document.getElementById('0')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('3');
      expect(style).not.toHaveBeenCalledWith('grid-template-columns');
      expect(rect).not.toHaveBeenCalled();
      expect(rects).not.toHaveBeenCalled();
    });
  });

  describe('grid key bindings', () => {
    it('rebinds the cell moves with next-key/prev-key, freeing the arrows', () => {
      renderGrid(9, 3, {
        containerAttrs: {
          [KEYROVE_ATTR_NEXT_KEY]: 'KeyL',
          [KEYROVE_ATTR_PREV_KEY]: 'KeyH',
        },
      });
      document.getElementById('4')!.focus();

      pressKey('KeyL');
      expect(activeId()).toBe('5');

      pressKey('KeyH');
      expect(activeId()).toBe('4');

      // the replaced defaults go back to their browser behaviour
      const right = pressKey('ArrowRight');
      expect(activeId()).toBe('4');
      expect(right.defaultPrevented).toBe(false);

      // the row axis is untouched
      pressKey('ArrowDown');
      expect(activeId()).toBe('7');
    });

    it('rebinds the row moves with next-row-key/prev-row-key, freeing the arrows', () => {
      renderGrid(9, 3, {
        containerAttrs: {
          [KEYROVE_ATTR_NEXT_ROW_KEY]: 'KeyJ',
          [KEYROVE_ATTR_PREV_ROW_KEY]: 'KeyK',
        },
      });
      document.getElementById('4')!.focus();

      pressKey('KeyJ');
      expect(activeId()).toBe('7');

      pressKey('KeyK');
      expect(activeId()).toBe('4');

      const down = pressKey('ArrowDown');
      expect(activeId()).toBe('4');
      expect(down.defaultPrevented).toBe(false);

      // the cell axis is untouched
      pressKey('ArrowRight');
      expect(activeId()).toBe('5');
    });

    it('leaves the row-key attributes inert on a list', () => {
      renderList([createItem('a'), createItem('b')], {
        containerAttrs: { [KEYROVE_ATTR_NEXT_ROW_KEY]: 'KeyJ' },
      });
      document.getElementById('a')!.focus();

      const event = pressKey('KeyJ');

      expect(activeId()).toBe('a');
      expect(event.defaultPrevented).toBe(false);
    });

    it('never fires two moves for one keypress, however the binding is spelled', () => {
      const onMove = vi.fn();
      renderGrid(9, 3, {
        containerAttrs: {
          // whitespace-padded spelling of the bare code, colliding with the
          // default cell binding for the same arrow
          [KEYROVE_ATTR_NEXT_ROW_KEY]: ' ArrowRight ',
        },
        options: { onMove },
      });
      document.getElementById('4')!.focus();

      pressKey('ArrowRight');

      // the explicit binding claims the key, so it moves a row — and only that
      expect(activeId()).toBe('7');
      expect(onMove).toHaveBeenCalledTimes(1);
    });

    it('lets an explicit binding win over a default bound to the same key', () => {
      renderGrid(9, 3, {
        containerAttrs: { [KEYROVE_ATTR_NEXT_KEY]: 'ArrowDown' },
      });
      document.getElementById('1')!.focus();

      pressKey('ArrowDown');

      // explicit next (one cell) beats the default row move on the same arrow
      expect(activeId()).toBe('2');
    });
  });

  describe('grid reading direction', () => {
    it('flips the default cell arrows under dir="rtl"', () => {
      renderGrid(9, 3, { containerAttrs: { dir: 'rtl' } });
      document.getElementById('4')!.focus();

      // DOM order renders right-to-left, so ArrowLeft is the forward cell move
      pressKey('ArrowLeft');
      expect(activeId()).toBe('5');

      pressKey('ArrowRight');
      expect(activeId()).toBe('4');
    });

    it('keeps the row arrows unflipped under dir="rtl"', () => {
      renderGrid(9, 3, { containerAttrs: { dir: 'rtl' } });
      document.getElementById('4')!.focus();

      pressKey('ArrowDown');
      expect(activeId()).toBe('7');

      pressKey('ArrowUp');
      expect(activeId()).toBe('4');
    });

    it('never flips an explicit binding', () => {
      renderGrid(9, 3, {
        containerAttrs: {
          dir: 'rtl',
          [KEYROVE_ATTR_NEXT_KEY]: 'ArrowRight',
          [KEYROVE_ATTR_PREV_KEY]: 'ArrowLeft',
        },
      });
      document.getElementById('4')!.focus();

      // explicit bindings are physical and literal, whatever the direction
      pressKey('ArrowRight');
      expect(activeId()).toBe('5');

      pressKey('ArrowLeft');
      expect(activeId()).toBe('4');
    });
  });

  describe('grid Home / End', () => {
    it('moves to the ends of the focused row on bare Home/End', () => {
      renderGrid(9, 3);
      document.getElementById('4')!.focus();

      pressKey('Home');
      expect(activeId()).toBe('3');

      document.getElementById('4')!.focus();
      pressKey('End');
      expect(activeId()).toBe('5');
    });

    it('moves to the ends of the grid on ctrl+Home/ctrl+End', () => {
      renderGrid(9, 3);
      document.getElementById('4')!.focus();

      pressKey('Home', undefined, { ctrlKey: true });
      expect(activeId()).toBe('0');

      document.getElementById('4')!.focus();
      pressKey('End', undefined, { ctrlKey: true });
      expect(activeId()).toBe('8');
    });

    it('lands on the row ends in a ragged last row', () => {
      // 3 columns, 5 items -> rows: [0 1 2], [3 4]
      renderGrid(5, 3);
      document.getElementById('3')!.focus();

      pressKey('End');

      expect(activeId()).toBe('4');
    });

    it('lands on the first and last non-skipped cell of the row', () => {
      //   0  [1] 2
      const items = [
        createItem('0'),
        createItem('1', { skip: true }),
        createItem('2'),
        createItem('3'),
        createItem('4'),
        createItem('5', { skip: true }),
      ];
      renderList(items, { containerAttrs: { [KEYROVE_ATTR_COLS]: '3' } });
      document.getElementById('4')!.focus();

      pressKey('End');
      // 5 is skipped, so the row ends at 4 — a consumed no-op here
      expect(activeId()).toBe('4');

      pressKey('Home');
      expect(activeId()).toBe('3');
    });

    it('reports row and grid jumps apart in onMove', () => {
      const onMove = vi.fn();
      renderGrid(9, 3, { options: { onMove } });
      document.getElementById('4')!.focus();

      pressKey('Home');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'homeRow',
        from: document.getElementById('4'),
        to: document.getElementById('3'),
        extend: false,
      });

      pressKey('End', undefined, { ctrlKey: true });
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'end',
        from: document.getElementById('3'),
        to: document.getElementById('8'),
        extend: false,
      });
    });

    it('leaves ctrl+Home/ctrl+End alone in a list', () => {
      renderList([createItem('a'), createItem('b')]);
      document.getElementById('b')!.focus();

      const event = pressKey('Home', undefined, { ctrlKey: true });

      expect(activeId()).toBe('b');
      expect(event.defaultPrevented).toBe(false);
    });
  });
});
