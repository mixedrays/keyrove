import { describe, it, expect, afterEach } from 'vitest';
import {
  KEYROVE_ATTR_LOOP,
  KEYROVE_ATTR_NEXT_KEY,
  KEYROVE_ATTR_ORIENTATION,
} from '../../attributes';
import {
  activeId,
  createItem,
  pressKey,
  renderGrid,
  renderList,
  resetTestState,
} from './testUtils';
import type { RenderOptions, RoveResult } from './testUtils';

afterEach(resetTestState);

describe('keyRove', () => {
  describe('orientation', () => {
    it('maps next/prev to ArrowRight/ArrowLeft when horizontal', () => {
      renderList([createItem('a'), createItem('b'), createItem('c')], {
        containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: 'horizontal' },
      });
      document.getElementById('a')!.focus();

      pressKey('ArrowRight');
      expect(activeId()).toBe('b');

      pressKey('ArrowLeft');
      expect(activeId()).toBe('a');
    });

    it('frees ArrowDown/ArrowUp to their browser defaults when horizontal', () => {
      renderList([createItem('a'), createItem('b')], {
        containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: 'horizontal' },
      });
      document.getElementById('a')!.focus();

      const down = pressKey('ArrowDown');
      const up = pressKey('ArrowUp');

      expect(activeId()).toBe('a');
      expect(down.defaultPrevented).toBe(false);
      expect(up.defaultPrevented).toBe(false);
    });

    it('reads the attribute trimmed and in any case', () => {
      renderList([createItem('a'), createItem('b')], {
        containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: ' Horizontal ' },
      });
      document.getElementById('a')!.focus();

      pressKey('ArrowRight');
      expect(activeId()).toBe('b');

      const down = pressKey('ArrowDown');
      expect(down.defaultPrevented).toBe(false);
      expect(activeId()).toBe('b');
    });

    it('keeps the vertical defaults for any other value', () => {
      renderList([createItem('a'), createItem('b')], {
        containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: 'vertical' },
      });
      document.getElementById('a')!.focus();

      pressKey('ArrowDown');

      expect(activeId()).toBe('b');
    });

    it('is ignored in a grid, whose arrows keep their grid meaning', () => {
      renderGrid(9, 3, {
        containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: 'horizontal' },
      });
      document.getElementById('4')!.focus();

      pressKey('ArrowRight');
      expect(activeId()).toBe('5');

      pressKey('ArrowDown');
      expect(activeId()).toBe('8');
    });

    it('flips the arrows under dir="rtl" on the root', () => {
      renderList([createItem('a'), createItem('b'), createItem('c')], {
        containerAttrs: {
          [KEYROVE_ATTR_ORIENTATION]: 'horizontal',
          dir: 'rtl',
        },
      });
      document.getElementById('a')!.focus();

      pressKey('ArrowLeft');
      expect(activeId()).toBe('b');

      pressKey('ArrowRight');
      expect(activeId()).toBe('a');
    });

    it('flips the arrows under dir="rtl" on an ancestor', () => {
      const container = renderList([createItem('a'), createItem('b')], {
        containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: 'horizontal' },
      });
      const wrapper = document.createElement('div');
      wrapper.setAttribute('dir', 'rtl');
      document.body.appendChild(wrapper);
      wrapper.appendChild(container);
      document.getElementById('a')!.focus();

      pressKey('ArrowLeft');

      expect(activeId()).toBe('b');
    });

    it('lets an explicit key attribute win over orientation', () => {
      renderList([createItem('a'), createItem('b')], {
        containerAttrs: {
          [KEYROVE_ATTR_ORIENTATION]: 'horizontal',
          [KEYROVE_ATTR_NEXT_KEY]: 'KeyJ',
        },
      });
      document.getElementById('a')!.focus();

      const event = pressKey('ArrowRight');
      expect(activeId()).toBe('a');
      expect(event.defaultPrevented).toBe(false);

      pressKey('KeyJ');
      expect(activeId()).toBe('b');

      // the prev side is untouched by the override, so orientation still maps it
      pressKey('ArrowLeft');
      expect(activeId()).toBe('a');
    });
  });

  describe('orientation both', () => {
    const renderBoth = ({
      containerAttrs = {},
      ...renderOptions
    }: RenderOptions = {}) =>
      renderList([createItem('a'), createItem('b'), createItem('c')], {
        containerAttrs: {
          [KEYROVE_ATTR_ORIENTATION]: 'both',
          ...containerAttrs,
        },
        ...renderOptions,
      });

    it.each([
      ['ArrowDown', 'c'],
      ['ArrowRight', 'c'],
      ['ArrowUp', 'a'],
      ['ArrowLeft', 'a'],
    ])('moves on %s to %s in a left-to-right list', (code, to) => {
      renderBoth();
      document.getElementById('b')!.focus();

      const event = pressKey(code);

      expect(activeId()).toBe(to);
      expect(event.defaultPrevented).toBe(true);
    });

    it.each([
      ['ArrowDown', 'c'],
      ['ArrowLeft', 'c'],
      ['ArrowUp', 'a'],
      ['ArrowRight', 'a'],
    ])('moves on %s to %s under dir="rtl"', (code, to) => {
      renderBoth({ containerAttrs: { dir: 'rtl' } });
      document.getElementById('b')!.focus();

      pressKey(code);

      expect(activeId()).toBe(to);
    });

    it('takes all four arrows from the option', () => {
      renderList([createItem('a'), createItem('b'), createItem('c')], {
        options: { orientation: 'both' },
      });
      document.getElementById('a')!.focus();

      pressKey('ArrowRight');
      expect(activeId()).toBe('b');

      pressKey('ArrowDown');
      expect(activeId()).toBe('c');

      pressKey('ArrowLeft');
      expect(activeId()).toBe('b');

      pressKey('ArrowUp');
      expect(activeId()).toBe('a');
    });

    it('reports ArrowRight as the next action', () => {
      const results: RoveResult[] = [];
      renderBoth({ onResult: (result) => results.push(result) });
      const a = document.getElementById('a')!;
      a.focus();

      pressKey('ArrowRight');

      expect(results).toEqual([
        {
          action: 'next',
          from: a,
          to: document.getElementById('b'),
          extend: false,
        },
      ]);
    });

    it('reads the attribute trimmed and in any case', () => {
      renderBoth({ containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: ' Both ' } });
      document.getElementById('a')!.focus();

      pressKey('ArrowRight');
      expect(activeId()).toBe('b');

      pressKey('ArrowDown');
      expect(activeId()).toBe('c');
    });

    it('keeps the vertical defaults for an unknown value', () => {
      renderBoth({ containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: 'all' } });
      document.getElementById('a')!.focus();

      const right = pressKey('ArrowRight');
      expect(activeId()).toBe('a');
      expect(right.defaultPrevented).toBe(false);

      pressKey('ArrowDown');
      expect(activeId()).toBe('b');
    });

    it.each([
      ['c', 'ArrowDown', 'a'],
      ['c', 'ArrowRight', 'a'],
      ['a', 'ArrowUp', 'c'],
      ['a', 'ArrowLeft', 'c'],
    ])('wraps from %s on %s to %s with loop', (from, code, to) => {
      renderBoth({ containerAttrs: { [KEYROVE_ATTR_LOOP]: 'true' } });
      document.getElementById(from)!.focus();

      pressKey(code);

      expect(activeId()).toBe(to);
    });

    it.each([
      ['c', 'ArrowDown'],
      ['c', 'ArrowRight'],
      ['a', 'ArrowUp'],
      ['a', 'ArrowLeft'],
    ])('stays on %s for %s without loop, consuming the key', (from, code) => {
      renderBoth();
      document.getElementById(from)!.focus();

      const event = pressKey(code);

      expect(activeId()).toBe(from);
      expect(event.defaultPrevented).toBe(true);
    });

    it.each([
      ['ArrowDown', 'a'],
      ['ArrowRight', 'a'],
      ['ArrowUp', 'c'],
      ['ArrowLeft', 'c'],
    ])('enters a looping group from the listener on %s at %s', (code, to) => {
      const container = renderBoth({
        containerAttrs: { [KEYROVE_ATTR_LOOP]: 'true' },
      });
      container.setAttribute('tabindex', '0');
      container.focus();

      pressKey(code, container);

      expect(activeId()).toBe(to);
    });

    it("lets an explicit next binding replace both of next's arrows", () => {
      renderBoth({ containerAttrs: { [KEYROVE_ATTR_NEXT_KEY]: 'KeyJ' } });
      document.getElementById('b')!.focus();

      for (const code of ['ArrowDown', 'ArrowRight']) {
        expect(pressKey(code).defaultPrevented).toBe(false);
        expect(activeId()).toBe('b');
      }

      pressKey('KeyJ');
      expect(activeId()).toBe('c');

      pressKey('ArrowLeft');
      expect(activeId()).toBe('b');

      pressKey('ArrowUp');
      expect(activeId()).toBe('a');
    });

    it("frees both of next's arrows with none", () => {
      renderBoth({ containerAttrs: { [KEYROVE_ATTR_NEXT_KEY]: 'none' } });
      document.getElementById('b')!.focus();

      for (const code of ['ArrowDown', 'ArrowRight']) {
        expect(pressKey(code).defaultPrevented).toBe(false);
        expect(activeId()).toBe('b');
      }

      pressKey('ArrowLeft');
      expect(activeId()).toBe('a');
    });

    it.each([
      ['attribute', { containerAttrs: { [KEYROVE_ATTR_ORIENTATION]: 'both' } }],
      ['option', { options: { orientation: 'both' } }],
    ] satisfies [string, RenderOptions][])(
      'is ignored in a grid, set by %s',
      (_, renderOptions) => {
        renderGrid(9, 3, renderOptions);
        document.getElementById('4')!.focus();

        pressKey('ArrowRight');
        expect(activeId()).toBe('5');

        pressKey('ArrowDown');
        expect(activeId()).toBe('8');
      },
    );
  });
});
