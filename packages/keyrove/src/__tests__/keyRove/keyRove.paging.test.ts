import { describe, it, expect, afterEach, vi } from 'vitest';
import { KEYROVE_ATTR_COLS, KEYROVE_ATTR_PAGE_LENGTH } from '../../attributes';
import { rove } from '../../rove';
import { activeId, byId, resetTestState } from '../testUtils';
import {
  createItem,
  pressKey,
  renderGrid,
  renderList,
  stops,
} from './testUtils';
import type { RoveResult } from './testUtils';

afterEach(resetTestState);

describe('keyRove', () => {
  describe('Page Up / Page Down', () => {
    const sixItems = () =>
      ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => createItem(id));

    it('moves by the page length', () => {
      // page length 2 → pages [a, b] [c, d] [e, f]
      renderList(sixItems(), {
        containerAttrs: { [KEYROVE_ATTR_PAGE_LENGTH]: '2' },
      });
      document.getElementById('a')!.focus();

      pressKey('PageDown');
      expect(activeId()).toBe('c');

      pressKey('PageDown');
      expect(activeId()).toBe('e');

      pressKey('PageUp');
      expect(activeId()).toBe('c');
    });

    it('defaults to a page length of 10', () => {
      renderList(Array.from({ length: 12 }, (_, i) => createItem(`i${i}`)));
      document.getElementById('i0')!.focus();

      pressKey('PageDown');

      expect(activeId()).toBe('i10');
    });

    it('falls back to a page length of 10 when the attribute is below 1', () => {
      // a negative page length used as-is would send PageDown backwards
      renderList(
        Array.from({ length: 15 }, (_, i) => createItem(`i${i}`)),
        { containerAttrs: { [KEYROVE_ATTR_PAGE_LENGTH]: '-2' } },
      );
      document.getElementById('i3')!.focus();

      pressKey('PageDown');

      expect(activeId()).toBe('i13');
    });

    it('leaves a disabled item out of the page length in a list', () => {
      renderList(
        ['a', 'b', 'c', 'd', 'e'].map((id) =>
          createItem(id, { disabled: id === 'b' }),
        ),
        { containerAttrs: { [KEYROVE_ATTR_PAGE_LENGTH]: '2' } },
      );
      document.getElementById('a')!.focus();

      pressKey('PageDown');

      expect(activeId()).toBe('d');
    });

    it('moves by whole rows in grid mode, keeping the column', () => {
      // 3 columns, page length 2 → stride of 6 items (2 rows)
      renderGrid(9, 3, {
        containerAttrs: { [KEYROVE_ATTR_PAGE_LENGTH]: '2' },
      });
      document.getElementById('1')!.focus();

      pressKey('PageDown');

      expect(activeId()).toBe('7');
    });

    it('clamps to the last and first cell when a jump overshoots the grid', () => {
      renderGrid(9, 3);
      document.getElementById('1')!.focus();

      pressKey('PageDown');
      expect(activeId()).toBe('8');

      document.getElementById('7')!.focus();

      pressKey('PageUp');
      expect(activeId()).toBe('0');
    });

    it('turns back from the end when every item past its landing refuses focus', () => {
      const root = renderList(
        ['a', 'b', 'c', 'd', 'e', 'f'].map((id) =>
          createItem(id, { roving: true, tabindex: id === 'a' ? '0' : '-1' }),
        ),
        { containerAttrs: { [KEYROVE_ATTR_PAGE_LENGTH]: '2' } },
      );
      for (const id of ['c', 'd', 'e', 'f']) {
        vi.spyOn(byId(id), 'focus').mockImplementation(() => {});
      }
      byId('a').focus();

      pressKey('PageDown');

      expect(activeId()).toBe('b');
      expect(stops(root)).toEqual(['b']);
    });

    it.each([
      ['list', 1, 'PageDown', 'f'],
      ['list', 1, 'PageUp', 'a'],
      ['grid', 2, 'PageDown', 'f'],
      ['grid', 2, 'PageUp', 'a'],
    ])(
      'never goes back past a skipped end, in a %s of %i columns: %s',
      (_, columns, code, id) => {
        const results: RoveResult[] = [];
        renderList(
          ['a', 'b', 'c', 'd', 'e', 'f'].map((each) =>
            createItem(each, { skip: each === id }),
          ),
          {
            containerAttrs: { [KEYROVE_ATTR_COLS]: String(columns) },
            onResult: (result) => results.push(result),
          },
        );
        byId(id).focus();

        const press = pressKey(code);

        expect(activeId()).toBe(id);
        expect(results[0]?.to).toBeNull();
        expect(press.defaultPrevented).toBe(true);
      },
    );

    it('names no item behind a skipped one it moves from without focus', () => {
      const root = renderList([
        createItem('a'),
        createItem('b'),
        createItem('c', { skip: true }),
      ]);

      const move = rove(root, 'pageDown', { from: byId('c'), focus: false });

      expect(move?.to).toBeNull();
    });

    it('leaves the key unhandled when no item has focus', () => {
      const container = renderList([createItem('a'), createItem('b')]);
      container.setAttribute('tabindex', '0');
      container.focus();

      const event = pressKey('PageDown', container);

      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(container);
    });
  });
});
