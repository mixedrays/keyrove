/**
 * Tab redirects in a real browser: real Tab presses, real focus refusal and
 * shadow roots. Run with `pnpm test:browser`.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { keyRove } from '../src/index';
import type { MoveResult } from '../src/index';
import {
  activeId,
  byId,
  mount,
  named,
  shiftTab,
  tab,
  tabindexes,
  unmount,
} from './testUtils';

afterEach(unmount);

const wire = (listener: Element | ShadowRoot) => {
  const results: (MoveResult | null)[] = [];
  listener.addEventListener('keydown', (e) =>
    results.push(keyRove(e as KeyboardEvent)),
  );

  return results;
};

describe('Tab redirects', () => {
  it('keep Tab and Shift+Tab inside a loop', async () => {
    mount(`
      <div id="filters">
        <button id="open" data-keyrove-tab-prev="#merged">Open</button>
        <button id="closed">Closed</button>
        <button id="merged" data-keyrove-tab-next="#open">Merged</button>
      </div>
    `);
    const results = wire(byId('filters'));
    byId('before').focus();

    await tab();
    await tab();
    await tab();
    expect(activeId()).toBe('merged');

    await tab();
    expect(activeId()).toBe('open');
    expect(named(results[results.length - 1])).toEqual({
      action: 'tabNext',
      from: 'merged',
      to: 'open',
    });

    await shiftTab();
    expect(activeId()).toBe('merged');

    await shiftTab();
    expect(activeId()).toBe('closed');
  });

  it('let Tab out again once the attribute comes off', async () => {
    mount(`
      <div id="filters">
        <button id="open">Open</button>
        <button id="merged" data-keyrove-tab-next="#open">Merged</button>
      </div>
    `);
    wire(byId('filters'));
    byId('merged').removeAttribute('data-keyrove-tab-next');
    byId('merged').focus();

    await tab();
    expect(activeId()).toBe('after');
  });

  it('pass over a hidden first match', async () => {
    mount(`
      <div id="filters">
        <button class="result" hidden>Archived</button>
        <button id="first" class="result">Inbox</button>
        <input id="search" data-keyrove-tab-next=".result" />
      </div>
    `);
    wire(byId('filters'));
    byId('search').focus();

    await tab();
    expect(activeId()).toBe('first');
  });

  it('claim Tab and keep focus when every match refuses it', async () => {
    mount(`
      <div id="filters">
        <div inert><button class="result">Inbox</button></div>
        <button class="result" disabled>Drafts</button>
        <input id="search" data-keyrove-tab-next=".result" />
      </div>
    `);
    const results = wire(byId('filters'));
    byId('search').focus();

    await tab();
    expect(activeId()).toBe('search');
    expect(named(results[0])).toEqual({
      action: 'tabNext',
      from: 'search',
      to: null,
    });
  });

  it('resolve the selector in the shadow root of the focused element', async () => {
    mount('<div id="host"></div>');
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <button id="open" data-keyrove-tab-prev="#merged">Open</button>
      <button id="merged" data-keyrove-tab-next="#open">Merged</button>
    `;
    wire(byId('host'));
    shadow.getElementById('merged')!.focus();

    await tab();
    expect(activeId()).toBe('open');

    await shiftTab();
    expect(activeId()).toBe('merged');
  });

  it('give a target that is a roving item the stop', async () => {
    mount(`
      <div id="panel">
        <input id="search" data-keyrove-tab-next="#closed" />
        <ul id="list">
          <li id="open" data-keyrove-item data-keyrove-roving-tabindex tabindex="0">Open</li>
          <li id="closed" data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">Closed</li>
        </ul>
      </div>
    `);
    wire(byId('panel'));
    byId('search').focus();

    await tab();
    expect(activeId()).toBe('closed');
    expect(tabindexes(byId('open'), byId('closed'))).toEqual(['-1', '0']);

    await tab();
    expect(activeId()).toBe('after');
  });
});

describe('Tab redirects from a roving group', () => {
  it("read the group root's attribute from whichever item holds the stop", async () => {
    mount(`
      <button id="search">Search</button>
      <button id="filter">Filter</button>
      <ul id="list" data-keyrove-tab-prev="#search">
        <li id="open" data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">Open</li>
        <li id="closed" data-keyrove-item data-keyrove-roving-tabindex tabindex="0">Closed</li>
      </ul>
    `);
    wire(byId('list'));
    byId('after').focus();

    await shiftTab();
    expect(activeId()).toBe('closed');

    await shiftTab();
    expect(activeId()).toBe('search');
  });
});
