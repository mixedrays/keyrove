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

  it('moves focus to the neighbour when the change disables the focused item', async () => {
    const list = await setup();

    const restore = captureFocus(list, config);
    (byId('c') as HTMLButtonElement).disabled = true;

    expect(restore()).toBe(byId('d'));
    expect(activeId()).toBe('d');
  });

  it("stays in a nested group when the change disables the group's focused item", () => {
    const nested = { rovingTabindex: true };
    mount(`
      <div id="outer">
        <div id="card" data-keyrove-item tabindex="0">
          <div id="actions" data-keyrove-root>
            <button id="save" data-keyrove-item tabindex="0">Save</button>
            <button id="undo" data-keyrove-item tabindex="-1">Undo</button>
          </div>
        </div>
      </div>
    `);
    byId('save').focus();

    const restore = captureFocus(byId('outer'), nested);
    (byId('save') as HTMLButtonElement).disabled = true;

    expect(restore()).toBe(byId('undo'));
    expect(activeId()).toBe('undo');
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

describe('captureFocus after a move, in a real browser', () => {
  const LISTS = `
    <div id="from" data-keyrove-root>
      <button id="a">Inbox</button>
      <button id="b">Drafts</button>
      <button id="c">Sent</button>
    </div>
    <div id="to" data-keyrove-root>
      <button id="x">Spam</button>
      <button id="y">Trash</button>
    </div>
  `;

  const lists = () => {
    mount(LISTS);
    const from = byId('from');
    const to = byId('to');
    for (const list of [from, to]) {
      initRovingTabindex(list, config);
      list.addEventListener('keydown', (e) => keyRove(e, config));
      list.addEventListener('focusin', (e) => followFocus(e, config));
    }
    byId('b').focus();

    return { from, to };
  };

  it('puts focus back on an item a DOM move dropped to <body>', async () => {
    const list = await setup();

    const restore = captureFocus(list, config);
    list.append(byId('c'));
    expect(document.activeElement).toBe(document.body);

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(byId('a'), byId('b'), byId('d'), byId('c'))).toEqual([
      '-1',
      '-1',
      '-1',
      '0',
    ]);

    await press('{ArrowUp}');
    expect(activeId()).toBe('d');
  });

  it('follows an item into another list, and Tab reaches each list once', async () => {
    const { from, to } = lists();

    const restore = captureFocus(from, config);
    to.append(byId('b'));
    expect(document.activeElement).toBe(document.body);

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    initRovingTabindex(from, config);

    await shiftTab();
    expect(activeId()).toBe('a');
    await shiftTab();
    expect(activeId()).toBe('before');
    await tab();
    await tab();
    expect(activeId()).toBe('b');
    await tab();
    expect(activeId()).toBe('after');
  });

  it('falls back to the neighbour when the moved item refuses focus', async () => {
    const { from, to } = lists();

    const restore = captureFocus(from, config);
    to.append(byId('b'));
    byId('b').hidden = true;

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(byId('x'), byId('y'), byId('b'))).toEqual([
      '0',
      '-1',
      '-1',
    ]);
  });

  it('leaves the moved item its stop when it is the only one in a hidden list', () => {
    const { from, to } = lists();
    to.replaceChildren();
    to.hidden = true;

    const restore = captureFocus(from, config);
    to.append(byId('b'));

    expect(restore()).toBe(byId('c'));
    expect(tabindexes(byId('b'), byId('a'), byId('c'))).toEqual([
      '0',
      '-1',
      '0',
    ]);
  });

  it('fixes the stop when moveBefore keeps focus on the item', async () => {
    const { from, to } = lists();

    const restore = captureFocus(from, config);
    (
      to as Element & { moveBefore: (node: Node, child: Node | null) => void }
    ).moveBefore(byId('b'), null);
    expect(activeId()).toBe('b');

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(byId('x'), byId('y'), byId('b'))).toEqual([
      '-1',
      '-1',
      '0',
    ]);
  });

  it('puts focus back after a move inside a shadow root', () => {
    const host = mount('<div id="host"></div>').querySelector('#host')!;
    const shadow = host.attachShadow({ mode: 'open' });
    for (const id of ['a', 'b', 'c']) {
      const button = document.createElement('button');
      button.id = id;
      button.textContent = id;
      shadow.append(button);
    }
    initRovingTabindex(shadow, config);
    (shadow.getElementById('a') as HTMLElement).focus();

    const restore = captureFocus(shadow, config);
    shadow.append(shadow.getElementById('a')!);
    expect(active()).toBe(document.body);

    expect(restore()).toBe(shadow.getElementById('a'));
    expect(active()).toBe(shadow.getElementById('a'));
    expect(shadow.getElementById('a')!.getAttribute('tabindex')).toBe('0');
  });
});
