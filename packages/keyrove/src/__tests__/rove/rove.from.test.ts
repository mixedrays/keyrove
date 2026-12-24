import { afterEach, describe, expect, it, vi } from 'vitest';
import { rove } from '../../index';
import type { KeyRoveOptions, StrideAction } from '../../index';
import { activeId, byId, named, resetTestState } from '../testUtils';

afterEach(resetTestState);

/** Bare options, with focus on a field outside them. */
const mount = () => {
  document.body.innerHTML = `
    <input id="field">
    <ul id="list">
      <li id="a" data-keyrove-item></li>
      <li id="b" data-keyrove-item></li>
      <li id="c" data-keyrove-item></li>
    </ul>
  `;
  byId('field').focus();
};

describe('rove with from and focus', () => {
  it.each<[StrideAction, string | null, string | null]>([
    ['next', 'a', 'b'],
    ['prev', 'c', 'b'],
    ['home', 'c', 'a'],
    ['end', 'a', 'c'],
    ['next', 'c', null],
    ['next', null, 'a'],
    ['prev', null, 'c'],
    ['end', null, 'c'],
  ])('%s from %s reports %s and leaves focus alone', (action, from, to) => {
    mount();
    const onMove = vi.fn();
    const options: KeyRoveOptions = {
      from: from === null ? null : byId(from),
      focus: false,
      onMove,
    };

    const move = rove(byId('list'), action, options);

    expect(named(move)).toEqual({ action, from, to });
    expect(activeId()).toBe('field');
    expect(onMove.mock.calls).toEqual(to ? [[move]] : []);
  });

  it('enters where from is not an item of the group', () => {
    mount();

    expect(
      named(rove(byId('list'), 'next', { from: byId('field'), focus: false })),
    ).toEqual({ action: 'next', from: null, to: 'a' });
  });

  it('reports a no-op when the destination already has focus', () => {
    mount();
    byId('b').tabIndex = 0;
    byId('b').focus();
    const onMove = vi.fn();

    const move = rove(byId('list'), 'next', { from: byId('a'), onMove });

    expect(named(move)).toEqual({ action: 'next', from: 'a', to: null });
    expect(onMove).not.toHaveBeenCalled();
    expect(activeId()).toBe('b');
  });

  it('focuses the item after from', () => {
    mount();
    byId('c').setAttribute('tabindex', '-1');

    expect(named(rove(byId('list'), 'next', { from: byId('b') }))).toEqual({
      action: 'next',
      from: 'b',
      to: 'c',
    });
    expect(activeId()).toBe('c');
  });

  it('makes no move past the end when from is given, rather than focusing it', () => {
    mount();
    byId('c').setAttribute('tabindex', '0');

    expect(named(rove(byId('list'), 'next', { from: byId('c') }))?.to).toBe(
      null,
    );
    expect(activeId()).toBe('field');
  });

  it('peeks from the roving stop without focusing it', () => {
    mount();
    byId('b').setAttribute('tabindex', '0');
    const options: KeyRoveOptions = { rovingTabindex: true, focus: false };

    expect(named(rove(byId('list'), 'next', options))).toEqual({
      action: 'next',
      from: 'b',
      to: 'c',
    });
    expect(byId('b').getAttribute('tabindex')).toBe('0');
    expect(activeId()).toBe('field');
  });

  it('returns null when no item can be entered', () => {
    document.body.innerHTML = '<ul id="list"></ul>';

    expect(rove(byId('list'), 'next', { from: null, focus: false })).toBeNull();
  });
});
