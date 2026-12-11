import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  KEYROVE_ATTR_FOCUS_KEY,
  KEYROVE_ATTR_NEXT_KEY,
  KEYROVE_ATTR_ROVING_TABINDEX,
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
  describe('onMove', () => {
    it('fires with the action and both endpoints of the move', () => {
      const onMove = vi.fn();
      renderList([createItem('a'), createItem('b')], { options: { onMove } });
      document.getElementById('a')!.focus();

      pressKey('ArrowDown');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'next',
        from: document.getElementById('a'),
        to: document.getElementById('b'),
        extend: false,
      });

      pressKey('ArrowUp');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'prev',
        from: document.getElementById('b'),
        to: document.getElementById('a'),
        extend: false,
      });
    });

    it('fires for home and end moves', () => {
      const onMove = vi.fn();
      renderList([createItem('a'), createItem('b'), createItem('c')], {
        options: { onMove },
      });
      document.getElementById('b')!.focus();

      pressKey('End');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'end',
        from: document.getElementById('b'),
        to: document.getElementById('c'),
        extend: false,
      });

      pressKey('Home');
      expect(onMove).toHaveBeenLastCalledWith({
        action: 'home',
        from: document.getElementById('c'),
        to: document.getElementById('a'),
        extend: false,
      });
    });

    it('reports from as null when the group is entered from outside', () => {
      const onMove = vi.fn();
      const container = renderList([createItem('a')], { options: { onMove } });
      container.setAttribute('tabindex', '0');
      container.focus();

      pressKey('ArrowDown', container);

      expect(onMove).toHaveBeenCalledWith({
        action: 'next',
        from: null,
        to: document.getElementById('a'),
        extend: false,
      });
    });

    it('does not fire when the key is consumed at the end of a list', () => {
      const onMove = vi.fn();
      renderList([createItem('a'), createItem('b')], { options: { onMove } });
      document.getElementById('b')!.focus();

      const event = pressKey('ArrowDown');

      // the group owns the key up to its boundary, but nothing moved
      expect(event.defaultPrevented).toBe(true);
      expect(activeId()).toBe('b');
      expect(onMove).not.toHaveBeenCalled();
    });

    it('does not fire at a grid edge', () => {
      const onMove = vi.fn();
      renderGrid(9, 3, { options: { onMove } });
      document.getElementById('7')!.focus();

      pressKey('ArrowDown');

      expect(onMove).not.toHaveBeenCalled();
    });
  });

  describe('return value', () => {
    const renderCapturing = (
      items: HTMLElement[],
      renderOptions: RenderOptions = {},
    ) => {
      const results: RoveResult[] = [];
      renderList(items, { ...renderOptions, onResult: (r) => results.push(r) });

      return results;
    };

    it('returns the move when focus moved', () => {
      const results = renderCapturing([createItem('a'), createItem('b')]);
      document.getElementById('a')!.focus();

      pressKey('ArrowDown');

      expect(results).toEqual([
        {
          action: 'next',
          from: document.getElementById('a'),
          to: document.getElementById('b'),
          extend: false,
        },
      ]);
    });

    it('returns to: null for a consumed no-op at the end of a list', () => {
      const results = renderCapturing([createItem('a'), createItem('b')]);
      document.getElementById('b')!.focus();

      pressKey('ArrowDown');

      expect(results).toEqual([
        {
          action: 'next',
          from: document.getElementById('b'),
          to: null,
          extend: false,
        },
      ]);
    });

    it('returns null for an unbound key', () => {
      const results = renderCapturing([createItem('a')]);
      document.getElementById('a')!.focus();

      pressKey('KeyA');

      expect(results).toEqual([null]);
    });

    it('returns null when the group has no items', () => {
      const results: RoveResult[] = [];
      const container = renderList([], { onResult: (r) => results.push(r) });
      container.setAttribute('tabindex', '0');
      container.focus();

      pressKey('ArrowDown', container);

      expect(results).toEqual([null]);
    });

    it("resolves a custom binding over another move's default key", () => {
      const results = renderCapturing(
        [createItem('a'), createItem('b'), createItem('c')],
        { containerAttrs: { [KEYROVE_ATTR_NEXT_KEY]: 'Home' } },
      );
      document.getElementById('a')!.focus();

      pressKey('Home');

      // one keypress, one action: the binding wins and the default stands down
      expect(activeId()).toBe('b');
      expect(results).toEqual([
        {
          action: 'next',
          from: document.getElementById('a'),
          to: document.getElementById('b'),
          extend: false,
        },
      ]);
    });
  });

  describe('a target that does not take focus', () => {
    // A bare `<div>` item: no `tabindex`, so `focus()` does nothing.
    const bareItem = (id: string) => {
      const item = createItem(id);
      item.removeAttribute('tabindex');

      return item;
    };

    const byId = (id: string) => document.getElementById(id)!;

    it('is a consumed no-op: focus stays, onMove stays quiet, to is null', () => {
      const onMove = vi.fn();
      const results: RoveResult[] = [];
      renderList([createItem('a'), bareItem('b')], {
        options: { onMove },
        onResult: (r) => results.push(r),
      });
      byId('a').focus();

      const event = pressKey('ArrowDown');

      expect(activeId()).toBe('a');
      expect(onMove).not.toHaveBeenCalled();
      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: null, extend: false },
      ]);
      expect(event.defaultPrevented).toBe(true);
    });

    it('is the same no-op for a focus key on an element that is not focusable', () => {
      const onMove = vi.fn();
      const results: RoveResult[] = [];
      const container = renderList([createItem('a')], {
        options: { onMove },
        onResult: (r) => results.push(r),
      });
      const panel = document.createElement('section');
      panel.setAttribute(KEYROVE_ATTR_FOCUS_KEY, 'KeyP');
      container.appendChild(panel);
      byId('a').focus();

      pressKey('KeyP');

      expect(activeId()).toBe('a');
      expect(onMove).not.toHaveBeenCalled();
      expect(results).toEqual([
        { action: 'focus', from: null, to: null, extend: false },
      ]);
    });

    it('puts the roving tab stop back where it was', () => {
      const items = ['a', 'b', 'c'].map((id) =>
        createItem(id, { roving: true, tabindex: '-1' }),
      );
      items[0].setAttribute('tabindex', '0');
      items[2].removeAttribute('tabindex');
      renderList(items);
      // Inert or hidden in a browser: focusable by its attributes, and still
      // refusing focus.
      vi.spyOn(items[1], 'focus').mockImplementation(() => {});
      vi.spyOn(items[2], 'focus').mockImplementation(() => {});
      byId('a').focus();

      pressKey('ArrowDown');
      pressKey('End');

      expect(activeId()).toBe('a');
      expect(items.map((item) => item.getAttribute('tabindex'))).toEqual([
        '0',
        '-1',
        null,
      ]);
    });

    it('walks on past every refusing item, firing onMove once, for the item that took focus', () => {
      const onMove = vi.fn();
      const items = ['a', 'b', 'c', 'd'].map((id) =>
        createItem(id, { roving: true, tabindex: '-1' }),
      );
      items[0].setAttribute('tabindex', '0');
      items[2].removeAttribute('tabindex');
      const results: RoveResult[] = [];
      renderList(items, {
        options: { onMove },
        onResult: (r) => results.push(r),
      });
      // Inert or hidden in a browser: focusable by its attributes, and still
      // refusing focus.
      vi.spyOn(items[1], 'focus').mockImplementation(() => {});
      vi.spyOn(items[2], 'focus').mockImplementation(() => {});
      byId('a').focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('d');
      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: byId('d'), extend: false },
      ]);
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(onMove).toHaveBeenCalledWith({
        action: 'next',
        from: byId('a'),
        to: byId('d'),
        extend: false,
      });
      expect(items.map((item) => item.getAttribute('tabindex'))).toEqual([
        '-1',
        '-1',
        null,
        '0',
      ]);
    });

    it('does not walk on from a focus key whose item refuses focus', () => {
      const b = createItem('b');
      b.setAttribute(KEYROVE_ATTR_FOCUS_KEY, 'KeyP');
      const results: RoveResult[] = [];
      renderList([createItem('a'), b, createItem('c')], {
        onResult: (r) => results.push(r),
      });
      vi.spyOn(b, 'focus').mockImplementation(() => {});
      byId('a').focus();

      pressKey('KeyP');

      expect(activeId()).toBe('a');
      expect(results).toEqual([
        { action: 'focus', from: byId('a'), to: null, extend: false },
      ]);
    });

    it('still moves to a bare item the roving stop makes focusable', () => {
      const onMove = vi.fn();
      const b = bareItem('b');
      b.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, 'true');
      renderList([createItem('a', { roving: true }), b], {
        options: { onMove },
      });
      byId('a').focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
      expect(b.getAttribute('tabindex')).toBe('0');
      expect(onMove).toHaveBeenCalledTimes(1);
    });

    it('counts focus handed on to a control inside the target as a move', () => {
      const onMove = vi.fn();
      const b = bareItem('b');
      const button = document.createElement('button');
      b.appendChild(button);
      renderList([createItem('a'), b], { options: { onMove } });
      // A composite item that forwards focus to its own control.
      b.focus = () => button.focus();
      byId('a').focus();

      pressKey('ArrowDown');

      expect(document.activeElement).toBe(button);
      expect(onMove).toHaveBeenCalledWith({
        action: 'next',
        from: byId('a'),
        to: b,
        extend: false,
      });
    });

    describe('entered from a focused root', () => {
      // DOM focus stays on the root, as in an APG listbox with
      // `aria-activedescendant`, and the app's own handler is chained after.
      const renderListbox = (
        items: HTMLElement[],
        { containerAttrs = {}, options }: RenderOptions = {},
      ) => {
        const root = document.createElement('div');
        root.setAttribute('tabindex', '0');
        root.setAttribute('role', 'listbox');
        Object.entries(containerAttrs).forEach(([key, value]) =>
          root.setAttribute(key, value),
        );
        root.append(...items);
        document.body.appendChild(root);
        const results: RoveResult[] = [];
        const chained = vi.fn();
        root.addEventListener('keydown', (e) => {
          const result = keyRove(e, options);
          results.push(result);
          if (!result) chained(e.code);
        });
        root.focus();

        return { root, results, chained };
      };

      const ACTIVE = { 'aria-activedescendant': 'a' };
      const CASES: Record<string, RenderOptions> = {
        'with aria-activedescendant': { containerAttrs: ACTIVE },
        'without aria-activedescendant': {},
        'in a looping list': {
          containerAttrs: { ...ACTIVE, 'data-keyrove-loop': '' },
        },
        'with the rovingTabindex option': {
          containerAttrs: ACTIVE,
          options: { rovingTabindex: true },
        },
      };

      for (const [name, render] of Object.entries(CASES)) {
        it(`leaves ↓ and ↑ untouched when no item takes focus: ${name}`, () => {
          const onMove = vi.fn();
          const { root, results, chained } = renderListbox(
            [bareItem('a'), bareItem('b')],
            { ...render, options: { ...render.options, onMove } },
          );

          const down = pressKey('ArrowDown');
          const up = pressKey('ArrowUp');

          expect(document.activeElement).toBe(root);
          expect(results).toEqual([null, null]);
          expect(down.defaultPrevented).toBe(false);
          expect(up.defaultPrevented).toBe(false);
          expect(chained.mock.calls).toEqual([['ArrowDown'], ['ArrowUp']]);
          expect(onMove).not.toHaveBeenCalled();
        });
      }

      it('leaves ↓ untouched over bare roving items, writing no stop', () => {
        const items = ['a', 'b'].map((id) => {
          const item = bareItem(id);
          item.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, 'true');

          return item;
        });
        const { results } = renderListbox(items);

        const event = pressKey('ArrowDown');

        expect(results).toEqual([null]);
        expect(event.defaultPrevented).toBe(false);
        expect(items.map((item) => item.getAttribute('tabindex'))).toEqual([
          null,
          null,
        ]);
      });

      it('leaves row and column moves untouched in a grid of bare cells', () => {
        const { root, results } = renderListbox(
          ['a', 'b', 'c', 'd'].map(bareItem),
          { containerAttrs: { 'data-keyrove-cols': '2' } },
        );

        const down = pressKey('ArrowDown');
        const right = pressKey('ArrowRight');

        expect(document.activeElement).toBe(root);
        expect(results).toEqual([null, null]);
        expect(down.defaultPrevented).toBe(false);
        expect(right.defaultPrevented).toBe(false);
      });

      it('leaves ↓ untouched when every focusable item refuses focus', () => {
        const items = ['a', 'b'].map((id) =>
          createItem(id, { tabindex: '-1' }),
        );
        // Inert or hidden in a browser.
        items.forEach((item) =>
          vi.spyOn(item, 'focus').mockImplementation(() => {}),
        );
        const { results } = renderListbox(items);

        const event = pressKey('ArrowDown');

        expect(results).toEqual([null]);
        expect(event.defaultPrevented).toBe(false);
      });

      it('still claims an entry that lands past a refusing item', () => {
        const items = ['a', 'b'].map((id) =>
          createItem(id, { tabindex: '-1' }),
        );
        vi.spyOn(items[0], 'focus').mockImplementation(() => {});
        const { results, chained } = renderListbox(items);

        const event = pressKey('ArrowDown');

        expect(activeId()).toBe('b');
        expect(results).toEqual([
          { action: 'next', from: null, to: byId('b'), extend: false },
        ]);
        expect(event.defaultPrevented).toBe(true);
        expect(chained).not.toHaveBeenCalled();
      });
    });
  });

  describe('an event already consumed', () => {
    // Two groups' worth of listeners over one list, as a component inside an
    // app shell wires them: both call keyRove on the same bubbling event.
    const renderNested = (onMove = vi.fn()) => {
      const outer = document.createElement('div');
      const inner = document.createElement('div');
      inner.setAttribute('data-keyrove-root', '');
      inner.append(createItem('a'), createItem('b'), createItem('c'));
      outer.appendChild(inner);
      document.body.appendChild(outer);
      const results: RoveResult[] = [];
      for (const listener of [inner, outer]) {
        listener.addEventListener('keydown', (e) =>
          results.push(keyRove(e, { onMove })),
        );
      }

      return { outer, inner, results };
    };

    const byId = (id: string) => document.getElementById(id)!;

    it('moves once when two ancestors call keyRove on the same press', () => {
      const onMove = vi.fn();
      const { results } = renderNested(onMove);
      byId('a').focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: byId('b'), extend: false },
        null,
      ]);
    });

    it('enters once when two ancestors call keyRove on the same press', () => {
      const onMove = vi.fn();
      const { inner, results } = renderNested(onMove);
      inner.tabIndex = -1;
      inner.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('a');
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(results).toEqual([
        { action: 'next', from: null, to: byId('a'), extend: false },
        null,
      ]);
    });

    it('leaves a key alone that a handler below canceled', () => {
      const results: RoveResult[] = [];
      renderList([createItem('a'), createItem('b')], {
        onResult: (r) => results.push(r),
      });
      byId('a').addEventListener('keydown', (e) => e.preventDefault());
      byId('a').focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('a');
      expect(results).toEqual([null]);
    });

    it('still lets an ancestor handle a key the handler below left untouched', () => {
      const { outer, results } = renderNested();
      const outside = createItem('outside', { focusKey: 'KeyO' });
      outer.appendChild(outside);
      byId('a').focus();

      // The focus key sits outside the inner listener's element, so only the
      // outer listener reaches it.
      pressKey('KeyO');

      expect(activeId()).toBe('outside');
      expect(results).toEqual([
        null,
        { action: 'focus', from: byId('a'), to: outside, extend: false },
      ]);
    });

    it('reads a hand-built event without the flag as not consumed', () => {
      const list = renderList([createItem('a'), createItem('b')]);
      byId('a').focus();
      const event = {
        code: 'ArrowDown',
        target: byId('a'),
        currentTarget: list,
        preventDefault: vi.fn(),
      };

      expect(keyRove(event)?.to).toBe(byId('b'));
      expect(
        keyRove({ ...event, target: byId('b'), defaultPrevented: true }),
      ).toBeNull();
      expect(activeId()).toBe('b');
    });
  });
});
