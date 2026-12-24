import { afterEach, describe, expect, it } from 'vitest';
import { captureFocus, followFocus } from '../../index';
import { byId, nestedRoot } from '../testUtils';
import {
  activeId,
  button,
  config,
  list,
  lists,
  outside,
  render,
  tabindexes,
} from './testUtils';

afterEach(() => {
  document.body.innerHTML = '';
});

const onFocus = (id: string, listener: () => void) =>
  byId(id).addEventListener('focus', listener);

const handOn = (from: string, to: string) =>
  onFocus(from, () => byId(to).focus());

const follow = (root: Element) =>
  root.addEventListener('focusin', (e) => followFocus(e as FocusEvent, config));

describe('captureFocus with a neighbour that hands focus on', () => {
  it('leaves focus on the element outside the group, and the stop on the neighbour', () => {
    const root = list(['a', 'b', 'c'], 'a');
    outside('out');
    handOn('b', 'out');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('out');
    expect(tabindexes(root)).toEqual({ b: '0', c: '-1' });
  });

  it('leaves focus there in a group that does not rove', () => {
    const root = list(['a', 'b', 'c'], 'a');
    outside('out');
    handOn('b', 'out');

    const restore = captureFocus(root, { items: 'button' });
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('out');
  });

  it.each([
    ['the next item, without followFocus', 'c', () => {}],
    ['the next item, with followFocus', 'c', follow],
    ['a later item, without followFocus', 'd', () => {}],
    ['a later item, with followFocus', 'd', follow],
  ])('moves the stop on to %s', (_, to, listen) => {
    const root = list(['a', 'b', 'c', 'd'], 'a');
    listen(root);
    handOn('b', to);

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId(to));
    expect(activeId()).toBe(to);
    expect(tabindexes(root)).toEqual({ b: '-1', c: '-1', d: '-1', [to]: '0' });
  });

  it('keeps the stop on the neighbour when focus goes to a skipped item', () => {
    const root = list(['a', 'b', 'c'], 'a');
    byId('c').setAttribute('data-keyrove-skip', '');
    handOn('b', 'c');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ b: '0', c: '-1' });
  });

  it('keeps the stop on the neighbour when focus goes into a nested group', () => {
    const root = list(['a', 'b', 'c'], 'a');
    root.append(nestedRoot(button('n1', '0')));
    handOn('b', 'n1');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('n1');
    expect(tabindexes(root)).toMatchObject({ b: '0', c: '-1' });
  });

  it('keeps the nested stop on the neighbour when focus goes to an outer item', () => {
    const outer = render(['o1'], 'o1');
    const nested = nestedRoot(button('a', '0'), button('b'), button('c'));
    outer.append(nested);
    byId('a').focus();
    handOn('b', 'o1');

    const restore = captureFocus(outer, config);
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('o1');
    expect(tabindexes(nested)).toEqual({ b: '0', c: '-1' });
  });

  it('leaves focus in another shadow tree', () => {
    const root = list(['a', 'b', 'c'], 'a');
    const popup = outside('popup').appendChild(document.createElement('div'));
    const shadow = popup.attachShadow({ mode: 'open' });
    const search = button('search');
    shadow.append(search);
    onFocus('b', () => search.focus());

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('b'));
    expect(shadow.activeElement).toBe(search);
  });

  it('passes over one that blurs itself', () => {
    const root = list(['a', 'b', 'c'], 'a');
    onFocus('b', () => byId('b').blur());

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ b: '-1', c: '0' });
  });

  it('passes over one that blurs itself while a disabled item still holds focus', () => {
    const root = list(['a', 'b', 'c'], 'a');
    onFocus('b', () => byId('b').blur());

    const restore = captureFocus(root, config);
    byId('a').setAttribute('disabled', '');

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '-1', c: '0' });
  });

  it('passes over one that refuses focus while a disabled item still holds it', () => {
    const root = list(['a', 'b', 'c'], 'a');
    byId('b').focus = () => {};

    const restore = captureFocus(root, config);
    byId('a').setAttribute('disabled', '');
    expect(activeId()).toBe('a');

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '-1', c: '0' });
  });

  it('gives the stop to the one that handed focus on, not to one that refused it', () => {
    const root = list(['a', 'b', 'c'], 'a');
    outside('out');
    byId('b').focus = () => {};
    handOn('c', 'out');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('out');
    expect(tabindexes(root)).toEqual({ b: '-1', c: '0' });
  });
});

