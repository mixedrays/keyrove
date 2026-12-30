import { afterEach, describe, expect, it } from 'vitest';
import { followFocus } from '../../followFocus';
import type { KeyRoveOptions } from '../../types';
import {
  activeId,
  byId,
  mountInPageRoot,
  named,
  nestedRoot,
  resetTestState,
  slottedCases,
  tabindexes,
} from '../testUtils';
import { createItem, listen, pressKey } from './testUtils';

afterEach(resetTestState);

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

it.each(slottedCases)(
  'items slotted on a page that is a root move among themselves and carry their own stop, given the %s and %s',
  (...slottedCase) => {
    const { scope, options } = mountInPageRoot(...slottedCase);
    const results = listen(scope, options);
    byId('b').focus();

    pressKey('ArrowDown');

    expect(results.map(named)).toEqual([
      { action: 'next', from: 'b', to: 'c' },
    ]);
    expect(activeId()).toBe('c');
    expect(tabindexes('p', 'a', 'b', 'c')).toEqual({
      p: '0',
      a: '-1',
      b: '-1',
      c: '0',
    });
  },
);

describe('the root of slotted items', () => {
  const pages = [
    ['a page root', 'data-keyrove-root'],
    ['no page root', ''],
  ];

  it('keeps its stop when a move lands in a nested root slotted with them', () => {
    const { scope, options } = mountInPageRoot(
      'root element',
      "each root's items",
    );
    byId('b').after(
      nestedRoot(createItem('n1', { tabindex: '-1' }), createItem('n2')),
    );
    const items = () => ['a', 'b', 'n1', 'n2', 'c'].map(byId);
    const results = listen(scope, { ...options, items });
    byId('b').focus();

    pressKey('ArrowDown');

    expect(results.map(named)).toEqual([
      { action: 'next', from: 'b', to: 'n1' },
    ]);
    expect(tabindexes('a', 'b', 'n1', 'n2', 'c')).toEqual({
      a: '-1',
      b: '0',
      n1: '0',
      n2: '-1',
      c: '-1',
    });
  });

  it.each(pages)(
    'is the one above the listener in its own tree, with %s',
    (_, pageAttribute) => {
      document.body.innerHTML = `
        <div ${pageAttribute}>
          <div id="host">
            <button id="a">A</button>
            <button id="b">B</button>
          </div>
        </div>`;
      const shadow = byId('host').attachShadow({ mode: 'open' });
      shadow.innerHTML = `
        <div data-keyrove-root data-keyrove-next-key="KeyJ">
          <div id="list"><slot></slot></div>
        </div>`;
      const results = listen(shadow.getElementById('list')!, {
        items: (root) => root.querySelector('slot')!.assignedElements(),
      });
      byId('a').focus();

      pressKey('KeyJ');

      expect(results.map(named)).toEqual([
        { action: 'next', from: 'a', to: 'b' },
      ]);
    },
  );

  describe.each([
    ['the shadow root', (shadow: ShadowRoot) => shadow],
    [
      'an element inside it',
      (shadow: ShadowRoot) => shadow.getElementById('list')!,
    ],
  ])('with the listener on %s', (_, listenerIn) => {
    it.each(pages)(
      'is a host that is a root itself, with %s',
      (_, pageAttribute) => {
        document.body.innerHTML = `
          <div ${pageAttribute}>
            <div id="host" data-keyrove-root data-keyrove-next-key="KeyJ">
              <button id="a" data-keyrove-item data-keyrove-roving-tabindex tabindex="0">A</button>
              <button id="b" data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">B</button>
            </div>
          </div>`;
        const shadow = byId('host').attachShadow({ mode: 'open' });
        shadow.innerHTML = '<div id="list"><slot></slot></div>';
        const results = listen(listenerIn(shadow), {});
        byId('a').focus();

        pressKey('KeyJ');

        expect(results.map(named)).toEqual([
          { action: 'next', from: 'a', to: 'b' },
        ]);
        expect(tabindexes('a', 'b')).toEqual({ a: '-1', b: '0' });
      },
    );
  });

  it('is one inside the shadow tree before a host that is a root itself', () => {
    document.body.innerHTML = `
      <div id="host" data-keyrove-root data-keyrove-next-key="KeyH">
        <button id="a">A</button>
        <button id="b">B</button>
      </div>`;
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <div data-keyrove-root data-keyrove-next-key="KeyJ">
        <div id="list"><slot></slot></div>
      </div>`;
    const results = listen(shadow.getElementById('list')!, {
      items: () => [byId('a'), byId('b')],
    });
    byId('a').focus();

    pressKey('KeyJ');

    expect(results.map(named)).toEqual([
      { action: 'next', from: 'a', to: 'b' },
    ]);
  });

  it('is found through a slot passed on to a closed component inside', () => {
    document.body.innerHTML = `
      <div id="page" data-keyrove-root>
        <div id="host">
          <button id="a" tabindex="0">A</button>
          <button id="b" tabindex="-1">B</button>
        </div>
      </div>`;
    const outer = byId('host').attachShadow({ mode: 'closed' });
    outer.innerHTML = '<div id="inner"><slot></slot></div>';
    const inner = outer
      .getElementById('inner')!
      .attachShadow({ mode: 'closed' });
    inner.innerHTML = '<div id="root"><slot></slot></div>';
    const results = listen(inner.getElementById('root')!, {
      items: (root) =>
        root.querySelector('slot')?.assignedElements({ flatten: true }) ?? [],
      rovingTabindex: true,
    });
    byId('a').focus();

    pressKey('ArrowDown');

    expect(results.map(named)).toEqual([
      { action: 'next', from: 'a', to: 'b' },
    ]);
    expect(tabindexes('a', 'b')).toEqual({ a: '-1', b: '0' });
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

  it('leave the stop of the host around their root', () => {
    document.body.innerHTML = `
      <div id="page" data-keyrove-root>
        <div id="host" tabindex="0"></div>
      </div>`;
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <div data-keyrove-root>
        <button id="b1" tabindex="0">1</button>
        <button id="b2" tabindex="-1">2</button>
      </div>`;
    const [b1, b2] = shadow.querySelectorAll('button');
    listen(byId('page'), {
      items: () => [byId('host'), b1, b2],
      rovingTabindex: true,
    });
    byId('host').focus();

    pressKey('ArrowDown');

    expect(shadow.activeElement).toBe(b1);
    expect(byId('host').getAttribute('tabindex')).toBe('0');
  });
});
