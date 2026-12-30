import { afterEach, describe, expect, it } from 'vitest';
import { captureFocus, followFocus, keyRove } from '../src/index';
import type { KeyRoveOptions, MoveResult } from '../src/index';
import {
  activeId,
  byId,
  mount,
  named,
  press,
  shiftTab,
  tab,
  tabindexes,
  unmount,
} from './testUtils';

afterEach(unmount);

const wire = (root: Element | ShadowRoot, options: KeyRoveOptions) => {
  const results: (MoveResult | null)[] = [];
  root.addEventListener('keydown', (e) =>
    results.push(keyRove(e as KeyboardEvent, options)),
  );
  root.addEventListener('focusin', (e) =>
    followFocus(e as FocusEvent, options),
  );

  return results;
};

it('moves between items slotted into the tree that listens', async () => {
  mount(`
    <div id="host">
      <button id="a" tabindex="0">A</button>
      <button id="b" tabindex="-1">B</button>
      <button id="c" tabindex="-1">C</button>
    </div>
  `);
  const shadow = byId('host').attachShadow({ mode: 'open' });
  shadow.innerHTML = '<div id="root"><slot></slot></div>';
  const results = wire(shadow.getElementById('root')!, {
    items: (root) => root.querySelector('slot')!.assignedElements(),
    rovingTabindex: true,
  });
  byId('a').focus();

  await press('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{Home}');

  expect(results.map(named)).toEqual([
    { action: 'next', from: 'a', to: 'b' },
    { action: 'next', from: 'b', to: 'c' },
    { action: 'next', from: 'c', to: null },
    { action: 'prev', from: 'c', to: 'b' },
    { action: 'home', from: 'b', to: 'a' },
  ]);

  byId('c').focus();
  expect(tabindexes(byId('a'), byId('b'), byId('c'))).toEqual([
    '-1',
    '-1',
    '0',
  ]);
  await tab();
  expect(activeId()).toBe('after');
});

describe.each([
  ['the root element', (shadow: ShadowRoot) => shadow.getElementById('root')!],
  ['the shadow root', (shadow: ShadowRoot) => shadow],
])('items slotted on a page that is a root, given %s', (_, scopeOf) => {
  const setup = () => {
    mount(`
      <div id="page" data-keyrove-root>
        <button id="p" tabindex="0">P</button>
        <div id="host">
          <button id="a" tabindex="-1">A</button>
          <button id="b" tabindex="0">B</button>
          <button id="c" tabindex="-1">C</button>
        </div>
      </div>
    `);
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = '<div id="root" data-keyrove-root><slot></slot></div>';
    const options: KeyRoveOptions = {
      items: (root) =>
        root === byId('page')
          ? [byId('p')]
          : shadow.querySelector('slot')!.assignedElements(),
      rovingTabindex: true,
    };
    const scope = scopeOf(shadow);
    const results = wire(scope, options);
    byId('b').focus();

    return { scope, options, results };
  };

  it('move among themselves and keep their own stop', async () => {
    const { results } = setup();

    await press('{ArrowDown}{ArrowDown}{Home}');

    expect(results.map(named)).toEqual([
      { action: 'next', from: 'b', to: 'c' },
      { action: 'next', from: 'c', to: null },
      { action: 'home', from: 'c', to: 'a' },
    ]);
    await tab();
    expect(activeId()).toBe('after');
    await shiftTab();
    expect(activeId()).toBe('a');
    await shiftTab();
    expect(activeId()).toBe('p');
  });

  it('give focus and the stop to the next one when captureFocus restores', () => {
    const { scope, options } = setup();

    const restore = captureFocus(scope, options);
    byId('b').remove();
    expect(document.activeElement).toBe(document.body);

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(byId('p'), byId('a'), byId('c'))).toEqual([
      '0',
      '-1',
      '0',
    ]);
  });
});

it('leaves an item in a shadow root inside another item', async () => {
  mount(`
    <div id="root">
      <div id="card" tabindex="-1"><div id="host"></div></div>
      <button id="z">Z</button>
    </div>
  `);
  const shadow = byId('host').attachShadow({ mode: 'open' });
  shadow.innerHTML = '<button id="b1">1</button><button id="b2">2</button>';
  const results = wire(byId('root'), {
    items: () => [
      byId('card'),
      ...shadow.querySelectorAll('button'),
      byId('z'),
    ],
  });
  shadow.getElementById('b1')!.focus();

  await press('{ArrowDown}{ArrowDown}{ArrowDown}');
  await press('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}');

  expect(results.map(named)).toEqual([
    { action: 'next', from: 'b1', to: 'b2' },
    { action: 'next', from: 'b2', to: 'z' },
    { action: 'next', from: 'z', to: null },
    { action: 'prev', from: 'z', to: 'b2' },
    { action: 'prev', from: 'b2', to: 'b1' },
    { action: 'prev', from: 'b1', to: 'card' },
    { action: 'prev', from: 'card', to: null },
  ]);
});

it('goes back to a shadow host that is an item itself', async () => {
  mount('<div id="root"><div id="host" tabindex="-1"></div></div>');
  const shadow = byId('host').attachShadow({ mode: 'closed' });
  shadow.innerHTML = '<button id="b1">1</button><button id="b2">2</button>';
  const [b1, b2] = shadow.querySelectorAll('button');
  const results = wire(byId('root'), { items: () => [byId('host'), b1, b2] });
  byId('host').focus();

  await press('{ArrowDown}{ArrowDown}{ArrowUp}{ArrowUp}');

  expect(results.map(named)).toEqual([
    { action: 'next', from: 'host', to: 'b1' },
    { action: 'next', from: 'b1', to: 'b2' },
    { action: 'prev', from: 'b2', to: 'b1' },
    { action: 'prev', from: 'b1', to: 'host' },
  ]);
  expect(shadow.activeElement).toBeNull();
});
