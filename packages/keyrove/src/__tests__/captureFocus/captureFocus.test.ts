import { describe, expect, it, afterEach } from 'vitest';
import {
  captureFocus,
  initRovingTabindex,
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_ROVING_TABINDEX,
} from '../../index';

afterEach(() => {
  document.body.innerHTML = '';
});

const config = { items: 'button', rovingTabindex: true };

const button = (id: string, tabindex = '-1') => {
  const element = document.createElement('button');
  element.id = id;
  element.setAttribute('tabindex', tabindex);

  return element;
};

/** A roving list of buttons with the stop on `stop`, unfocused. */
const render = (ids: string[], stop: string) => {
  const root = document.createElement('div');
  root.append(...ids.map((id) => button(id, id === stop ? '0' : '-1')));
  document.body.append(root);

  return root;
};

/** A roving list of buttons with the stop and focus on `focused`. */
const list = (ids: string[], focused: string) => {
  const root = render(ids, focused);
  byId(focused).focus();

  return root;
};

const outside = (id: string) => document.body.appendChild(button(id, '0'));

const byId = (id: string) => document.getElementById(id)!;

const activeId = () => document.activeElement?.id || null;

/** The `tabindex` of every element in `root`'s list, by id. */
const tabindexes = (root: Element) =>
  Object.fromEntries(
    Array.from(root.children, (child) => [
      child.id,
      child.getAttribute('tabindex'),
    ]),
  );

