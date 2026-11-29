import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { followFocus, keyRove } from '../src/index';
import {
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

type Focusout = {
  relatedTarget: EventTarget | null;
  active: Element | null;
  result: Element | null;
};

const LISTBOX = `
  <div id="list">
    <button id="a" data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">A</button>
    <button id="b" data-keyrove-item data-keyrove-roving-tabindex data-keyrove-preferred tabindex="0">B</button>
    <button id="c" data-keyrove-item data-keyrove-roving-tabindex tabindex="-1">C</button>
  </div>
  <p id="text">Some text</p>
`;

/** `keyRove` on keydown, and `followFocus` on focusin and focusout. */
const wire = (root: HTMLElement) => {
  const focusouts: Focusout[] = [];
  root.addEventListener('keydown', (e) => keyRove(e as KeyboardEvent));
  root.addEventListener('focusin', (e) => followFocus(e));
  root.addEventListener('focusout', (e) =>
    focusouts.push({
      relatedTarget: e.relatedTarget,
      active: document.activeElement,
      result: followFocus(e),
    }),
  );

  return focusouts;
};

const stops = () => tabindexes(byId('a'), byId('b'), byId('c'));

describe('a group with a preferred item', () => {
  it('is returned to at the preferred item after Tab out and Shift+Tab back', async () => {
    mount(LISTBOX);
    wire(byId('list'));
    byId('before').focus();

    await tab();
    expect(activeId()).toBe('b');

    await press('{ArrowDown}');
    expect(activeId()).toBe('c');

    await tab();
    expect(activeId()).toBe('after');
    expect(stops()).toEqual(['-1', '0', '-1']);

    await shiftTab();
    expect(activeId()).toBe('b');
  });

  it('is returned to at the preferred item after Shift+Tab out and Tab back', async () => {
    mount(LISTBOX);
    wire(byId('list'));
    byId('before').focus();
    await tab();
    await press('{ArrowDown}');

    await shiftTab();
    expect(activeId()).toBe('before');

    await tab();
    expect(activeId()).toBe('b');
  });

  it('returns the stop when a click on the page takes focus nowhere', async () => {
    mount(LISTBOX);
    const focusouts = wire(byId('list'));
    byId('c').focus();

    await userEvent.click(byId('text'));

    expect(focusouts).toEqual([
      { relatedTarget: null, active: document.body, result: byId('b') },
    ]);
    expect(stops()).toEqual(['-1', '0', '-1']);
  });

  // Headless Chromium has no window focus to lose. A headed one, checked by
  // hand, fires this focusout on window blur, with focus left on the item.
  it('keeps the stop while the window loses focus with focus on an item', async () => {
    mount(LISTBOX);
    const focusouts = wire(byId('list'));
    byId('before').focus();
    await tab();
    await press('{ArrowDown}');

    focusouts.length = 0;

    byId('c').dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: null }),
    );

    expect(focusouts).toEqual([
      { relatedTarget: null, active: byId('c'), result: null },
    ]);
    expect(stops()).toEqual(['-1', '-1', '0']);

    await tab();
    await shiftTab();
    expect(activeId()).toBe('b');
  });
});
