import { afterEach, describe, expect, it, vi } from 'vitest';
import { followFocus } from '../../followFocus';
import { rove } from '../../rove';
import {
  activeId,
  byId,
  named,
  resetTestState,
  tabindexes,
} from '../testUtils';
import { createItem, pressKey, renderList, stops } from './testUtils';
import type { RoveResult } from './testUtils';

afterEach(resetTestState);

const button = (id: string) => {
  const element = document.createElement('button');
  element.id = id;

  return element;
};

const onFocus = (id: string, handOn: () => void) =>
  byId(id).addEventListener('focus', handOn);

const renderRovingList = () => {
  document.body.append(button('out'));
  const onMove = vi.fn();
  const results: RoveResult[] = [];
  const root = renderList(
    ['a', 'b', 'c', 'd'].map((id) =>
      createItem(id, { roving: true, tabindex: id === 'a' ? '0' : '-1' }),
    ),
    { options: { onMove }, onResult: (result) => results.push(result) },
  );
  byId('a').focus();

  return { root, onMove, results };
};

describe('an item that hands focus on', () => {
  it('ends a key press where its handler sent focus', () => {
    const { onMove, results } = renderRovingList();
    onFocus('b', () => byId('out').focus());

    const press = pressKey('ArrowDown');

    expect(activeId()).toBe('out');
    expect(results.map(named)).toEqual([
      { action: 'next', from: 'a', to: null },
    ]);
    expect(press.defaultPrevented).toBe(true);
    expect(onMove).not.toHaveBeenCalled();
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '0', b: '-1', c: '-1' });
  });

  it('ends a move from code the same way', () => {
    const { root, onMove } = renderRovingList();
    onFocus('b', () => byId('out').focus());

    const move = rove(root, 'next', { onMove });

    expect(activeId()).toBe('out');
    expect(named(move)).toEqual({ action: 'next', from: 'a', to: null });
    expect(onMove).not.toHaveBeenCalled();
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '0', b: '-1', c: '-1' });
  });

  it('leaves one stop where followFocus moved it with the focus handed on', () => {
    const { root } = renderRovingList();
    root.addEventListener('focusin', (e) => followFocus(e));
    onFocus('b', () => byId('d').focus());

    pressKey('ArrowDown');

    expect(activeId()).toBe('d');
    expect(tabindexes('a', 'b', 'c', 'd')).toEqual({
      a: '-1',
      b: '-1',
      c: '-1',
      d: '0',
    });
  });

  it('is still passed over where it refuses focus', () => {
    const { results } = renderRovingList();
    vi.spyOn(byId('b'), 'focus').mockImplementation(() => {});

    pressKey('ArrowDown');

    expect(activeId()).toBe('c');
    expect(results.map(named)).toEqual([
      { action: 'next', from: 'a', to: 'c' },
    ]);
  });

  it.each([
    ['inside the same shadow root', true],
    ['out of the shadow root', false],
  ])('keeps focus handed on %s', (_, inside) => {
    const host = document.createElement('div');
    document.body.append(host, button('out'));
    const shadow = host.attachShadow({ mode: 'open' });
    const list = document.createElement('div');
    const [a, b, c] = ['a', 'b', 'c'].map((id) => createItem(id));
    const out = inside ? button('inner') : byId('out');
    list.append(a, b, c);
    shadow.append(list);
    if (inside) shadow.append(out);
    b.addEventListener('focus', () => out.focus());
    a.focus();

    rove(list, 'next');

    expect((out.getRootNode() as ShadowRoot).activeElement).toBe(out);
  });

  it('keeps focus handed from a shadow root to another element outside it', () => {
    const host = document.createElement('div');
    document.body.append(button('start'), host, button('out'));
    const list = document.createElement('div');
    const [a, b] = ['a', 'b'].map((id) => createItem(id));
    list.append(a, b);
    host.attachShadow({ mode: 'open' }).append(list);
    a.addEventListener('focus', () => byId('out').focus());
    byId('start').focus();

    const move = rove(list, 'next');

    expect(activeId()).toBe('out');
    expect(move?.to).toBeNull();
  });

  it.each([
    ['blurs it, by key', () => byId('b').blur(), () => pressKey('ArrowDown')],
    [
      'removes it, by key',
      () => byId('b').remove(),
      () => pressKey('ArrowDown'),
    ],
    [
      'blurs it, by rove',
      () => byId('b').blur(),
      () => rove(byId('a').parentElement, 'next'),
    ],
    [
      'removes it, by rove',
      () => byId('b').remove(),
      () => rove(byId('a').parentElement, 'next'),
    ],
  ])('is passed over where its handler %s', (_, dropFocus, move) => {
    const { root } = renderRovingList();
    onFocus('b', dropFocus);

    move();

    expect(activeId()).toBe('c');
    expect(stops(root)).toEqual(['c']);
  });

  it('is still a move where focus goes to a control inside it', () => {
    const { results, onMove } = renderRovingList();
    byId('b').append(button('inner'));
    onFocus('b', () => byId('inner').focus());

    pressKey('ArrowDown');

    expect(activeId()).toBe('inner');
    expect(results.map(named)).toEqual([
      { action: 'next', from: 'a', to: 'b' },
    ]);
    expect(onMove).toHaveBeenCalledTimes(1);
  });
});
