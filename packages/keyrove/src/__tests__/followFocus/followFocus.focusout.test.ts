import { describe, expect, it, afterEach } from 'vitest';
import {
  followFocus,
  KEYROVE_ATTR_PREFERRED,
  KEYROVE_ATTR_SKIP,
} from '../../index';
import type { RovingTabindexOptions } from '../../index';
import {
  byId,
  mountInPageRoot,
  nestedRoot,
  slottedCases,
  tabindexes,
} from '../testUtils';
import { item } from './testUtils';

afterEach(() => {
  document.body.innerHTML = '';
});

const preferred = <T extends Element>(element: T) => {
  element.setAttribute(KEYROVE_ATTR_PREFERRED, '');

  return element;
};

/**
 * A group wired for focusin and focusout on one element, with a button
 * outside it. Every focusout result is kept.
 */
const listen = (children: Element[], options?: RovingTabindexOptions) => {
  const root = document.createElement('div');
  root.append(...children);
  const outside = document.createElement('button');
  outside.id = 'outside';
  document.body.append(root, outside);
  const results: (Element | null)[] = [];
  root.addEventListener('focusin', (e) => followFocus(e, options));
  root.addEventListener('focusout', (e) =>
    results.push(followFocus(e, options)),
  );

  return { root, results };
};