describe('captureFocus', () => {
  it('focuses the item after the removed one and gives it the stop', () => {
    const root = list(['a', 'b', 'c', 'd'], 'c');

    const restore = captureFocus(root, config);
    byId('c').remove();

    expect(restore()).toBe(byId('d'));
    expect(activeId()).toBe('d');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '-1', d: '0' });
  });

  it('focuses the new last item when the last item is removed', () => {
    const root = list(['a', 'b', 'c'], 'c');

    const restore = captureFocus(root, config);
    byId('c').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '0' });
  });

  it('passes over a skipped or disabled neighbour', () => {
    const root = list(['a', 'b', 'c', 'd', 'e'], 'b');
    byId('c').setAttribute('data-keyrove-skip', '');
    byId('d').setAttribute('disabled', '');

    const restore = captureFocus(root, config);
    byId('b').remove();

    expect(restore()).toBe(byId('e'));
    expect(activeId()).toBe('e');
  });

  it('goes before the removed item when every item after it is passed over', () => {
    const root = list(['a', 'b', 'c', 'd'], 'c');
    byId('d').setAttribute('disabled', '');

    const restore = captureFocus(root, config);
    byId('c').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
  });

  it('focuses the first surviving item after the focused one when several go', () => {
    const root = list(['a', 'b', 'c', 'd', 'e'], 'b');

    const restore = captureFocus(root, config);
    for (const id of ['a', 'b', 'c']) byId(id).remove();

    expect(restore()).toBe(byId('d'));
    expect(tabindexes(root)).toEqual({ d: '0', e: '-1' });
  });

  it('finds the neighbour by identity when items were inserted before it', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    root.prepend(button('x'), button('y'));
    byId('b').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
  });

  it('focuses the item at the old position when every element was replaced', () => {
    const root = list(['a', 'b', 'c', 'd'], 'b');

    const restore = captureFocus(root, config);
    root.replaceChildren(button('a2'), button('c2'), button('d2'));

    expect(restore()).toBe(byId('c2'));
    expect(activeId()).toBe('c2');
    expect(tabindexes(root)).toEqual({ a2: '-1', c2: '0', d2: '-1' });
  });

  it('focuses the last item when every element was replaced and the last removed', () => {
    const root = list(['a', 'b', 'c'], 'c');

    const restore = captureFocus(root, config);
    root.replaceChildren(button('a2'), button('b2'));

    expect(restore()).toBe(byId('b2'));
    expect(activeId()).toBe('b2');
  });

  it('leaves focus on an element outside the group and moves only the stop', () => {
    const root = list(['a', 'b', 'c'], 'b');
    const dialog = outside('dialog');

    const restore = captureFocus(root, config);
    byId('b').remove();
    dialog.focus();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('dialog');
    expect(tabindexes(root)).toEqual({ a: '-1', c: '0' });
  });

  it('leaves focus on an item of another group and moves only the stop', () => {
    const root = list(['a', 'b', 'c'], 'b');
    const other = render(['x', 'y'], 'x');

    const restore = captureFocus(root, config);
    byId('b').remove();
    byId('y').focus();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('y');
    expect(tabindexes(root)).toEqual({ a: '-1', c: '0' });
    expect(tabindexes(other)).toEqual({ x: '0', y: '-1' });
  });

  it('leaves focus and every stop alone when focus is on another item of the group', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    byId('b').remove();
    byId('a').focus();
    byId('a').setAttribute('tabindex', '0');

    expect(restore()).toBeNull();
    expect(activeId()).toBe('a');
    expect(tabindexes(root)).toEqual({ a: '0', c: '-1' });
  });

  it('leaves focus on a control inside the root that is not an item', () => {
    const root = list(['a', 'b', 'c'], 'b');
    const input = document.createElement('input');
    root.append(input);

    const restore = captureFocus(root, config);
    byId('b').remove();
    input.focus();

    expect(restore()).toBe(byId('c'));
    expect(document.activeElement).toBe(input);
  });

  it('takes focus back from the root itself', () => {
    const root = list(['a', 'b', 'c'], 'b');
    root.tabIndex = -1;

    const restore = captureFocus(root, config);
    byId('b').remove();
    root.focus();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
  });

  it('moves the removed stop to its neighbour without focusing it when no item was focused', () => {
    const root = render(['a', 'b', 'c'], 'b');
    const toolbar = outside('remove');
    toolbar.focus();

    const restore = captureFocus(root, config);
    byId('b').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('remove');
    expect(tabindexes(root)).toEqual({ a: '-1', c: '0' });
  });

  it('never focuses the group when nothing had focus at capture', () => {
    const root = render(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    byId('b').remove();

    expect(restore()).toBe(byId('c'));
    expect(document.activeElement).toBe(document.body);
  });

  it('returns null, focuses nothing and throws nothing when the only item is removed', () => {
    const root = list(['a'], 'a');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });

  it('changes nothing while the captured item is still in the document', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBeNull();
    expect(activeId()).toBe('b');
    expect(tabindexes(root)).toEqual({ b: '0', c: '-1' });
  });

  it('captures nothing from a group with no focused item and no stop', () => {
    const root = render(['a', 'b'], 'none');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBeNull();
    expect(tabindexes(root)).toEqual({ b: '-1' });
  });

  it('returns null once the group root itself has gone', () => {
    const root = list(['a', 'b'], 'a');

    const restore = captureFocus(root, config);
    root.remove();

    expect(restore()).toBeNull();
  });

  it('does nothing without a root', () => {
    expect(captureFocus(null)()).toBeNull();
    expect(captureFocus(undefined, config)()).toBeNull();
  });

  it('gives the same result when initRovingTabindex ran before the restore', () => {
    const root = list(['a', 'b', 'c', 'd'], 'c');

    const restore = captureFocus(root, config);
    byId('c').remove();
    expect(initRovingTabindex(root, config)).toBe(byId('a'));

    expect(restore()).toBe(byId('d'));
    expect(activeId()).toBe('d');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '-1', d: '0' });
  });

  it('focuses the neighbour in a group that does not rove, writing no tabindex', () => {
    const root = list(['a', 'b', 'c'], 'b');
    for (const child of root.children) child.removeAttribute('tabindex');
    byId('b').focus();

    const restore = captureFocus(root, { items: 'button' });
    byId('b').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ a: null, c: null });
  });

  it('reads a group described by attributes', () => {
    const root = list(['a', 'b', 'c'], 'b');
    for (const child of root.children) {
      child.setAttribute(KEYROVE_ATTR_ITEM, '');
      child.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, '');
    }

    const restore = captureFocus(root);
    byId('b').remove();

    expect(restore()).toBe(byId('c'));
    expect(tabindexes(root)).toEqual({ a: '-1', c: '0' });
  });

  describe('nested roots', () => {
    /**
     * An outer list `a`, `b`, `c` with its stop on `b`, and inside `b` a
     * nested root of `b1`, `b2`, `b3` with its stop and focus on `b2`.
     */
    const tree = () => {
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
      byId('b2').focus();

      return byId('outer');
    };

    const ownTabindexes = (...ids: string[]) =>
      Object.fromEntries(
        ids.map((id) => [id, byId(id).getAttribute('tabindex')]),
      );

    const nestedConfig = {
      items: 'button, #b',
      rovingTabindex: true,
    };

    it('restores in the nested group and keeps the outer stop', () => {
      const outer = tree();

      const restore = captureFocus(outer, nestedConfig);
      byId('b2').remove();

      expect(restore()).toBe(byId('b3'));
      expect(activeId()).toBe('b3');
      expect(ownTabindexes('b1', 'b3')).toEqual({ b1: '-1', b3: '0' });
      expect(ownTabindexes('a', 'b', 'c')).toEqual({
        a: '-1',
        b: '0',
        c: '-1',
      });
    });

    it('restores in the outer group when the outer item goes with its nested root', () => {
      const outer = tree();

      const restore = captureFocus(outer, nestedConfig);
      byId('b').remove();

      expect(restore()).toBe(byId('c'));
      expect(activeId()).toBe('c');
      expect(ownTabindexes('a', 'c')).toEqual({ a: '-1', c: '0' });
    });
  });

  it('works inside a shadow root', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.append(button('a'), button('b', '0'), button('c'));
    (shadow.getElementById('b') as HTMLElement).focus();

    const restore = captureFocus(shadow, config);
    shadow.getElementById('b')!.remove();

    expect(restore()).toBe(shadow.getElementById('c'));
    expect(shadow.activeElement).toBe(shadow.getElementById('c'));
    expect(shadow.getElementById('c')!.getAttribute('tabindex')).toBe('0');
  });
});
