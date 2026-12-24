import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  KEYROVE_ATTR_COLS,
  KEYROVE_ATTR_EXTEND,
  KEYROVE_ATTR_LOOP,
} from '../../attributes';
import { keyRove } from '../../keyRove';
import type { KeyRoveOptions } from '../../index';
import {
  activeId,
  byId,
  named,
  nestedRoot,
  resetTestState,
  tabindexes,
} from '../testUtils';
import { createItem, renderList } from './testUtils';
import type { ItemSpec, RoveResult } from './testUtils';

afterEach(resetTestState);

const press = (code: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', {
    code,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  document.activeElement!.dispatchEvent(event);

  return event;
};

/** A focused listbox of bare options, whose current item the app keeps. */
const listbox = (
  current: string | null,
  specs: Record<string, ItemSpec> = { a: {}, b: {}, c: {} },
  containerAttrs: Record<string, string> = {},
) => {
  const options: KeyRoveOptions = { focus: false };
  const onMove = vi.fn();
  let last: RoveResult = null;
  const items = Object.entries(specs).map(([id, spec]) => createItem(id, spec));
  for (const item of items) item.removeAttribute('tabindex');
  const list = renderList(items, {
    containerAttrs: { id: 'list', tabindex: '0', ...containerAttrs },
    options,
    onResult: (result) => {
      last = result;
    },
  });
  options.from = current === null ? null : byId(current);
  options.onMove = (move) => {
    options.from = move.to;
    onMove(move);
  };
  list.focus();

  return { list, options, onMove, result: () => named(last) };
};

