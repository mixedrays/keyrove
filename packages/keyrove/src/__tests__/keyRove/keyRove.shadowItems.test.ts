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

describe('items in a shadow root inside another item', () => {
  it.each<[string, string[], ShadowRootMode?]>([
    ['an item around its host', ['card', 'b1', 'b2', 'z']],
    ['its host', ['host', 'b1', 'b2', 'z']],
    ['an item listed after them', ['b1', 'b2', 'card', 'z']],
    ['its host, the root closed', ['host', 'b1', 'b2', 'z'], 'closed'],
  ])('are left one by one, with %s', (_, ids, mode = 'open') => {
    document.body.innerHTML = `
      <div id="root">
        <div id="card" tabindex="-1"><div id="host" tabindex="-1"></div></div>
        <button id="z">Z</button>
      </div>`;
    const shadow = byId('host').attachShadow({ mode });
    shadow.innerHTML = '<button id="b1">1</button><button id="b2">2</button>';
    const items = ids.map((id) => shadow.getElementById(id) ?? byId(id));
    const results = listen(byId('root'), { items: () => items });
    items[0].focus();

    for (const code of [
      ...Array(items.length).fill('ArrowDown'),
      ...Array(items.length).fill('ArrowUp'),
    ]) {
      pressKey(code, byId('host'));
    }

    expect(results.map((result) => result?.to?.id)).toEqual([
      ...ids.slice(1),
      undefined,
      ...ids.slice(0, -1).reverse(),
      undefined,
    ]);
  });

  it('pass over a host that refuses focus', () => {
    document.body.innerHTML = `
      <div id="root"><button id="a">A</button><div id="host"></div></div>`;
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = '<button id="b1">1</button>';
    const b1 = shadow.getElementById('b1')!;
    const results = listen(byId('root'), {
      items: () => [byId('a'), byId('host'), b1],
    });
    b1.focus();

    pressKey('ArrowUp', byId('host'));

    expect(results.map(named)).toEqual([
      { action: 'prev', from: 'b1', to: 'a' },
    ]);
  });
});
