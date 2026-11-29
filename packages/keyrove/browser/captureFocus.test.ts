import { afterEach, describe, expect, it } from 'vitest';
import {
  captureFocus,
  followFocus,
  initRovingTabindex,
  keyRove,
} from '../src/index';
import {
  active,
  activeId,
  byId,
  mount,
  press,
  shiftTab,
  tab,
  tabindexes,
  unmount,
} from './testUtils';

afterEach(unmount);

const config = { items: 'button', rovingTabindex: true };

const LIST = `
  <div id="list">
    <button id="a">Inbox</button>
    <button id="b">Drafts</button>
    <button id="c">Sent</button>
    <button id="d">Archive</button>
  </div>
`;

/** The list wired as the complete roving setup wires it, focus on `c`. */
const setup = async () => {
  mount(LIST);
  const list = byId('list');
  initRovingTabindex(list, config);
  list.addEventListener('keydown', (e) => keyRove(e, config));
  list.addEventListener('focusin', (e) => followFocus(e, config));
  byId('a').focus();
  await press('{ArrowDown}{ArrowDown}');
  expect(activeId()).toBe('c');

  return list;
};

describe('captureFocus in a real browser', () => {
  it('puts focus back after a removal drops it to <body>', async () => {
    const list = await setup();

    const restore = captureFocus(list, config);
    byId('c').remove();
    expect(document.activeElement).toBe(document.body);

    expect(restore()).toBe(byId('d'));
    expect(activeId()).toBe('d');
    expect(tabindexes(byId('a'), byId('b'), byId('d'))).toEqual([
      '-1',
      '-1',
      '0',
    ]);
  });

  it('leaves the group navigable and one tab stop', async () => {
    const list = await setup();

    const restore = captureFocus(list, config);
    byId('c').remove();
    restore();

    await press('{ArrowUp}');
    expect(activeId()).toBe('b');

    await tab();
    expect(activeId()).toBe('after');

    await shiftTab();
    expect(activeId()).toBe('b');
  });

  it('passes over a neighbour that refuses focus', async () => {
    const list = await setup();
    byId('d').hidden = true;

    const restore = captureFocus(list, config);
    byId('c').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(byId('b'), byId('d'))).toEqual(['0', '-1']);
  });

  it('leaves focus that moved to a dialog, and Tab returns to the neighbour', async () => {
    const list = await setup();

    const restore = captureFocus(list, config);
    byId('c').remove();
    byId('after').focus();

    expect(restore()).toBe(byId('d'));
    expect(activeId()).toBe('after');

    await shiftTab();
    expect(activeId()).toBe('d');
  });

  it('works inside a shadow root', async () => {
    const host = mount('<div id="host"></div>').querySelector('#host')!;
    const shadow = host.attachShadow({ mode: 'open' });
    for (const id of ['a', 'b', 'c']) {
      const button = document.createElement('button');
      button.id = id;
      button.textContent = id;
      shadow.append(button);
    }
    initRovingTabindex(shadow, config);
    (shadow.getElementById('b') as HTMLElement).focus();

    const restore = captureFocus(shadow, config);
    shadow.getElementById('b')!.remove();
    expect(active()).toBe(document.body);

    expect(restore()).toBe(shadow.getElementById('c'));
    expect(active()).toBe(shadow.getElementById('c'));
    expect(shadow.getElementById('c')!.getAttribute('tabindex')).toBe('0');
  });

  it('restores in a nested group and keeps the outer stop', async () => {
    mount(`
      <div id="outer" data-keyrove-root>
        <div id="x" data-keyrove-item data-keyrove-roving-tabindex>
          <div data-keyrove-root>
            <button id="x1" data-keyrove-item data-keyrove-roving-tabindex>x1</button>
            <button id="x2" data-keyrove-item data-keyrove-roving-tabindex>x2</button>
          </div>
        </div>
        <button id="y" data-keyrove-item data-keyrove-roving-tabindex>y</button>
      </div>
    `);
    const outer = byId('outer');
    initRovingTabindex(outer);
    initRovingTabindex(outer.querySelector('[data-keyrove-root]'));
    byId('x1').focus();

    const restore = captureFocus(outer);
    byId('x1').remove();
    expect(document.activeElement).toBe(document.body);

    expect(restore()).toBe(byId('x2'));
    expect(activeId()).toBe('x2');
    expect(tabindexes(byId('x'), byId('x2'), byId('y'))).toEqual([
      '0',
      '0',
      '-1',
    ]);
  });
});
