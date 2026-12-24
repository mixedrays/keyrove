import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTypeahead } from '../../createTypeahead';
import { keyRove } from '../../keyRove';
import { rove } from '../../rove';
import { activeId, byId, named, resetTestState } from '../testUtils';
import { pressKey, stops } from './testUtils';
import type { RoveResult } from './testUtils';

afterEach(resetTestState);

const item = (id: string, attributes = 'tabindex="-1"') =>
  `<button id="${id}" data-keyrove-item data-keyrove-roving-tabindex ${attributes}>${id}</button>`;

const HOLDER = 'tabindex="0" disabled';

const render = (items: string) => {
  document.body.innerHTML = `
    <button id="out">Next</button>
    <div id="root" data-keyrove-root tabindex="-1">${items}</div>`;
  const root = byId('root');
  const typeahead = createTypeahead();
  const results: RoveResult[] = [];
  root.addEventListener('keydown', (e) => {
    const result = keyRove(e);
    results.push(result);
    if (!result) typeahead(e);
  });

  return { root, results };
};

const LIST = `
  ${item('a')}
  ${item('b', HOLDER)}
  ${item('c')}
  ${item('d', 'tabindex="-1" data-keyrove-focus-key="alt+KeyD"')}`;

const type = (key: string) =>
  document.activeElement!.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );

describe('a move in a group whose stop is on a disabled item', () => {
  it.each<[string, string, (root: Element) => void, string]>([
    ['rove from outside', 'out', (root) => rove(root, 'next'), 'a'],
    ['an arrow from an item', 'c', () => pressKey('ArrowDown'), 'd'],
    [
      'a focus key',
      'root',
      () => pressKey('KeyD', undefined, { altKey: true }),
      'd',
    ],
    ['typeahead', 'root', () => type('c'), 'c'],
  ])('takes the stop along on %s', (_, from, move, to) => {
    const { root } = render(LIST);
    byId(from).focus();

    move(root);

    expect(activeId()).toBe(to);
    expect(stops(root)).toEqual([to]);
  });

  it('keeps one stop over the moves that follow, and once the item is enabled again', () => {
    const { root } = render(LIST);
    byId('root').focus();

    pressKey('ArrowDown');
    pressKey('ArrowDown');
    byId('b').removeAttribute('disabled');

    expect(activeId()).toBe('c');
    expect(stops(root)).toEqual(['c']);
  });

  it('takes the stop from an item a fieldset disables', () => {
    const { root } = render(`
      ${item('a')}
      <fieldset disabled>${item('b', 'tabindex="0"')}</fieldset>`);
    byId('root').focus();

    pressKey('ArrowDown');

    expect(stops(root)).toEqual(['a']);
  });

  it('puts the stop back when the target refuses focus', () => {
    const { root } = render(`${item('a')}${item('b', HOLDER)}`);
    vi.spyOn(byId('a'), 'focus').mockImplementation(() => {});
    byId('root').focus();

    pressKey('ArrowDown');

    expect(activeId()).toBe('root');
    expect(stops(root)).toEqual(['b']);
  });

  it('enters at the first item with no origin and moves the stop', () => {
    const { root, results } = render(LIST);
    byId('root').focus();

    pressKey('ArrowDown');

    expect(activeId()).toBe('a');
    expect(stops(root)).toEqual(['a']);
    expect(results.map(named)).toEqual([
      { action: 'next', from: null, to: 'a' },
    ]);
  });

  it("leaves a nested root's stop on its disabled item", () => {
    const { root } = render(`
      ${item('a', 'tabindex="0"')}
      <div data-keyrove-root>${item('n', HOLDER)}</div>
      ${item('c')}`);
    byId('a').focus();

    pressKey('ArrowDown');

    expect(activeId()).toBe('c');
    expect(stops(root)).toEqual(['n', 'c']);
  });
});
