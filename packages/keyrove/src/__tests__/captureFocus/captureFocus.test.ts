import { describe, expect, it, afterEach } from 'vitest';
import {
  captureFocus,
  initRovingTabindex,
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_ROVING_TABINDEX,
} from '../../index';
import { byId, nestedRoot } from '../testUtils';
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

  it('keeps focus and the stop on a captured item still in the document', () => {
    const root = list(['a', 'b', 'c'], 'b');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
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

  describe('a nested root that no outer item contains', () => {
    const outerConfig = { items: 'button', rovingTabindex: true };

    const renderAroundNested = (position: number, ids = ['a', 'b', 'c']) => {
      const outer = render(ids, 'a');
      outer.setAttribute('data-keyrove-root', '');
      const nested = nestedRoot(button('n1', '0'), button('n2'));
      outer.insertBefore(nested, outer.children[position] ?? null);
      byId('n1').focus();

      return { outer, nested };
    };

    it.each([
      ['first', 0, 'a'],
      ['between two items', 1, 'b'],
      ['last', 3, 'c'],
    ])(
      'restores next to where the removed root was, when it was %s',
      (_, position, expected) => {
        const { outer, nested } = renderAroundNested(position);

        const restore = captureFocus(outer, outerConfig);
        nested.remove();

        expect(restore()).toBe(byId(expected));
        expect(activeId()).toBe(expected);
        expect(tabindexes(outer)).toEqual({
          a: '-1',
          b: '-1',
          c: '-1',
          [expected]: '0',
        });
      },
    );

    const reversed = (root: Element) =>
      Array.from(root.querySelectorAll('button')).reverse();
    const shuffled = (root: Element) =>
      ['d', 'a', 'n1', 'n2', 'b', 'c'].flatMap(
        (id) => root.querySelector(`#${id}`) ?? [],
      );

    it.each([
      ['reversed', reversed, 'a'],
      ['shuffled', shuffled, 'b'],
    ])(
      'goes by the order of a %s `items` function, not the document',
      (_, items, expected) => {
        const { outer, nested } = renderAroundNested(1, ['a', 'b', 'c', 'd']);

        const restore = captureFocus(outer, { ...outerConfig, items });
        nested.remove();

        expect(restore()).toBe(byId(expected));
        expect(activeId()).toBe(expected);
      },
    );

    it('only moves the stop when focus moved elsewhere before the restore', () => {
      const { outer, nested } = renderAroundNested(1);
      const toolbar = outside('toolbar');

      const restore = captureFocus(outer, outerConfig);
      nested.remove();
      toolbar.focus();

      expect(restore()).toBe(byId('b'));
      expect(activeId()).toBe('toolbar');
      expect(tabindexes(outer)).toEqual({ a: '-1', b: '0', c: '-1' });
    });

    it('takes the item at the old place when every item was replaced', () => {
      const { outer } = renderAroundNested(1);

      const restore = captureFocus(outer, outerConfig);
      outer.replaceChildren(button('x'), button('y'), button('z'));

      expect(restore()).toBe(byId('y'));
      expect(activeId()).toBe('y');
    });
  });

  describe('a nested root whose items the outer group leaves out', () => {
    const directItems = { items: ':scope > button', rovingTabindex: true };

    const renderNested = (position: number) => {
      const outer = render(['a', 'b'], 'a');
      outer.setAttribute('data-keyrove-root', '');
      const nested = nestedRoot(button('n1', '0'), button('n2'));
      outer.insertBefore(nested, outer.children[position] ?? null);
      byId('n1').focus();

      return { outer, nested };
    };

    it.each([
      ['first', 0, 'a'],
      ['between two items', 1, 'b'],
      ['last', 2, 'b'],
    ])(
      'restores next to where the removed root was, when it was %s',
      (_, position, expected) => {
        const { outer, nested } = renderNested(position);

        const restore = captureFocus(outer, directItems);
        nested.remove();

        expect(restore()).toBe(byId(expected));
        expect(activeId()).toBe(expected);
        expect(tabindexes(outer)).toEqual({
          a: '-1',
          b: '-1',
          [expected]: '0',
        });
      },
    );

    it('focuses the neighbour in a group that does not rove', () => {
      const { outer, nested } = renderNested(1);

      const restore = captureFocus(outer, { items: ':scope > button' });
      nested.remove();

      expect(restore()).toBe(byId('b'));
      expect(activeId()).toBe('b');
      expect(tabindexes(outer)).toEqual({ a: '0', b: '-1' });
    });

    it('only moves the stop when focus moved elsewhere before the restore', () => {
      const { outer, nested } = renderNested(1);
      const toolbar = outside('toolbar');

      const restore = captureFocus(outer, directItems);
      nested.remove();
      toolbar.focus();

      expect(restore()).toBe(byId('b'));
      expect(activeId()).toBe('toolbar');
      expect(tabindexes(outer)).toEqual({ a: '-1', b: '0' });
    });

    it('restores in the nested group and keeps the outer stop when only its item goes', () => {
      const { outer, nested } = renderNested(1);

      const restore = captureFocus(outer, directItems);
      byId('n1').remove();

      expect(restore()).toBe(byId('n2'));
      expect(activeId()).toBe('n2');
      expect(tabindexes(nested)).toEqual({ n2: '0' });
      expect(byId('a').getAttribute('tabindex')).toBe('0');
      expect(byId('b').getAttribute('tabindex')).toBe('-1');
    });

    it('restores in the innermost group left when nested roots nest', () => {
      const { outer, nested } = renderNested(1);
      const innermost = nestedRoot(button('m1', '0'));
      byId('n1').after(innermost);
      byId('m1').focus();

      const restore = captureFocus(outer, directItems);
      innermost.remove();

      expect(restore()).toBe(byId('n2'));
      expect(activeId()).toBe('n2');
      expect(tabindexes(nested)).toEqual({ n1: '-1', n2: '0' });
      expect(byId('a').getAttribute('tabindex')).toBe('0');
    });

    it('moves only the outer stop when focus was in no item at capture', () => {
      const { outer, nested } = renderNested(1);
      const input = document.createElement('input');
      nested.append(input);
      input.focus();

      const restore = captureFocus(outer, directItems);
      nested.remove();
      byId('a').remove();

      expect(restore()).toBe(byId('b'));
      expect(document.activeElement).toBe(document.body);
      expect(tabindexes(outer)).toEqual({ b: '0' });
    });

    describe('around a middle root with nothing to focus', () => {
      const items = ':scope > li, :scope > button';

      const renderMiddle = (html: string) => {
        document.body.innerHTML = `
          <div id="outer" data-keyrove-root>${html}</div>
        `;
        byId('n1').focus();

        return byId('outer');
      };
      const middle = (content = '') => `
        <div id="middle" data-keyrove-root>
          ${content}
          <div id="innermost" data-keyrove-root><button id="n1"></button></div>
        </div>
      `;
      const siblings = (nested: string) =>
        `<button id="a"></button>${nested}<button id="b"></button>`;

      it('restores to the outer item around it', () => {
        const outer = renderMiddle(`
          <li id="a" tabindex="-1"></li>
          <li id="b" tabindex="-1">${middle()}</li>
          <li id="c" tabindex="-1"></li>
        `);

        const restore = captureFocus(outer, { items });
        byId('innermost').remove();

        expect(restore()).toBe(byId('b'));
        expect(activeId()).toBe('b');
      });

      it('restores next to it when no outer item is around it', () => {
        const outer = renderMiddle(siblings(middle()));

        const restore = captureFocus(outer, { items });
        byId('innermost').remove();

        expect(restore()).toBe(byId('b'));
        expect(activeId()).toBe('b');
      });

      it('passes over it when its only item is disabled', () => {
        const outer = renderMiddle(
          siblings(middle('<button id="m1" disabled></button>')),
        );

        const restore = captureFocus(outer, { items });
        byId('innermost').remove();

        expect(restore()).toBe(byId('b'));
        expect(activeId()).toBe('b');
      });

      it('passes over it when its items go in the same change', () => {
        const outer = renderMiddle(
          siblings(middle('<button id="m1"></button>')),
        );

        const restore = captureFocus(outer, { items });
        byId('middle').replaceChildren();

        expect(restore()).toBe(byId('b'));
        expect(activeId()).toBe('b');
      });
    });

    it('returns null when the last item of a nested root that stays is removed', () => {
      const { outer } = renderNested(1);
      byId('n2').remove();

      const restore = captureFocus(outer, directItems);
      byId('n1').remove();

      expect(restore()).toBeNull();
      expect(document.activeElement).toBe(document.body);
      expect(tabindexes(outer)).toMatchObject({ a: '0', b: '-1' });
    });

    const inShadow = (id: string) => {
      const host = document.createElement('div');
      host.attachShadow({ mode: 'open' }).append(button(id));

      return host;
    };
    const shadowItem = (host: Element) =>
      host.shadowRoot!.querySelector('button')!;

    it('finds the place of a nested item in a shadow root', () => {
      const outer = render(['a', 'b'], 'a');
      const host = inShadow('n1');
      const nested = nestedRoot(host);
      outer.prepend(nested);
      shadowItem(host).focus();

      const restore = captureFocus(outer, {
        items: (root) =>
          root === nested
            ? [shadowItem(host)]
            : Array.from(root.querySelectorAll(':scope > button')),
      });
      nested.remove();

      expect(restore()).toBe(byId('a'));
      expect(activeId()).toBe('a');
    });

    it('focuses an item left in the group when the outer items are in shadow roots', () => {
      const hosts = ['a', 'b', 'c'].map(inShadow);
      const outer = document.createElement('div');
      const nested = nestedRoot(button('n1'));
      outer.append(hosts[0]!, nested, hosts[1]!, hosts[2]!);
      document.body.append(outer);
      byId('n1').focus();

      const restore = captureFocus(outer, {
        items: (root) =>
          root === nested ? [byId('n1')] : hosts.map(shadowItem),
      });
      nested.remove();

      const restored = restore();
      expect(hosts.map(shadowItem)).toContain(restored);
      expect((restored!.getRootNode() as ShadowRoot).activeElement).toBe(
        restored,
      );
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
