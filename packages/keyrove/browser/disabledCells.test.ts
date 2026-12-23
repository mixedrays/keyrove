import { afterEach, describe, expect, it } from 'vitest';
import { keyRove } from '../src/index';
import { activeId, byId, mount, press, unmount } from './testUtils';

afterEach(unmount);

const cell = (n: number, attributes = '') =>
  `<button id="c${n}" data-keyrove-item ${attributes}
    style="width: 40px; margin: 0; padding: 0">${n}</button>`;

/** Three lines of seven, with `fourth` as c4. */
const mountGrid = (layout: string, fourth: string) => {
  mount(`
    <div id="grid" data-keyrove-cols="auto" style="width: 300px; ${layout}">
      ${Array.from({ length: 21 }, (_, i) => (i === 3 ? fourth : cell(i + 1))).join('')}
    </div>
  `);
  byId('grid').addEventListener('keydown', (e) => keyRove(e));
};

describe("cols: 'auto' with a disabled cell on the first line", () => {
  describe.each([
    ['a CSS grid', 'display: grid; grid-template-columns: repeat(7, 40px)'],
    ['a wrapping flex row', 'display: flex; flex-wrap: wrap'],
  ])('on %s', (_, layout) => {
    it.each([
      ['itself', cell(4, 'disabled')],
      [
        'by a fieldset',
        `<fieldset disabled style="display: contents">${cell(4)}</fieldset>`,
      ],
    ])('keeps the column past a cell disabled %s', async (_, fourth) => {
      mountGrid(layout, fourth);
      byId('c1').focus();

      await press('{ArrowDown}');
      expect(activeId()).toBe('c8');

      await press('{ArrowDown}');
      expect(activeId()).toBe('c15');
    });
  });
});
