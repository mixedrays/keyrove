import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  KEYROVE_ATTR_EXTEND,
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_ORIENTATION,
} from '../../attributes';
import { createTypeahead } from '../../createTypeahead';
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

const SHIFT = { shiftKey: true };
const CTRL_SHIFT = { ctrlKey: true, shiftKey: true };

const byId = (id: string) => document.getElementById(id)!;

const items = (...ids: string[]) => ids.map((id) => createItem(id));

const renderCapturing = (ids: string[], renderOptions: RenderOptions = {}) => {
  const results: RoveResult[] = [];
  renderList(items(...ids), {
    ...renderOptions,
    onResult: (result) => results.push(result),
  });

  return results;
};

describe('keyRove extend', () => {
  describe('a vertical list', () => {
    it('makes the arrow moves with Shift held and reports them as extending', () => {
      const results = renderCapturing(['a', 'b', 'c'], {
        options: { extend: true },
      });
      byId('a').focus();

      const down = pressKey('ArrowDown', byId('a'), SHIFT);
      const up = pressKey('ArrowUp', byId('b'), SHIFT);

      expect(down.defaultPrevented).toBe(true);
      expect(up.defaultPrevented).toBe(true);
      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: byId('b'), extend: true },
        { action: 'prev', from: byId('b'), to: byId('a'), extend: true },
      ]);
    });

    it('reads the setting from the root attribute', () => {
      const results = renderCapturing(['a', 'b'], {
        containerAttrs: { [KEYROVE_ATTR_EXTEND]: '' },
      });
      byId('a').focus();

      pressKey('ArrowDown', byId('a'), SHIFT);

      expect(activeId()).toBe('b');
      expect(results[0]).toMatchObject({ action: 'next', extend: true });
    });

    it('turns off with the attribute set to false', () => {
      const results = renderCapturing(['a', 'b'], {
        containerAttrs: { [KEYROVE_ATTR_EXTEND]: 'false' },
      });
      byId('a').focus();

      pressKey('ArrowDown', byId('a'), SHIFT);

      expect(results).toEqual([null]);
    });

    it('lets the option override the attribute', () => {
      const results = renderCapturing(['a', 'b'], {
        containerAttrs: { [KEYROVE_ATTR_EXTEND]: '' },
        options: { extend: false },
      });
      byId('a').focus();

      pressKey('ArrowDown', byId('a'), SHIFT);

      expect(results).toEqual([null]);
    });

    it('goes to the ends with Shift+Home and Shift+End', () => {
      const results = renderCapturing(['a', 'b', 'c'], {
        options: { extend: true },
      });
      byId('b').focus();

      pressKey('End', byId('b'), SHIFT);
      pressKey('Home', byId('c'), SHIFT);

      expect(results).toEqual([
        { action: 'end', from: byId('b'), to: byId('c'), extend: true },
        { action: 'home', from: byId('c'), to: byId('a'), extend: true },
      ]);
    });

    it('goes to the ends with Ctrl+Shift+Home and Ctrl+Shift+End, as the APG listbox names', () => {
      const results = renderCapturing(['a', 'b', 'c'], {
        options: { extend: true },
      });
      byId('b').focus();

      pressKey('End', byId('b'), CTRL_SHIFT);
      pressKey('Home', byId('c'), CTRL_SHIFT);

      expect(results).toEqual([
        { action: 'end', from: byId('b'), to: byId('c'), extend: true },
        { action: 'home', from: byId('c'), to: byId('a'), extend: true },
      ]);
    });

    it('leaves a bare Ctrl+Home alone', () => {
      const results = renderCapturing(['a', 'b'], {
        options: { extend: true },
      });
      byId('b').focus();

      const event = pressKey('Home', byId('b'), { ctrlKey: true });

      expect(results).toEqual([null]);
      expect(event.defaultPrevented).toBe(false);
    });

    it('makes page jumps with Shift+PageUp and Shift+PageDown', () => {
      const results = renderCapturing(['a', 'b', 'c', 'd'], {
        options: { extend: true, pageLength: 2 },
      });
      byId('a').focus();

      pressKey('PageDown', byId('a'), SHIFT);
      pressKey('PageUp', byId('c'), SHIFT);

      expect(results).toEqual([
        { action: 'pageDown', from: byId('a'), to: byId('c'), extend: true },
        { action: 'pageUp', from: byId('c'), to: byId('a'), extend: true },
      ]);
    });

    it('enters the group with Shift+ArrowDown from outside', () => {
      const results: RoveResult[] = [];
      const container = renderList(items('a', 'b'), {
        options: { extend: true },
        onResult: (result) => results.push(result),
      });
      container.setAttribute('tabindex', '0');
      container.focus();

      pressKey('ArrowDown', container, SHIFT);

      expect(results).toEqual([
        { action: 'next', from: null, to: byId('a'), extend: true },
      ]);
    });

    it('reports a consumed no-op at the end as extending', () => {
      const results = renderCapturing(['a', 'b'], {
        options: { extend: true },
      });
      byId('b').focus();

      const event = pressKey('ArrowDown', byId('b'), SHIFT);

      expect(event.defaultPrevented).toBe(true);
      expect(results).toEqual([
        { action: 'next', from: byId('b'), to: null, extend: true },
      ]);
    });
  });

  describe('orientation and reading direction', () => {
    it('moves to the next item with Shift+ArrowLeft in a horizontal right-to-left list', () => {
      const results = renderCapturing(['a', 'b'], {
        containerAttrs: {
          [KEYROVE_ATTR_ORIENTATION]: 'horizontal',
          dir: 'rtl',
        },
        options: { extend: true },
      });
      byId('a').focus();

      pressKey('ArrowLeft', byId('a'), SHIFT);

      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: byId('b'), extend: true },
      ]);
    });

    it('answers all four Shift+arrow combos in a list in both orientations', () => {
      const results = renderCapturing(['a', 'b', 'c'], {
        options: { extend: true, orientation: 'both' },
      });
      byId('a').focus();

      pressKey('ArrowDown', byId('a'), SHIFT);
      pressKey('ArrowRight', byId('b'), SHIFT);
      pressKey('ArrowUp', byId('c'), SHIFT);
      pressKey('ArrowLeft', byId('b'), SHIFT);

      expect(results.map((result) => [result?.action, result?.to?.id])).toEqual(
        [
          ['next', 'b'],
          ['next', 'c'],
          ['prev', 'b'],
          ['prev', 'a'],
        ],
      );
    });
  });

  describe('a grid', () => {
    // 0 1 2
    // 3 4 5
    // 6 7 8
    const renderExtendingGrid = () => {
      const results: RoveResult[] = [];
      renderGrid(9, 3, {
        options: { extend: true },
        onResult: (result) => results.push(result),
      });

      return results;
    };

    const press = (code: string, from: string, modifiers = SHIFT) => {
      byId(from).focus();
      pressKey(code, byId(from), modifiers);
    };

    it('moves by cell and by row with Shift+arrows', () => {
      const results = renderExtendingGrid();

      press('ArrowRight', '4');
      press('ArrowLeft', '4');
      press('ArrowDown', '4');
      press('ArrowUp', '4');

      expect(results).toEqual([
        { action: 'next', from: byId('4'), to: byId('5'), extend: true },
        { action: 'prev', from: byId('4'), to: byId('3'), extend: true },
        { action: 'nextRow', from: byId('4'), to: byId('7'), extend: true },
        { action: 'prevRow', from: byId('4'), to: byId('1'), extend: true },
      ]);
    });

    it('reports a Shift+ArrowDown landing on a short last row as extending', () => {
      const results: RoveResult[] = [];
      renderGrid(5, 3, {
        options: { extend: true },
        onResult: (result) => results.push(result),
      });

      press('ArrowDown', '2');

      expect(results).toEqual([
        { action: 'nextRow', from: byId('2'), to: byId('4'), extend: true },
      ]);
    });

    it('goes to the row ends with Shift+Home and Shift+End', () => {
      const results = renderExtendingGrid();

      press('Home', '4');
      press('End', '4');

      expect(results).toEqual([
        { action: 'homeRow', from: byId('4'), to: byId('3'), extend: true },
        { action: 'endRow', from: byId('4'), to: byId('5'), extend: true },
      ]);
    });

    it('goes to the first and last cells with Ctrl+Shift+Home and Ctrl+Shift+End', () => {
      const results = renderExtendingGrid();

      press('Home', '4', CTRL_SHIFT);
      press('End', '4', CTRL_SHIFT);

      expect(results).toEqual([
        { action: 'home', from: byId('4'), to: byId('0'), extend: true },
        { action: 'end', from: byId('4'), to: byId('8'), extend: true },
      ]);
    });
  });

  describe('onMove', () => {
    it('receives extend true with Shift and false without', () => {
      const onMove = vi.fn();
      renderList(items('a', 'b', 'c'), { options: { extend: true, onMove } });
      byId('a').focus();

      pressKey('ArrowDown', byId('a'), SHIFT);
      pressKey('ArrowDown', byId('b'));

      expect(onMove.mock.calls).toEqual([
        [{ action: 'next', from: byId('a'), to: byId('b'), extend: true }],
        [{ action: 'next', from: byId('b'), to: byId('c'), extend: false }],
      ]);
    });
  });

  describe('without extend', () => {
    it('leaves Shift+ArrowDown untouched', () => {
      const results = renderCapturing(['a', 'b']);
      byId('a').focus();

      const event = pressKey('ArrowDown', byId('a'), SHIFT);

      expect(results).toEqual([null]);
      expect(event.defaultPrevented).toBe(false);
      expect(activeId()).toBe('a');
    });

    it('reports extend false for a plain move', () => {
      const results = renderCapturing(['a', 'b']);
      byId('a').focus();

      pressKey('ArrowDown', byId('a'));

      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: byId('b'), extend: false },
      ]);
    });

    it('reports extend false for an explicit shift combo', () => {
      const results = renderCapturing(['a', 'b'], {
        options: { keys: { next: 'shift+KeyJ' } },
      });
      byId('a').focus();

      pressKey('KeyJ', byId('a'), SHIFT);

      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: byId('b'), extend: false },
      ]);
    });
  });

  describe('explicit bindings and other keys', () => {
    it('leaves Shift+Tab untouched', () => {
      const results = renderCapturing(['a', 'b'], {
        options: { extend: true },
      });
      byId('b').focus();

      const event = pressKey('Tab', byId('b'), SHIFT);

      expect(results).toEqual([null]);
      expect(event.defaultPrevented).toBe(false);
    });

    it('adds no Shift variant to an explicit binding', () => {
      const results = renderCapturing(['a', 'b'], {
        options: { extend: true, keys: { next: 'KeyJ' } },
      });
      byId('a').focus();

      const event = pressKey('KeyJ', byId('a'), SHIFT);

      expect(results).toEqual([null]);
      expect(event.defaultPrevented).toBe(false);
    });

    it('reports an explicit shift combo as extending', () => {
      const results = renderCapturing(['a', 'b'], {
        options: { extend: true, keys: { next: 'ArrowDown, shift+KeyJ' } },
      });
      byId('a').focus();

      pressKey('KeyJ', byId('a'), SHIFT);

      expect(results).toEqual([
        { action: 'next', from: byId('a'), to: byId('b'), extend: true },
      ]);
    });

    it('returns null for Shift+arrow from an editable target', () => {
      const results: RoveResult[] = [];
      const container = renderList(items('a'), {
        options: { extend: true },
        onResult: (result) => results.push(result),
      });
      const input = document.createElement('input');
      input.setAttribute(KEYROVE_ATTR_ITEM, '');
      container.appendChild(input);
      input.focus();

      const event = pressKey('ArrowUp', input, SHIFT);

      expect(results).toEqual([null]);
      expect(event.defaultPrevented).toBe(false);
    });

    it('lets a capital typed with Shift reach typeahead', () => {
      const typeahead = createTypeahead();
      const container = document.createElement('div');
      container.innerHTML = `
        <div id="a" data-keyrove-item tabindex="0">Drafts</div>
        <div id="b" data-keyrove-item tabindex="0">Sent</div>
      `;
      document.body.appendChild(container);
      const results: unknown[] = [];
      container.addEventListener('keydown', (e) => {
        results.push(keyRove(e, { extend: true }) || typeahead(e));
      });
      byId('a').focus();

      byId('a').dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'S',
          code: 'KeyS',
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );

      expect(activeId()).toBe('b');
      expect(results).toEqual([
        { action: 'typeahead', from: byId('a'), to: byId('b') },
      ]);
    });
  });

  describe('moves that never extend', () => {
    it('reports a focus key held with Shift as not extending', () => {
      const results = renderCapturing(['a', 'b'], {
        options: { extend: true, focusKeys: { 'shift+KeyE': '#b' } },
      });
      byId('a').focus();

      pressKey('KeyE', byId('a'), SHIFT);

      expect(results).toEqual([
        { action: 'focus', from: byId('a'), to: byId('b'), extend: false },
      ]);
    });

    it('reports exit and enter held with Shift as not extending', () => {
      const listener = document.createElement('div');
      listener.innerHTML = `
        <div id="outer" data-keyrove-item tabindex="0">
          <div data-keyrove-root data-keyrove-exit-key="shift+Escape">
            <div id="inner" data-keyrove-item tabindex="0">Inner</div>
          </div>
        </div>
      `;
      listener.setAttribute('data-keyrove-enter-key', 'shift+Enter');
      listener.setAttribute(KEYROVE_ATTR_EXTEND, '');
      document.body.appendChild(listener);
      const results: RoveResult[] = [];
      listener.addEventListener('keydown', (e) => results.push(keyRove(e)));
      byId('outer').focus();

      pressKey('Enter', byId('outer'), SHIFT);
      pressKey('Escape', byId('inner'), SHIFT);

      expect(results).toEqual([
        {
          action: 'enter',
          from: byId('outer'),
          to: byId('inner'),
          extend: false,
        },
        {
          action: 'exit',
          from: byId('inner'),
          to: byId('outer'),
          extend: false,
        },
      ]);
    });
  });
});
