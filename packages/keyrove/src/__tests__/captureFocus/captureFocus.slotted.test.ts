import { afterEach, describe, expect, it } from 'vitest';
import { captureFocus } from '../../index';
import { byId, mountInPageRoot, nestedRoot, slottedCases } from '../testUtils';
import { activeId, button, outside, render, tabindexes } from './testUtils';

afterEach(() => {
  document.body.innerHTML = '';
});

const attach = (host: Element, html = '<slot></slot>') => {
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `<div id="root" data-keyrove-root>${html}</div>`;

  return shadow;
};

const slotted = {
  items: (root: Element) => root.querySelector('slot')!.assignedElements(),
  rovingTabindex: true,
};

describe.each([
  ['the root element', (shadow: ShadowRoot) => shadow.getElementById('root')!],
  ['the shadow root', (shadow: ShadowRoot) => shadow],
])('captureFocus with slotted items, given %s', (_, scopeOf) => {
  const setup = (focused: string) => {
    const host = render(['a', 'b', 'c'], 'b');
    const scope = scopeOf(attach(host));
    byId(focused).focus();

    return { host, scope };
  };

  it('focuses the item after the removed one and gives it the stop', () => {
    const { host, scope } = setup('b');

    const restore = captureFocus(scope, slotted);
    byId('b').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(host)).toEqual({ a: '-1', c: '0' });
  });

  it('moves focus on from an item disabled under focus', () => {
    const { host, scope } = setup('b');

    const restore = captureFocus(scope, slotted);
    byId('b').setAttribute('disabled', '');

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(host)).toEqual({ a: '-1', b: '-1', c: '0' });
  });

  it('focuses the element that replaced the item under the same id', () => {
    const { host, scope } = setup('b');

    const restore = captureFocus(scope, slotted);
    byId('b').replaceWith(button('b'));

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(host)).toEqual({ a: '-1', b: '0', c: '-1' });
  });

  it('restores from the focused item, not the one holding the stop', () => {
    const { host, scope } = setup('a');

    const restore = captureFocus(scope, slotted);
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('b');
    expect(tabindexes(host)).toEqual({ b: '0', c: '-1' });
  });

  it('moves only the stop when focus is outside the group', () => {
    const { host, scope } = setup('b');
    outside('toolbar').focus();

    const restore = captureFocus(scope, slotted);
    byId('b').remove();
    byId('toolbar').remove();

    expect(restore()).toBe(byId('c'));
    expect(document.activeElement).toBe(document.body);
    expect(tabindexes(host)).toEqual({ a: '-1', c: '0' });
  });

  it('moves only the stop when focus is in a slotted element that is no item', () => {
    const { host, scope } = setup('b');
    host.append(nestedRoot(button('n1')));
    byId('n1').focus();

    const restore = captureFocus(scope, {
      ...slotted,
      items: (root) =>
        slotted.items(root).filter((item) => item.matches('button')),
    });
    byId('b').remove();
    byId('n1').remove();

    expect(restore()).toBe(byId('c'));
    expect(document.activeElement).toBe(document.body);
  });
});

describe('captureFocus with items slotted from inside another shadow tree', () => {
  const setup = () => {
    const page = document.createElement('div');
    document.body.append(page);
    const outer = page.attachShadow({ mode: 'open' });
    outer.innerHTML = `
      <div id="host">
        <button id="a" tabindex="-1"></button>
        <button id="b" tabindex="0"></button>
        <button id="c" tabindex="-1"></button>
      </div>
    `;
    const shadow = attach(outer.getElementById('host')!);
    outer.getElementById('b')!.focus();

    return { outer, root: shadow.getElementById('root')! };
  };

  it('moves focus on from an item disabled under focus', () => {
    const { outer, root } = setup();

    const restore = captureFocus(root, slotted);
    outer.getElementById('b')!.setAttribute('disabled', '');

    expect(restore()).toBe(outer.getElementById('c'));
    expect(outer.activeElement).toBe(outer.getElementById('c'));
  });

  it('moves focus to the element find returns while the old one lingers', () => {
    const { outer, root } = setup();

    const restore = captureFocus(root, slotted);
    outer.getElementById('b')!.after(button('b2'));

    expect(restore(() => outer.getElementById('b2'))).toBe(
      outer.getElementById('b2'),
    );
    expect(outer.activeElement).toBe(outer.getElementById('b2'));
  });
});

