import { afterEach, describe, expect, it } from 'vitest';
import { followFocus } from '../../followFocus';
import { keyRove } from '../../keyRove';
import type { KeyRoveOptions } from '../../types';
import { byId, named, resetTestState, tabindexes } from '../testUtils';
import { pressKey } from './testUtils';
import type { RoveResult } from './testUtils';

afterEach(resetTestState);

const listen = (root: Element, options: KeyRoveOptions) => {
  const results: RoveResult[] = [];
  root.addEventListener('keydown', (e) =>
    results.push(keyRove(e as KeyboardEvent, options)),
  );

  return results;
};

describe('items slotted into a shadow tree', () => {
  const mountSlotted = (settings: KeyRoveOptions) => {
    document.body.innerHTML = `
      <div id="host">
        <button id="a" tabindex="0">A</button>
        <button id="b" tabindex="-1">B</button>
        <button id="c" tabindex="-1">C</button>
      </div>`;
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = '<div id="root"><slot></slot></div>';
    const root = shadow.getElementById('root')!;
    const options: KeyRoveOptions = {
      items: (from) => from.querySelector('slot')!.assignedElements(),
      ...settings,
    };

    return { root, options, results: listen(root, options) };
  };

  it.each([[false], [true]])(
    'move from the focused one, with rovingTabindex %s',
    (rovingTabindex) => {
      const { results } = mountSlotted({ rovingTabindex });
      byId('a').focus();

      for (const code of [
        'ArrowDown',
        'ArrowDown',
        'ArrowDown',
        'ArrowUp',
        'Home',
      ]) {
        pressKey(code);
      }

      expect(results.map(named)).toEqual([
        { action: 'next', from: 'a', to: 'b' },
        { action: 'next', from: 'b', to: 'c' },
        { action: 'next', from: 'c', to: null },
        { action: 'prev', from: 'c', to: 'b' },
        { action: 'home', from: 'b', to: 'a' },
      ]);
    },
  );

  it('take the stop from followFocus', () => {
    const { root, options } = mountSlotted({ rovingTabindex: true });
    root.addEventListener('focusin', (e) =>
      followFocus(e as FocusEvent, options),
    );

    byId('c').focus();

    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '-1', c: '0' });
  });

  it('count the innermost where they nest', () => {
    const { results } = mountSlotted({
      items: () => ['a', 'b', 'inner', 'c'].map(byId),
    });
    byId('b').innerHTML = '<span id="inner" tabindex="-1"></span>';
    byId('inner').focus();

    pressKey('ArrowDown');

    expect(results.map(named)).toEqual([
      { action: 'next', from: 'inner', to: 'c' },
    ]);
  });
});
