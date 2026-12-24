import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_ROVING_TABINDEX,
  KEYROVE_ATTR_TAB_NEXT,
  KEYROVE_ATTR_TAB_PREV,
} from '../../attributes';
import { keyRove } from '../../keyRove';
import { activeId, named, resetTestState } from '../testUtils';
import { pressKey } from './testUtils';
import type { RoveResult } from './testUtils';

afterEach(resetTestState);

const LOOP = `
  <div id="filters">
    <button id="first" ${KEYROVE_ATTR_TAB_PREV}="#last">Open</button>
    <button id="middle">Closed</button>
    <button id="last" ${KEYROVE_ATTR_TAB_NEXT}="#first">Merged</button>
  </div>
  <button id="after">After</button>`;

const render = (
  html: string,
  options?: Parameters<typeof keyRove>[1],
  listener = 'filters',
) => {
  const results: RoveResult[] = [];
  document.body.innerHTML = html;
  document
    .getElementById(listener)!
    .addEventListener('keydown', (e) => results.push(keyRove(e, options)));

  return results;
};

const focus = (id: string) => document.getElementById(id)!.focus();

describe('keyRove — Tab redirects', () => {
  it('sends Tab from an element with tab-next to its target', () => {
    render(LOOP);
    focus('last');

    const event = pressKey('Tab');

    expect(activeId()).toBe('first');
    expect(event.defaultPrevented).toBe(true);
  });

  it('sends Shift+Tab from an element with tab-prev to its target', () => {
    render(LOOP);
    focus('first');

    pressKey('Tab', document.activeElement!, { shiftKey: true });

    expect(activeId()).toBe('last');
  });

  it('reports no move when the target around the focused element refuses focus', () => {
    const onMove = vi.fn();
    const results = render(
      `<div id="filters"><button id="only" ${KEYROVE_ATTR_TAB_NEXT}="#filters">Open</button></div>`,
      { onMove },
    );
    focus('only');

    pressKey('Tab');

    expect(activeId()).toBe('only');
    expect(results[0]).toMatchObject({ action: 'tabNext', to: null });
    expect(onMove).not.toHaveBeenCalled();
  });

  it('leaves Tab to the browser from an element without a redirect', () => {
    const results = render(LOOP);
    focus('middle');

    const event = pressKey('Tab');

    expect(results).toEqual([null]);
    expect(event.defaultPrevented).toBe(false);
    expect(activeId()).toBe('middle');
  });

  it('leaves the other direction alone: tab-next is not read for Shift+Tab', () => {
    const results = render(LOOP);
    focus('last');

    pressKey('Tab', document.activeElement!, { shiftKey: true });

    expect(results).toEqual([null]);
    expect(activeId()).toBe('last');
  });

  it('leaves Tab untouched when the selector matches nothing', () => {
    const results = render(`
      <div id="filters">
        <button id="last" ${KEYROVE_ATTR_TAB_NEXT}="#frist">Merged</button>
      </div>`);
    focus('last');

    const event = pressKey('Tab');

    expect(results).toEqual([null]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('treats a blank attribute as unset', () => {
    const results = render(`
      <div id="filters">
        <button id="last" ${KEYROVE_ATTR_TAB_NEXT}="  ">Merged</button>
      </div>`);
    focus('last');

    expect(() => pressKey('Tab')).not.toThrow();
    expect(results).toEqual([null]);
  });

  it('leaves every other key to the group', () => {
    const results = render(`
      <div id="filters">
        <button id="a" ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_TAB_NEXT}="#after">Open</button>
        <button id="b" ${KEYROVE_ATTR_ITEM}>Closed</button>
        <button id="after">After</button>
      </div>`);
    focus('a');

    pressKey('KeyX');
    expect(activeId()).toBe('a');

    pressKey('ArrowDown');
    expect(activeId()).toBe('b');
    expect(results.map(named)).toEqual([
      null,
      { action: 'next', from: 'a', to: 'b' },
    ]);
  });

  it('leaves a press an earlier handler claimed alone', () => {
    const results = render(LOOP);
    document
      .getElementById('last')!
      .addEventListener('keydown', (e) => e.preventDefault());
    focus('last');

    pressKey('Tab');

    expect(results).toEqual([null]);
    expect(activeId()).toBe('last');
  });

  it.each([['ctrlKey'], ['altKey'], ['metaKey']] as const)(
    'leaves Tab with %s held to the browser',
    (modifier) => {
      const results = render(LOOP);
      focus('last');

      pressKey('Tab', document.activeElement!, { [modifier]: true });

      expect(results).toEqual([null]);
      expect(activeId()).toBe('last');
    },
  );

  it('redirects from a text field: Tab edits no text', () => {
    render(`
      <div id="filters">
        <input id="search" ${KEYROVE_ATTR_TAB_NEXT}="#result" />
        <button>Clear</button>
        <a id="result" href="#a">First result</a>
      </div>`);
    focus('search');

    pressKey('Tab');

    expect(activeId()).toBe('result');
  });

  it.each([
    ['a match that refuses focus', ''],
    [
      'a focusable disabled item',
      `${KEYROVE_ATTR_ITEM} disabled tabindex="-1"`,
    ],
  ])('passes over %s to the next match', (_, attributes) => {
    const results = render(`
      <div id="filters">
        <div class="target" ${attributes}>Archived</div>
        <button id="first" class="target">Open</button>
        <button id="last" ${KEYROVE_ATTR_TAB_NEXT}=".target">Merged</button>
      </div>`);
    focus('last');

    pressKey('Tab');

    expect(activeId()).toBe('first');
    expect(results.map(named)).toEqual([
      { action: 'tabNext', from: 'last', to: 'first' },
    ]);
  });

  it.each([
    ['refuses focus', ''],
    ['is disabled', 'disabled tabindex="-1"'],
  ])('claims Tab and keeps focus when every match %s', (_, attributes) => {
    const results = render(`
      <div id="filters">
        <div id="note" ${attributes}>Archived</div>
        <button id="last" ${KEYROVE_ATTR_TAB_NEXT}="#note">Merged</button>
      </div>`);
    focus('last');

    const event = pressKey('Tab');

    expect(event.defaultPrevented).toBe(true);
    expect(activeId()).toBe('last');
    expect(results.map(named)).toEqual([
      { action: 'tabNext', from: 'last', to: null },
    ]);
  });

  it('reports the move and fires onMove', () => {
    const onMove = vi.fn();
    const results = render(LOOP, { onMove });
    focus('last');
    const last = document.getElementById('last');
    const first = document.getElementById('first');

    pressKey('Tab');
    pressKey('Tab', document.activeElement!, { shiftKey: true });

    const forward = { action: 'tabNext', from: last, to: first, extend: false };
    const back = { action: 'tabPrev', from: first, to: last, extend: false };
    expect(results).toEqual([forward, back]);
    expect(onMove.mock.calls).toEqual([[forward], [back]]);
  });

  it('fires no onMove for a consumed no-op', () => {
    const onMove = vi.fn();
    render(
      `<div id="filters">
        <button id="last" ${KEYROVE_ATTR_TAB_NEXT}="#last">Merged</button>
      </div>`,
      { onMove },
    );
    focus('last');

    pressKey('Tab');

    expect(onMove).not.toHaveBeenCalled();
  });

  describe('options', () => {
    it('takes tabNext and tabPrev as functions of the focused element', () => {
      const tabNext = vi.fn(() => '#first');
      const results = render(
        `<div id="filters">
          <button id="first">Open</button>
          <button id="last">Merged</button>
        </div>`,
        { tabNext, tabPrev: () => document.getElementById('last') },
      );
      const last = document.getElementById('last')!;
      last.focus();

      pressKey('Tab');
      expect(tabNext).toHaveBeenCalledWith(last);
      expect(activeId()).toBe('first');

      pressKey('Tab', document.activeElement!, { shiftKey: true });
      expect(activeId()).toBe('last');
      expect(results.map((result) => result?.action)).toEqual([
        'tabNext',
        'tabPrev',
      ]);
    });

    it('replaces the attribute read, and null leaves Tab to the browser', () => {
      const results = render(LOOP, { tabNext: () => null });
      focus('last');

      pressKey('Tab');

      expect(results).toEqual([null]);
      expect(activeId()).toBe('last');
    });

    it.each([
      ['an empty', ''],
      ['a blank', '  '],
    ])('leaves Tab to the browser for %s selector', (_, selector) => {
      const results = render(LOOP, { tabNext: () => selector });
      focus('last');

      const event = pressKey('Tab');

      expect(results).toEqual([null]);
      expect(event.defaultPrevented).toBe(false);
    });

    it('leaves the other direction to its attribute', () => {
      render(LOOP, { tabNext: () => null });
      focus('first');

      pressKey('Tab', document.activeElement!, { shiftKey: true });

      expect(activeId()).toBe('last');
    });
  });

  describe('roving groups', () => {
    const ROVING = `
      <button id="search">Search</button>
      <ul id="filters" ${KEYROVE_ATTR_TAB_PREV}="#search" ${KEYROVE_ATTR_TAB_NEXT}="#apply">
        <li id="a" ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_ROVING_TABINDEX} tabindex="0">Open</li>
        <li id="b" ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_ROVING_TABINDEX} tabindex="-1" ${KEYROVE_ATTR_TAB_NEXT}="#reset">Closed</li>
      </ul>
      <button id="reset">Reset</button>
      <button id="apply">Apply</button>`;

    it('reads the redirect from the root of the roving group around the item', () => {
      render(ROVING);
      focus('a');

      pressKey('Tab', document.activeElement!, { shiftKey: true });

      expect(activeId()).toBe('search');
    });

    it('reads it for an item nested in an item too', () => {
      render(`
        <button id="search">Search</button>
        <ul id="filters" ${KEYROVE_ATTR_TAB_PREV}="#search">
          <li ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_ROVING_TABINDEX} tabindex="-1">
            <button id="nested" ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_ROVING_TABINDEX} tabindex="0"></button>
          </li>
        </ul>`);
      focus('nested');

      pressKey('Tab', document.activeElement!, { shiftKey: true });

      expect(activeId()).toBe('search');
    });

    it("lets the item's own attribute take precedence over the root's", () => {
      render(ROVING);
      focus('b');

      pressKey('Tab');

      expect(activeId()).toBe('reset');
    });

    it('reads no root attribute for an item that is not roving', () => {
      const results = render(
        ROVING.split(KEYROVE_ATTR_ROVING_TABINDEX).join('data-plain'),
      );
      focus('a');

      pressKey('Tab', document.activeElement!, { shiftKey: true });

      expect(results).toEqual([null]);
      expect(activeId()).toBe('a');
    });

    it('carries the stop to a target that is a roving item', () => {
      render(`
        <div id="filters">
          <button id="search" ${KEYROVE_ATTR_TAB_NEXT}="#b">Search</button>
          <ul id="list">
            <li id="a" ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_ROVING_TABINDEX} tabindex="0">Open</li>
            <li id="b" ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_ROVING_TABINDEX} tabindex="-1">Closed</li>
          </ul>
        </div>`);
      focus('search');

      pressKey('Tab');

      expect(activeId()).toBe('b');
      expect(
        ['a', 'b'].map((id) =>
          document.getElementById(id)!.getAttribute('tabindex'),
        ),
      ).toEqual(['-1', '0']);
    });

    it('gives no tab stop to a target that is not a roving item', () => {
      render(`
        <div id="filters">
          <button id="search" ${KEYROVE_ATTR_TAB_NEXT}="#apply">Search</button>
          <ul id="list">
            <li id="a" ${KEYROVE_ATTR_ITEM} ${KEYROVE_ATTR_ROVING_TABINDEX} tabindex="0">Open</li>
          </ul>
          <button id="apply">Apply</button>
        </div>`);
      focus('search');

      pressKey('Tab');

      expect(activeId()).toBe('apply');
      expect(document.getElementById('a')!.getAttribute('tabindex')).toBe('0');
      expect(document.getElementById('apply')!.hasAttribute('tabindex')).toBe(
        false,
      );
    });
  });
});