const goAway: [string, (item: HTMLElement) => void][] = [
  [
    'removes itself, then sends focus on',
    (item) => {
      item.remove();
      byId('out').focus();
    },
  ],
  [
    'sends focus on, then removes itself',
    (item) => {
      byId('out').focus();
      item.remove();
    },
  ],
  [
    'disables itself, then sends focus on',
    (item) => {
      item.setAttribute('disabled', '');
      byId('out').focus();
    },
  ],
];

describe.each(goAway)('captureFocus with an item that %s', (_, listener) => {
  const leaveOnFocus = (id: string) => {
    const item = byId(id);
    item.addEventListener('focus', () => listener(item));
  };

  it('gives the stop to the item after a neighbour', () => {
    const root = list(['a', 'b', 'c'], 'a');
    outside('out');
    leaveOnFocus('b');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('out');
    expect(tabindexes(root)).toMatchObject({ c: '0' });
  });

  it('gives the stop to the item after a found one', () => {
    const root = list(['a', 'b', 'c'], 'b');
    outside('out');

    const restore = captureFocus(root, config);
    byId('b').replaceWith(button('b'));
    leaveOnFocus('b');

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('out');
    expect(tabindexes(root)).toMatchObject({ a: '-1', c: '0' });
  });

  it('gives the stop to an item of the group the found one moved to', () => {
    const { from, to } = lists();
    outside('out');
    leaveOnFocus('b');

    const restore = captureFocus(from, config);
    to.append(byId('b'));

    expect(restore()).toBe(byId('y'));
    expect(activeId()).toBe('out');
    expect(tabindexes(to)).toMatchObject({ x: '-1', y: '0' });
  });

  it('gives the stop to an item of the old group when the new one is left empty', () => {
    const { from, to } = lists();
    outside('out');
    leaveOnFocus('b');

    const restore = captureFocus(from, config);
    to.replaceChildren(byId('b'));

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('out');
    expect(tabindexes(from)).toEqual({ a: '-1', c: '0' });
  });

  it('returns null when no navigable item is left', () => {
    const root = list(['a', 'b'], 'a');
    outside('out');
    leaveOnFocus('b');

    const restore = captureFocus(root, config);
    byId('a').remove();

    expect(restore()).toBeNull();
    expect(activeId()).toBe('out');
  });

  it('returns null when no navigable item is left after a found one', () => {
    const root = list(['b'], 'b');
    outside('out');

    const restore = captureFocus(root, config);
    byId('b').replaceWith(button('b'));
    leaveOnFocus('b');

    expect(restore()).toBeNull();
    expect(activeId()).toBe('out');
  });
});

describe('captureFocus with a found item that hands focus on', () => {
  it('keeps the stop on an item moved into another group', () => {
    const { from, to } = lists();
    outside('out');
    handOn('b', 'out');

    const restore = captureFocus(from, config);
    to.append(byId('b'));

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('out');
    expect(tabindexes(to)).toEqual({ x: '-1', y: '-1', b: '0' });
  });

  it('keeps the stop on a clone', () => {
    const root = list(['a', 'b', 'c'], 'b');
    outside('out');

    const restore = captureFocus(root, config);
    byId('b').replaceWith(button('b'));
    handOn('b', 'out');

    expect(restore()).toBe(byId('b'));
    expect(activeId()).toBe('out');
    expect(tabindexes(root)).toEqual({ a: '-1', b: '0', c: '-1' });
  });

  it.each([
    ['without followFocus', () => {}],
    ['with followFocus', follow],
  ])('moves the stop on to an item of the group, %s', (_, listen) => {
    const root = list(['a', 'b', 'c'], 'b');
    listen(root);

    const restore = captureFocus(root, config);
    byId('b').replaceWith(button('b2'));
    handOn('b2', 'c');

    expect(restore(() => byId('b2'))).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ a: '-1', b2: '-1', c: '0' });
  });

  it('goes to the neighbour when it blurs itself', () => {
    const root = list(['a', 'b', 'c'], 'b');
    onFocus('b', () => byId('b').blur());

    const restore = captureFocus(root, config);
    root.append(byId('b'));

    expect(restore()).toBe(byId('c'));
    expect(activeId()).toBe('c');
    expect(tabindexes(root)).toEqual({ a: '-1', c: '0', b: '-1' });
  });
});
