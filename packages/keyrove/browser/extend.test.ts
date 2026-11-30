import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { followFocus, keyRove } from '../src/index';
import type { MoveResult } from '../src/index';
import {
  activeId,
  byId,
  mount,
  named,
  press,
  tabindexes,
  unmount,
} from './testUtils';

afterEach(unmount);

/** Keeps the result of every press but Shift's own. */
const wire = (root: Element) => {
  const results: (MoveResult | null)[] = [];
  root.addEventListener('keydown', (e) => {
    const result = keyRove(e as KeyboardEvent, { extend: true });

    if ((e as KeyboardEvent).key !== 'Shift') results.push(result);
  });
  root.addEventListener('focusin', (e) =>
    followFocus(e, { rovingTabindex: true }),
  );

  return results;
};

describe('a group with extend', () => {
  it('extends the selection in a field with Shift+arrows', async () => {
    mount(`
      <div id="list">
        <div id="a" data-keyrove-item tabindex="0"><input id="field" value="abc"></div>
        <button id="b" data-keyrove-item>B</button>
      </div>
    `);
    const results = wire(byId('list'));
    const field = byId('field') as HTMLInputElement;
    field.focus();
    field.setSelectionRange(3, 3);

    await press('{Shift>}{ArrowLeft}{ArrowLeft}{/Shift}');

    expect(activeId()).toBe('field');
    expect([field.selectionStart, field.selectionEnd]).toEqual([1, 3]);
    expect(results).toEqual([null, null]);
  });

  it('moves with a real Shift+ArrowDown and reports it as extending', async () => {
    mount(`
      <div id="list">
        <button id="a" data-keyrove-item tabindex="0">A</button>
        <button id="b" data-keyrove-item tabindex="-1">B</button>
      </div>
    `);
    const results = wire(byId('list'));
    byId('a').focus();

    await press('{Shift>}{ArrowDown}{/Shift}');

    expect(activeId()).toBe('b');
    expect(tabindexes(byId('a'), byId('b'))).toEqual(['-1', '0']);
    expect(results.map(named)).toEqual([
      { action: 'next', from: 'a', to: 'b' },
    ]);
    expect(results[0]?.extend).toBe(true);
  });

  it('moves the stop to an item Shift+clicked, for the click handler to extend to', async () => {
    mount(`
      <div id="list">
        <button id="a" data-keyrove-item tabindex="0">A</button>
        <button id="b" data-keyrove-item tabindex="-1">B</button>
        <button id="c" data-keyrove-item tabindex="-1">C</button>
      </div>
    `);
    wire(byId('list'));
    const clicks: boolean[] = [];
    byId('list').addEventListener('click', (e) => clicks.push(e.shiftKey));
    byId('a').focus();

    await userEvent.keyboard('{Shift>}');
    await userEvent.click(byId('c'));
    await userEvent.keyboard('{/Shift}');

    expect(activeId()).toBe('c');
    expect(tabindexes(byId('a'), byId('b'), byId('c'))).toEqual([
      '-1',
      '-1',
      '0',
    ]);
    expect(clicks).toEqual([true]);
  });
});