describe('captureFocus with a nested root beside the slot', () => {
  const setup = () => {
    const host = render(['a', 'b', 'c'], 'b');
    const shadow = attach(
      host,
      `<slot></slot>
       <div data-keyrove-root>
         <button id="n1" tabindex="0"></button>
         <button id="n2" tabindex="-1"></button>
       </div>`,
    );
    const root = shadow.getElementById('root')!;
    const options = {
      ...slotted,
      items: (each: Element) =>
        each === root
          ? slotted.items(each)
          : Array.from(each.querySelectorAll('button')),
    };

    return { host, shadow, root, options };
  };

  it('restores a slotted item and leaves the nested stop', () => {
    const { shadow, root, options } = setup();
    byId('b').focus();

    const restore = captureFocus(root, options);
    byId('b').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(shadow.getElementById('n1')!.getAttribute('tabindex')).toBe('0');
  });

  it('restores in the nested group when its item goes', () => {
    const { host, shadow, root, options } = setup();
    shadow.getElementById('n1')!.focus();

    const restore = captureFocus(root, options);
    shadow.getElementById('n1')!.remove();

    expect(restore()).toBe(shadow.getElementById('n2'));
    expect(shadow.activeElement).toBe(shadow.getElementById('n2'));
    expect(tabindexes(host)).toEqual({ a: '-1', b: '0', c: '-1' });
  });
});

describe.each(slottedCases)(
  'captureFocus with slotted items on a page that is a root, given the %s and %s',
  (...slottedCase) => {
    const setup = () => {
      const mounted = mountInPageRoot(...slottedCase);
      byId('b').focus();

      return mounted;
    };

    it('focuses the item after the removed one and gives it the stop', () => {
      const { scope, options } = setup();

      const restore = captureFocus(scope, options);
      byId('b').remove();

      expect(restore()).toBe(byId('c'));
      expect(activeId()).toBe('c');
      expect(tabindexes(byId('host'))).toEqual({ a: '-1', c: '0' });
    });

    it('moves focus on from an item disabled under focus', () => {
      const { scope, options } = setup();

      const restore = captureFocus(scope, options);
      byId('b').setAttribute('disabled', '');

      expect(restore()).toBe(byId('c'));
      expect(activeId()).toBe('c');
      expect(tabindexes(byId('host'))).toEqual({
        a: '-1',
        b: '-1',
        c: '0',
      });
    });

    it('focuses the element that replaced the item under the same id', () => {
      const { scope, options } = setup();

      const restore = captureFocus(scope, options);
      byId('b').replaceWith(button('b'));

      expect(restore()).toBe(byId('b'));
      expect(activeId()).toBe('b');
      expect(tabindexes(byId('host'))).toEqual({
        a: '-1',
        b: '0',
        c: '-1',
      });
    });

    it('focuses the item after a removed nested root', () => {
      const { scope, options } = setup();
      const nested = nestedRoot(button('n1', '0'));
      byId('b').after(nested);
      byId('n1').focus();

      const restore = captureFocus(scope, options);
      nested.remove();

      expect(restore()).toBe(byId('c'));
      expect(activeId()).toBe('c');
      expect(tabindexes(byId('host'))).toEqual({
        a: '-1',
        b: '-1',
        c: '0',
      });
    });
  },
);

it('captureFocus follows an item moved out of the component to the page around it', () => {
  const { scope, options } = mountInPageRoot(
    'root element',
    "each root's items",
  );
  byId('b').focus();
  const items = (root: Element) =>
    root === byId('page')
      ? Array.from(root.children).filter((child) => child.matches('button'))
      : options.items(root);

  const restore = captureFocus(scope, { ...options, items });
  byId('page').append(byId('b'));

  expect(restore()).toBe(byId('b'));
  expect(activeId()).toBe('b');
  expect(tabindexes(byId('page'))).toEqual({ p: '-1', host: null, b: '0' });
});

it.each(['root element', 'shadow root'] as const)(
  'captureFocus focuses the host that find returns as an item of the page around it, given the %s',
  (scopeName) => {
    const { scope, options } = mountInPageRoot(scopeName, "each root's items");
    const host = byId('host');
    host.tabIndex = -1;
    byId('b').focus();
    const items = (root: Element) =>
      root === byId('page') ? [byId('p'), host] : options.items(root);

    const restore = captureFocus(scope, { ...options, items });
    byId('b').remove();

    expect(restore(() => host)).toBe(host);
    expect(activeId()).toBe('host');
    expect(tabindexes(byId('page'))).toEqual({ p: '-1', host: '0' });
  },
);