describe('keyRove with from and focus: false', () => {
  it('steps from the current item on each press and leaves focus on the list', () => {
    const { result } = listbox('a');

    expect(press('ArrowDown').defaultPrevented).toBe(true);
    expect(result()).toEqual({ action: 'next', from: 'a', to: 'b' });
    press('ArrowDown');
    expect(result()).toEqual({ action: 'next', from: 'b', to: 'c' });
    press('Home');
    expect(result()).toEqual({ action: 'home', from: 'c', to: 'a' });
    expect(activeId()).toBe('list');
  });

  it('writes no tabindex, in a roving group too', () => {
    const { options } = listbox('a');
    options.rovingTabindex = true;

    press('ArrowDown');

    expect(tabindexes('a', 'b', 'c')).toEqual({ a: null, b: null, c: null });
  });

  it('consumes the key at an edge and fires no onMove', () => {
    const { onMove, result } = listbox('c');

    expect(press('ArrowDown').defaultPrevented).toBe(true);
    expect(result()).toEqual({ action: 'next', from: 'c', to: null });
    press('End');
    expect(result()).toEqual({ action: 'end', from: 'c', to: null });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('reads the settings of the group: loop, columns, extend, skipped and disabled items', () => {
    const loop = listbox('c', undefined, { [KEYROVE_ATTR_LOOP]: '' });
    press('ArrowDown');
    expect(loop.result()?.to).toBe('a');
    resetTestState();

    const grid = listbox('a', undefined, { [KEYROVE_ATTR_COLS]: '2' });
    press('ArrowDown');
    expect(grid.result()).toEqual({ action: 'nextRow', from: 'a', to: 'c' });
    resetTestState();

    const extend = listbox('a', undefined, { [KEYROVE_ATTR_EXTEND]: '' });
    press('ArrowDown', { shiftKey: true });
    expect(extend.onMove.mock.calls[0][0]).toMatchObject({ extend: true });
    resetTestState();

    const passed = listbox('a', {
      a: {},
      b: { skip: true },
      c: { disabled: true },
      d: {},
    });
    press('ArrowDown');
    expect(passed.result()?.to).toBe('d');
  });

  it('keeps the column when the current grid cell becomes disabled', () => {
    const { result } = listbox(
      'b',
      { a: {}, b: {}, c: {}, d: {} },
      { [KEYROVE_ATTR_COLS]: '2' },
    );
    byId('b').setAttribute('disabled', '');

    press('ArrowDown');

    expect(result()).toEqual({ action: 'nextRow', from: 'b', to: 'd' });
  });

  it('passes over an inert item', () => {
    const { result } = listbox('a');
    byId('b').setAttribute('inert', '');

    press('ArrowDown');

    expect(result()?.to).toBe('c');
  });

  it('enters at either end with no current item, or one that has left the group', () => {
    const { options, result } = listbox(null);

    press('ArrowDown');
    expect(result()).toEqual({ action: 'next', from: null, to: 'a' });

    options.from = null;
    press('ArrowUp');
    expect(result()).toEqual({ action: 'prev', from: null, to: 'c' });

    byId('c').remove();
    press('ArrowDown');
    expect(result()).toEqual({ action: 'next', from: null, to: 'a' });
  });

  it('leaves Home and the page keys to the browser with no current item', () => {
    const { onMove } = listbox(null);

    for (const code of ['Home', 'End', 'PageUp', 'PageDown']) {
      expect(press(code).defaultPrevented).toBe(false);
    }
    expect(onMove).not.toHaveBeenCalled();
  });

  it('leaves the key alone when there is no item to enter', () => {
    const { result } = listbox(null, { a: { skip: true } });

    expect(press('ArrowDown').defaultPrevented).toBe(false);
    expect(result()).toBeNull();
  });

  it('moves from a field beside the items with fieldEdges, and leaves its other keys', () => {
    const { list, options, result } = listbox('a');
    const field = document.createElement('input');
    field.id = 'field';
    field.value = 'abc';
    list.prepend(field);
    field.focus();

    expect(press('ArrowDown').defaultPrevented).toBe(false);

    options.fieldEdges = true;
    press('ArrowDown');

    expect(result()).toEqual({ action: 'next', from: 'a', to: 'b' });
    expect(press('Home').defaultPrevented).toBe(false);
    expect(press('KeyB', { key: 'b' }).defaultPrevented).toBe(false);
    expect(activeId()).toBe('field');
  });

  it('still moves focus for a focus key', () => {
    const { options, onMove } = listbox('a');
    byId('c').setAttribute('tabindex', '-1');
    options.focusKeys = { F6: '#c' };

    press('F6');

    expect(activeId()).toBe('c');
    expect(named(onMove.mock.calls[0][0])).toEqual({
      action: 'focus',
      from: null,
      to: 'c',
    });
  });
});

describe('keyRove with one of from and focus', () => {
  /** A roving list with its stop and focus on `b`. */
  const roving = (options: (list: HTMLElement) => KeyRoveOptions) => {
    const list = renderList(
      ['a', 'b', 'c', 'd'].map((id) =>
        createItem(id, { roving: true, tabindex: id === 'b' ? '0' : '-1' }),
      ),
    );
    byId('b').focus();

    return named(
      keyRove(
        {
          code: 'ArrowDown',
          target: byId('b'),
          currentTarget: list,
          preventDefault: () => {},
        },
        options(list),
      ),
    );
  };

  it('focuses the item after from, wherever focus is, and carries the stop', () => {
    const move = roving(() => ({ from: byId('c') }));

    expect(move).toEqual({ action: 'next', from: 'c', to: 'd' });
    expect(activeId()).toBe('d');
    expect(tabindexes('a', 'b', 'c', 'd')).toEqual({
      a: '-1',
      b: '-1',
      c: '-1',
      d: '0',
    });
  });

  it('enters the group for a null from, whatever is focused', () => {
    const move = roving(() => ({ from: null }));

    expect(move).toEqual({ action: 'next', from: null, to: 'a' });
    expect(activeId()).toBe('a');
  });

  it('starts from an item of a nested root', () => {
    const move = roving((list) => {
      const nested = nestedRoot(createItem('nested'));
      list.insertBefore(nested, byId('d'));

      return { from: byId('nested'), focus: false };
    });

    expect(move).toEqual({ action: 'next', from: 'nested', to: 'd' });
  });

  it('reports entry at the roving stop while focus stays on the root', () => {
    const { list, options, onMove, result } = listbox(null);
    delete options.from;
    options.rovingTabindex = true;
    byId('b').tabIndex = 0;

    expect(press('ArrowDown').defaultPrevented).toBe(true);
    expect(result()).toEqual({ action: 'next', from: 'b', to: 'b' });
    expect(onMove).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(list);
  });

  it('reports the move from the focused item without making it', () => {
    const move = roving(() => ({ focus: false }));

    expect(move).toEqual({ action: 'next', from: 'b', to: 'c' });
    expect(activeId()).toBe('b');
    expect(tabindexes('b', 'c')).toEqual({ b: '0', c: '-1' });
  });
});
