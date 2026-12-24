import { describe, expect, it, afterEach, vi } from 'vitest';
import { captureFocus, initRovingTabindex } from '../../index';
import { byId } from '../testUtils';
import {
  activeId,
  button,
  config,
  list,
  outside,
  render,
  tabindexes,
} from './testUtils';

afterEach(() => {
  document.body.innerHTML = '';
});

const lists = () => {
  const from = list(['a', 'b', 'c'], 'b');
  const to = render(['x', 'y'], 'x');
  from.setAttribute('data-keyrove-root', '');
  to.setAttribute('data-keyrove-root', '');

  return { from, to };
};

describe('captureFocus after a move', () => {
  it('refocuses an item moved down one place, which keeps the only stop', () => {
    const root = list(['a', 'b', 'c', 'd'], 'b');

    const restore = captureFocus(root, config);
    root.insertBefore(byId('b'), byId('d'));
    expect(document.activeElement).toBe(document.body);

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(root)).toEqual({ a: '-1', c: '-1', b: '0', d: '-1' });
  });

  it('focuses the element find returns for a replaced item and gives it the stop', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    byId('b').replaceWith(button('b2'));
    const find = vi.fn(() => byId('b2'));

    expect(restore(find)).toBe(byId('b2'));
    expect(find).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
    expect(activeId()).toBe('b2');
    expect(tabindexes(root)).toEqual({ a: '-1', b2: '0', c: '-1' });
  });

  it('moves focus to the element find returns while the old one lingers', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    root.append(button('b2'));

    expect(restore(() => byId('b2'))).toBe(byId('b2'));
    expect(activeId()).toBe('b2');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '-1', c: '-1', b2: '0' });
  });

  it('refocuses an item replaced by a new element with the same id, without find', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    byId('b').replaceWith(button('b'));

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '0', c: '-1' });
  });

  it('follows an item into another group, where it becomes the only stop', () => {
    const { from, to } = lists();

    const restore = captureFocus(from, config);
    to.append(byId('b'));

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(to)).toEqual({ x: '-1', y: '-1', b: '0' });
    expect(initRovingTabindex(from, config)).toBe(byId('a'));
    expect(tabindexes(from)).toEqual({ a: '0', c: '-1' });
  });

  it('follows an item out of a list inside a link that is then removed', () => {
    const { from, to } = lists();
    const link = document.createElement('a');
    link.href = 'http://x.com/';
    from.replaceWith(link);
    link.append(from);
    byId('b').focus();

    const restore = captureFocus(from, config);
    to.append(byId('b'));
    link.remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
  });

  it('gives the same result when initRovingTabindex ran on the new group first', () => {
    const { from, to } = lists();

    const restore = captureFocus(from, config);
    to.append(byId('b'));
    initRovingTabindex(to, config);

    expect(restore()).toBe(byId('b'));
    expect(tabindexes(to)).toEqual({ x: '-1', y: '-1', b: '0' });
  });

  it('changes neither focus nor any tabindex when focus moved elsewhere first', () => {
    const { from, to } = lists();
    const dialog = outside('dialog');

    const restore = captureFocus(from, config);
    to.append(byId('b'));
    dialog.focus();

    expect(restore()).toBeNull();
    expect(activeId()).toBe('dialog');
    expect(tabindexes(from)).toEqual({ a: '-1', c: '-1' });
    expect(tabindexes(to)).toEqual({ x: '0', y: '-1', b: '0' });
  });

  it('leaves focus on an item that kept it and fixes the stop in its new group', () => {
    const { from, to } = lists();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');

    const restore = captureFocus(from, config);
    to.append(byId('b'));
    byId('b').focus();
    focus.mockClear();

    expect(restore()).toBe(byId('b'));
    expect(focus).not.toHaveBeenCalled();
    expect(activeId()).toBe('b');
    expect(tabindexes(to)).toEqual({ x: '-1', y: '-1', b: '0' });
  });

  it('applies the neighbour rule when find returns null', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    byId('b').replaceWith(button('b2'));

    expect(restore(() => null)).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ a: '-1', b2: '-1', c: '0' });
  });

  it('applies the neighbour rule when the item left every group', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    document.body.append(byId('b'));

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ a: '-1', c: '0' });
  });

  it('returns null without calling find when focus was in no item and no stop', () => {
    const root = render(['a', 'b'], 'none');
    const find = vi.fn(() => byId('a'));

    const restore = captureFocus(root, config);

    expect(restore(find)).toBeNull();
    expect(find).not.toHaveBeenCalled();
  });

  it('carries an unfocused stop into the group its item moved to', () => {
    const { from, to } = lists();
    const toolbar = outside('move');
    toolbar.focus();

    const restore = captureFocus(from, config);
    to.append(byId('b'));

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('move');
    expect(tabindexes(to)).toEqual({ x: '-1', y: '-1', b: '0' });
  });

  it('focuses a non-roving item again and writes no tabindex', () => {
    const root = list(['a', 'b', 'c'], 'b');
    for (const child of root.children) child.removeAttribute('tabindex');

    const restore = captureFocus(root, { items: 'button' });
    root.append(byId('b'));

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(root)).toEqual({ a: null, c: null, b: null });
  });

  describe('a control inside the item', () => {
    const row = (id: string, tabindex: string) => {
      const item = document.createElement('li');
      item.id = id;
      item.setAttribute('tabindex', tabindex);
      const input = document.createElement('input');
      input.id = `${id}-input`;
      item.append(input);

      return item;
    };

    const rows = () => {
      const root = document.createElement('ul');
      root.append(row('a', '-1'), row('b', '0'), row('c', '-1'));
      document.body.append(root);
      byId('b-input').focus();

      return root;
    };

    const rowConfig = { items: 'li', rovingTabindex: true };

    it('focuses the remounted item, not the control', () => {
      const root = rows();

      const restore = captureFocus(root, rowConfig);
      byId('b').replaceWith(row('b', '-1'));

      expect(restore()).toBe(byId('b'));
      expect(activeId()).toBe('b');
    });

    it('focuses the control when find returns it', () => {
      const root = rows();

      const restore = captureFocus(root, rowConfig);
      byId('b').replaceWith(row('b', '-1'));

      expect(restore(() => byId('b-input'))).toBe(byId('b'));
      expect(activeId()).toBe('b-input');
      expect(byId('b').getAttribute('tabindex')).toBe('0');
    });
  });

  describe('nested roots', () => {
    const tree = (focused: string) => {
      document.body.innerHTML = `
        <div id="outer" data-keyrove-root>
          <button id="a" tabindex="-1"></button>
          <div id="b" tabindex="0">
            <div id="inner" data-keyrove-root>
              <button id="b1" tabindex="-1"></button>
              <button id="b2" tabindex="0"></button>
              <button id="b3" tabindex="-1"></button>
            </div>
          </div>
          <button id="c" tabindex="-1"></button>
        </div>
      `;
      byId(focused).focus();

      return byId('outer');
    };

    const ownTabindexes = (...ids: string[]) =>
      Object.fromEntries(
        ids.map((id) => [id, byId(id).getAttribute('tabindex')]),
      );

    const nestedConfig = { items: 'button, #b', rovingTabindex: true };

    it('places the stop in the nested group an item moved into', () => {
      const outer = tree('c');

      const restore = captureFocus(outer, nestedConfig);
      byId('inner').append(byId('c'));

      expect(restore()).toBe(byId('c'));
      expect(activeId()).toBe('c');
      expect(ownTabindexes('b1', 'b2', 'b3', 'c')).toEqual({
        b1: '-1',
        b2: '-1',
        b3: '-1',
        c: '0',
      });
      expect(ownTabindexes('a', 'b')).toEqual({ a: '-1', b: '0' });
    });

    it('places the stop in the outer group an item moved out to', () => {
      const outer = tree('b2');

      const restore = captureFocus(outer, nestedConfig);
      outer.append(byId('b2'));

      expect(restore()).toBe(byId('b2'));
      expect(activeId()).toBe('b2');
      expect(ownTabindexes('a', 'b', 'c', 'b2')).toEqual({
        a: '-1',
        b: '-1',
        c: '-1',
        b2: '0',
      });
      expect(ownTabindexes('b1', 'b3')).toEqual({ b1: '-1', b3: '-1' });
    });
  });

  describe('items nested in an item', () => {
    const treeConfig = { items: '[role="treeitem"]', rovingTabindex: true };

    const tree = () => {
      document.body.innerHTML = `
        <ul id="tree">
          <li id="src" role="treeitem" tabindex="-1">
            <ul role="group">
              <li id="a" role="treeitem" tabindex="0"></li>
              <li id="b" role="treeitem" tabindex="-1"></li>
            </ul>
          </li>
          <li id="z" role="treeitem" tabindex="-1"></li>
        </ul>
      `;
      byId('a').focus();

      return byId('tree');
    };

    const stops = () =>
      Array.from(document.querySelectorAll('[tabindex="0"]'), ({ id }) => id);

    it('gives a moved nested item its focus and stop back, not the item around it', () => {
      const root = tree();

      const restore = captureFocus(root, treeConfig);
      byId('b').after(byId('a'));

      expect(restore()).toBe(byId('a'));
      expect(activeId()).toBe('a');
      expect(stops()).toEqual(['a']);
    });

    it('goes from a removed nested item to its next sibling, not the item around it', () => {
      const root = tree();

      const restore = captureFocus(root, treeConfig);
      byId('a').remove();

      expect(restore()).toBe(byId('b'));
      expect(activeId()).toBe('b');
      expect(stops()).toEqual(['b']);
    });

    it('goes from a nested item disabled under focus to its next sibling', () => {
      const root = tree();

      const restore = captureFocus(root, treeConfig);
      byId('a').setAttribute('disabled', '');

      expect(restore()).toBe(byId('b'));
      expect(activeId()).toBe('b');
      expect(stops()).toEqual(['b']);
    });

    it('leaves focus and the stop alone when focus moved on to an item nested in the captured one', () => {
      const root = tree();
      byId('src').focus();

      const restore = captureFocus(root, treeConfig);
      byId('a').focus();

      expect(restore()).toBeNull();
      expect(activeId()).toBe('a');
      expect(stops()).toEqual(['a']);
    });

    it('leaves focus on a nested item rendered and focused after the capture', () => {
      const root = tree();
      byId('src').focus();

      const restore = captureFocus(root, treeConfig);
      byId('b').insertAdjacentHTML(
        'afterend',
        '<li id="c" role="treeitem" tabindex="-1"></li>',
      );
      byId('c').focus();

      expect(restore()).toBeNull();
      expect(activeId()).toBe('c');
    });

    it('leaves focus that moved to one nested item when find returns another', () => {
      const root = tree();
      byId('src').focus();

      const restore = captureFocus(root, treeConfig);
      byId('b').focus();

      expect(restore(() => byId('a'))).toBeNull();
      expect(activeId()).toBe('b');
      expect(stops()).toEqual(['a']);
    });

    it('leaves focus that moved to a nested item when the captured one is disabled', () => {
      const root = tree();
      byId('src').focus();

      const restore = captureFocus(root, treeConfig);
      byId('src').setAttribute('disabled', '');
      byId('b').focus();

      expect(restore()).toBeNull();
      expect(activeId()).toBe('b');
      expect(stops()).toEqual(['a']);
    });
  });

  it('refocuses an item replaced inside a shadow root', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(button('a'), button('b', '0'), button('c'));
    (shadow.getElementById('b') as HTMLElement).focus();

    const restore = captureFocus(shadow, config);
    shadow.getElementById('b')!.replaceWith(button('b'));

    expect(restore()).toBe(shadow.getElementById('b'));
    expect(shadow.activeElement).toBe(shadow.getElementById('b'));
    expect(shadow.getElementById('b')!.getAttribute('tabindex')).toBe('0');
  });
});