describe('followFocus on focusout', () => {
  it('returns the stop to the preferred item when focus leaves the group', () => {
    const { results } = listen([
      item('a'),
      preferred(item('b', { tabindex: '0' })),
      item('c'),
    ]);
    byId('c').focus();

    byId('outside').focus();

    expect(results).toEqual([byId('b')]);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
  });

  it('leaves the stop with focus that moves inside the group', () => {
    const { results } = listen([
      item('a'),
      preferred(item('b', { tabindex: '0' })),
      item('c'),
    ]);
    byId('c').focus();

    byId('a').focus();

    expect(results).toEqual([null]);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '0', b: '-1', c: '-1' });
  });

  it('keeps the outer stop when focus moves into a nested root', () => {
    listen([
      item('a'),
      preferred(item('b', { tabindex: '0' })),
      item('c'),
      nestedRoot(item('n0', { tabindex: '0' }), item('n1')),
    ]);
    byId('c').focus();

    byId('n1').focus();

    expect(tabindexes('a', 'b', 'c', 'n0', 'n1')).toEqual({
      a: '-1',
      b: '-1',
      c: '0',
      n0: '-1',
      n1: '0',
    });
  });

  it("returns a nested root's stop to its own preferred item when focus leaves it for the outer group", () => {
    const { results } = listen([
      item('a'),
      preferred(item('b', { tabindex: '0' })),
      nestedRoot(preferred(item('n0', { tabindex: '0' })), item('n1')),
    ]);
    byId('n1').focus();

    byId('a').focus();

    expect(results).toEqual([byId('n0')]);
    expect(tabindexes('a', 'b', 'n0', 'n1')).toEqual({
      a: '0',
      b: '-1',
      n0: '0',
      n1: '-1',
    });
  });

  it('returns every group focus leaves to its preferred item, innermost first', () => {
    const { results } = listen([
      item('a', { tabindex: '0' }),
      preferred(item('b')),
      nestedRoot(preferred(item('n0', { tabindex: '0' })), item('n1')),
    ]);
    byId('n1').focus();

    byId('outside').focus();

    expect(results).toEqual([byId('n0')]);
    expect(tabindexes('a', 'b', 'n0', 'n1')).toEqual({
      a: '-1',
      b: '0',
      n0: '0',
      n1: '-1',
    });
  });

  it.each<[string, RovingTabindexOptions]>([
    ['the attribute', {}],
    ['a selector', { preferred: '[aria-selected="true"]' }],
    [
      'a predicate',
      { preferred: (el) => el.getAttribute('aria-selected') === 'true' },
    ],
  ])('finds the preferred item by %s', (form, options) => {
    const b = item('b', { tabindex: '0' });
    b.setAttribute('aria-selected', 'true');
    if (form === 'the attribute') preferred(b);
    const { results } = listen([item('a'), b, item('c')], options);
    byId('c').focus();

    byId('outside').focus();

    expect(results).toEqual([b]);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
  });

  it('passes over a skipped, disabled, non-roving or nested preferred item', () => {
    const skipped = preferred(item('skipped'));
    skipped.setAttribute(KEYROVE_ATTR_SKIP, '');
    const disabled = preferred(item('disabled'));
    disabled.setAttribute('disabled', '');
    const { results } = listen([
      skipped,
      disabled,
      preferred(item('plain', { roving: false })),
      nestedRoot(preferred(item('n0', { tabindex: '0' }))),
      item('a', { tabindex: '0' }),
      preferred(item('b')),
    ]);
    byId('a').focus();

    byId('outside').focus();

    expect(results).toEqual([byId('b')]);
    expect(tabindexes('skipped', 'disabled', 'plain', 'n0', 'a', 'b')).toEqual({
      skipped: '-1',
      disabled: '-1',
      plain: '-1',
      n0: '0',
      a: '-1',
      b: '0',
    });
  });

  it('keeps the stop when no item is preferred', () => {
    const skipped = preferred(item('skipped'));
    skipped.setAttribute(KEYROVE_ATTR_SKIP, '');
    const { root, results } = listen([skipped, item('a'), item('c')]);
    byId('c').focus();
    const observer = new MutationObserver(() => {});
    observer.observe(root, { attributes: true, subtree: true });

    byId('outside').focus();

    expect(results).toEqual([null]);
    expect(observer.takeRecords()).toEqual([]);
    expect(tabindexes('skipped', 'a', 'c')).toEqual({
      skipped: '-1',
      a: '-1',
      c: '0',
    });
    observer.disconnect();
  });

  it('gives the stop to the first of several preferred items', () => {
    const { results } = listen([
      item('a'),
      preferred(item('b')),
      preferred(item('c', { tabindex: '0' })),
    ]);
    byId('c').focus();

    byId('outside').focus();

    expect(results).toEqual([byId('b')]);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
  });

  it('keeps the stop when focus goes nowhere new but stays in the group, as on window blur', () => {
    const { results } = listen([
      item('a'),
      preferred(item('b')),
      item('c', { tabindex: '0' }),
    ]);
    byId('c').focus();

    byId('c').dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: null }),
    );

    expect(results).toEqual([null]);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '-1', c: '0' });
  });

  it('returns the stop when focus leaves for nothing', () => {
    const { results } = listen([
      item('a'),
      preferred(item('b')),
      item('c', { tabindex: '0' }),
    ]);
    byId('c').focus();

    byId('c').blur();

    expect(results).toEqual([byId('b')]);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
  });

  it("reads React's blur type as focus leaving, and an event with no type as focus arriving", () => {
    const root = document.createElement('div');
    const items = [
      item('a'),
      preferred(item('b')),
      item('c', { tabindex: '0' }),
    ];
    root.append(...items);
    document.body.append(root);
    const [, b, c] = items;

    expect(
      followFocus({
        type: 'blur',
        target: c,
        currentTarget: root,
        relatedTarget: document.body,
      }),
    ).toBe(b);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });

    c.focus();

    expect(
      followFocus({ target: c, currentTarget: root, relatedTarget: null }),
    ).toBe(c);
    expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '-1', c: '0' });
  });

  it.each(slottedCases)(
    'returns the stop to a slotted preferred item on a page that is a root, given the %s and %s',
    (...slottedCase) => {
      const { scope, options } = mountInPageRoot(...slottedCase);
      const results: (Element | null)[] = [];
      scope.addEventListener('focusout', (e) =>
        results.push(
          followFocus(e as FocusEvent, { ...options, preferred: '#a' }),
        ),
      );
      byId('b').focus();

      byId('p').focus();

      expect(results).toEqual([byId('a')]);
      expect(tabindexes('p', 'a', 'b', 'c')).toEqual({
        p: '0',
        a: '0',
        b: '-1',
        c: '-1',
      });
    },
  );
});
