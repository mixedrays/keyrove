import { describe, it, expect, afterEach } from 'vitest';
import { followFocus } from '../../followFocus';
import { KEYROVE_ATTR_ROVING_TABINDEX } from '../../attributes';
import { keyRove } from '../../keyRove';
import type { Options } from '../../types';
import {
  activeId,
  createItem,
  pressKey,
  renderList,
  resetTestState,
} from './testUtils';

afterEach(resetTestState);

describe('keyRove', () => {
  describe('roving tabindex', () => {
    it('moves the tab stop from the old item to the new item', () => {
      const first = createItem('a', { roving: true, tabindex: '0' });
      const second = createItem('b', { roving: true, tabindex: '-1' });
      renderList([first, second]);
      first.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
      expect(first.getAttribute('tabindex')).toBe('-1');
      expect(second.getAttribute('tabindex')).toBe('0');
    });

    it('works with the bare attribute spelling, without a value', () => {
      const first = createItem('a', { tabindex: '0' });
      const second = createItem('b', { tabindex: '-1' });
      first.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, '');
      second.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, '');
      renderList([first, second]);
      first.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
      expect(first.getAttribute('tabindex')).toBe('-1');
      expect(second.getAttribute('tabindex')).toBe('0');
    });

    it('does not move the tab stop when the attribute is false', () => {
      const first = createItem('a', { tabindex: '0' });
      const second = createItem('b', { tabindex: '-1' });
      first.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, 'false');
      second.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, 'false');
      renderList([first, second]);
      first.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
      expect(first.getAttribute('tabindex')).toBe('0');
      expect(second.getAttribute('tabindex')).toBe('-1');
    });

    describe('with the stop on an item that focus is not on', () => {
      const renderRoving = () =>
        renderList(
          [
            createItem('a', { roving: true, tabindex: '-1' }),
            createItem('b', { roving: true, tabindex: '-1' }),
            createItem('c', { roving: true, tabindex: '0' }),
            createItem('d', {
              roving: true,
              tabindex: '-1',
              focusKey: 'alt+KeyD',
            }),
          ],
          { containerAttrs: { tabindex: '-1' } },
        );
      const stops = (root: Element) =>
        Array.from(root.querySelectorAll('[tabindex="0"]')).map(({ id }) => id);

      it('takes the stop along when an arrow enters the group', () => {
        const root = renderRoving();
        root.focus();

        pressKey('ArrowDown');

        expect(activeId()).toBe('a');
        expect(stops(root)).toEqual(['a']);
      });

      it('takes the stop along when a focus key enters the group', () => {
        const root = renderRoving();
        root.focus();

        pressKey('KeyD', root, { altKey: true });

        expect(activeId()).toBe('d');
        expect(stops(root)).toEqual(['d']);
      });

      it('takes the stop along from an item focused without followFocus', () => {
        const root = renderRoving();
        document.getElementById('a')!.focus();

        pressKey('ArrowDown');

        expect(activeId()).toBe('b');
        expect(stops(root)).toEqual(['b']);
      });
    });

    it('leaves the stop on its item when a move lands on one that carries none', () => {
      const plain = createItem('b', { tabindex: '-1' });
      const root = renderList([
        createItem('a', { roving: true, tabindex: '0' }),
        plain,
        createItem('c', { roving: true, tabindex: '-1' }),
      ]);
      document.getElementById('a')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
      expect(plain.getAttribute('tabindex')).toBe('-1');

      pressKey('ArrowDown');

      expect(activeId()).toBe('c');
      expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    });

    describe('across nested groups', () => {
      // Two roving groups under one delegated listener: the outer group's a
      // and d, around a nested group of b and c. The outer order runs a, b, c,
      // d, and each group keeps a stop of its own.
      const NESTED = ({ outer = 'a', inner = 'b', focusKey = '' } = {}) => `
        <button id="a" data-keyrove-item data-keyrove-roving-tabindex tabindex="${outer === 'a' ? 0 : -1}">A</button>
        <div id="inner" data-keyrove-root>
          <button id="b" data-keyrove-item data-keyrove-roving-tabindex tabindex="${inner === 'b' ? 0 : -1}">B</button>
          <button id="c" data-keyrove-item data-keyrove-roving-tabindex tabindex="${inner === 'c' ? 0 : -1}">C</button>
        </div>
        <button id="d" data-keyrove-item data-keyrove-roving-tabindex tabindex="${outer === 'd' ? 0 : -1}" ${focusKey}>D</button>
      `;

      const render = (
        html: string,
        {
          follow = false,
          options,
        }: { follow?: boolean; options?: Options } = {},
      ) => {
        const outer = document.createElement('div');
        outer.id = 'outer';
        outer.innerHTML = html;
        document.body.appendChild(outer);
        outer.addEventListener('keydown', (e) => keyRove(e, options));
        if (follow) {
          outer.addEventListener('focusin', (e) => followFocus(e, options));
        }

        return outer;
      };

      const byId = (id: string) => document.getElementById(id)!;

      /** Every item's `tabindex`, by id. */
      const tabindexes = (outer: Element) =>
        Object.fromEntries(
          Array.from(outer.querySelectorAll('[tabindex]')).map((el) => [
            el.id,
            el.getAttribute('tabindex'),
          ]),
        );

      describe.each([
        ['without', false],
        ['with', true],
      ])('%s a followFocus listener', (_, follow) => {
        it("moves the nested group's own stop to an item other than it", () => {
          const outer = render(NESTED({ inner: 'c' }), { follow });
          byId('a').focus();

          pressKey('ArrowDown');

          expect(activeId()).toBe('b');
          expect(tabindexes(outer)).toEqual({
            a: '0',
            b: '0',
            c: '-1',
            d: '-1',
          });
        });

        it("keeps the nested group's stop when a focus key leaves it", () => {
          const outer = render(
            NESTED({ focusKey: 'data-keyrove-focus-key="alt+KeyD"' }),
            { follow },
          );
          byId('b').focus();

          pressKey('KeyD', document.activeElement!, { altKey: true });

          expect(activeId()).toBe('d');
          expect(tabindexes(outer)).toEqual({
            a: '-1',
            b: '0',
            c: '-1',
            d: '0',
          });
        });
      });
    });
  });
});
