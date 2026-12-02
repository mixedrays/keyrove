import { afterEach, describe, expect, it } from 'vitest';
import { keyRove } from '../src/index';
import type { MoveResult } from '../src/index';
import { activeId, byId, mount, named, press, unmount } from './testUtils';

afterEach(unmount);

const mountGrid = () => {
  mount(`
    <div id="grid" data-keyrove-cols="auto"
      style="display: grid; grid-template-columns: repeat(3, 100px)">
      ${Array.from(
        { length: 11 },
        (_, i) => `<button id="i${i}" data-keyrove-item>${i}</button>`,
      ).join('')}
    </div>
  `);
  const results: (MoveResult | null)[] = [];
  const consumed: boolean[] = [];
  byId('grid').addEventListener('keydown', (event) => {
    results.push(keyRove(event));
    consumed.push(event.defaultPrevented);
  });
  return { results, consumed };
};

describe('a short last row in an auto-column CSS grid', () => {
  it('passes over an item that refuses focus to the next in the row', async () => {
    const { results } = mountGrid();
    byId('i10').style.visibility = 'hidden';
    byId('i8').focus();

    await press('{ArrowDown}');

    expect(activeId()).toBe('i9');
    expect(results.map(named)).toEqual([
      { action: 'nextRow', from: 'i8', to: 'i9' },
    ]);
  });

  it('passes a focus refusal in the column before trying the short row', async () => {
    const { results } = mountGrid();
    byId('i8').style.visibility = 'hidden';
    byId('i5').focus();

    await press('{ArrowDown}');

    expect(activeId()).toBe('i10');
    expect(results.map(named)).toEqual([
      { action: 'nextRow', from: 'i5', to: 'i10' },
    ]);
  });

  it('consumes the key when every item in the last row refuses focus', async () => {
    const { results, consumed } = mountGrid();
    byId('i10').style.visibility = 'hidden';
    byId('i9').setAttribute('inert', '');
    byId('i8').focus();

    await press('{ArrowDown}');

    expect(activeId()).toBe('i8');
    expect(results.map(named)).toEqual([
      { action: 'nextRow', from: 'i8', to: null },
    ]);
    expect(consumed).toEqual([true]);
  });
});
