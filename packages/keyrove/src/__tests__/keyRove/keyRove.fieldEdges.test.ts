import { describe, it, expect, afterEach } from 'vitest';
import {
  KEYROVE_ATTR_COLS,
  KEYROVE_ATTR_FIELD_EDGES,
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_NEXT_KEY,
  KEYROVE_ATTR_ORIENTATION,
} from '../../attributes';
import {
  createItem,
  pressKey,
  renderGrid,
  renderList,
  resetTestState,
} from './testUtils';
import type { RenderOptions, RoveResult } from './testUtils';

afterEach(resetTestState);

const HORIZONTAL = { [KEYROVE_ATTR_ORIENTATION]: 'horizontal' };

const byId = (id: string) => document.getElementById(id)!;

type FieldSpec = {
  tag?: 'input' | 'textarea';
  type?: string;
  value?: string;
};

const createField = ({
  tag = 'input',
  type,
  value = 'abc',
}: FieldSpec = {}) => {
  const field = document.createElement(tag);
  field.id = 'field';
  field.setAttribute(KEYROVE_ATTR_ITEM, '');
  if (type && field instanceof HTMLInputElement) field.type = type;
  field.value = value;

  return field;
};

const renderToolbar = (
  field: HTMLElement = createField(),
  {
    containerAttrs = HORIZONTAL,
    options = { fieldEdges: true },
  }: RenderOptions = {},
) => {
  const results: RoveResult[] = [];
  const toolbar = renderList([createItem('a'), field, createItem('b')], {
    containerAttrs,
    options,
    onResult: (result) => results.push(result),
  });

  return { toolbar, results };
};

const caretAt = (
  field: HTMLInputElement | HTMLTextAreaElement,
  start: number,
  end = start,
) => {
  field.focus();
  field.setSelectionRange(start, end);
};

const named = (results: RoveResult[]) =>
  results.map(
    (result) =>
      result && {
        action: result.action,
        from: result.from?.id ?? null,
        to: result.to?.id ?? null,
      },
  );

describe('keyRove fieldEdges', () => {
  describe('← and → in a text input', () => {
    it('leaves to the next item on → with the caret at the end', () => {
      const field = createField();
      const { results } = renderToolbar(field);
      caretAt(field, 3);

      const event = pressKey('ArrowRight');

      expect(document.activeElement).toBe(byId('b'));
      expect(event.defaultPrevented).toBe(true);
      expect(named(results)).toEqual([
        { action: 'next', from: 'field', to: 'b' },
      ]);
    });

    it('leaves to the previous item on ← with the caret at the start', () => {
      const field = createField();
      const { results } = renderToolbar(field);
      caretAt(field, 0);

      pressKey('ArrowLeft');

      expect(document.activeElement).toBe(byId('a'));
      expect(named(results)).toEqual([
        { action: 'prev', from: 'field', to: 'a' },
      ]);
    });

    it.each([
      ['ArrowRight', 1],
      ['ArrowLeft', 1],
      ['ArrowRight', 0],
      ['ArrowLeft', 3],
    ])('keeps %s with the caret at %i', (code, caret) => {
      const field = createField();
      const { results } = renderToolbar(field);
      caretAt(field, caret);

      const event = pressKey(code);

      expect(document.activeElement).toBe(field);
      expect(event.defaultPrevented).toBe(false);
      expect(results).toEqual([null]);
    });

    it.each([
      ['ArrowRight', 0, 3],
      ['ArrowLeft', 0, 3],
      ['ArrowRight', 2, 3],
      ['ArrowLeft', 0, 1],
    ])('keeps %s with %i–%i selected', (code, start, end) => {
      const field = createField();
      const { results } = renderToolbar(field);
      caretAt(field, start, end);

      pressKey(code);

      expect(document.activeElement).toBe(field);
      expect(results).toEqual([null]);
    });

    it('leaves an empty input either way', () => {
      const field = createField({ value: '' });
      renderToolbar(field);
      caretAt(field, 0);

      pressKey('ArrowLeft');
      expect(document.activeElement).toBe(byId('a'));

      caretAt(field, 0);
      pressKey('ArrowRight');
      expect(document.activeElement).toBe(byId('b'));
    });

    it.each([['text'], ['search'], ['url'], ['tel'], ['password']])(
      'leaves a %s input at its edge',
      (type) => {
        const field = createField({ type });
        renderToolbar(field);
        caretAt(field, 3);

        pressKey('ArrowRight');

        expect(document.activeElement).toBe(byId('b'));
      },
    );

    it('leaves a field inside an item, not only a field that is one', () => {
      const field = document.createElement('input');
      field.value = 'abc';
      const host = createItem('host', { tabindex: '-1' });
      host.appendChild(field);
      const results: RoveResult[] = [];
      renderList([createItem('a'), host, createItem('b')], {
        containerAttrs: HORIZONTAL,
        options: { fieldEdges: true },
        onResult: (result) => results.push(result),
      });
      caretAt(field, 3);

      pressKey('ArrowRight');

      expect(named(results)).toEqual([
        { action: 'next', from: 'host', to: 'b' },
      ]);
    });
  });

  describe('right to left', () => {
    it.each([
      [
        'on the field',
        (field: HTMLElement) => field.setAttribute('dir', 'rtl'),
      ],
      [
        'on an ancestor',
        (field: HTMLElement) => field.parentElement!.setAttribute('dir', 'rtl'),
      ],
    ])('swaps the edges with dir="rtl" %s', (_, setDir) => {
      const field = createField();
      renderToolbar(field);
      setDir(field);

      caretAt(field, 3);
      pressKey('ArrowLeft');
      const leftAtEnd = document.activeElement?.id;

      caretAt(field, 0);
      pressKey('ArrowRight');
      const rightAtStart = document.activeElement?.id;

      expect(leftAtEnd).not.toBe('field');
      expect(rightAtStart).not.toBe('field');
    });

    it('keeps → at the end of a right-to-left field', () => {
      const field = createField();
      const { results } = renderToolbar(field);
      field.setAttribute('dir', 'rtl');
      caretAt(field, 3);

      pressKey('ArrowRight');

      expect(document.activeElement).toBe(field);
      expect(results).toEqual([null]);
    });

    it("reads the field's direction, not the root's", () => {
      const field = createField();
      const { toolbar, results } = renderToolbar(field);
      toolbar.setAttribute('dir', 'rtl');
      field.setAttribute('dir', 'ltr');
      caretAt(field, 3);

      pressKey('ArrowRight');

      expect(named(results)).toEqual([
        { action: 'prev', from: 'field', to: 'a' },
      ]);
    });
  });

  describe('↑ and ↓', () => {
    it('leave a single-line input from anywhere in its text', () => {
      const field = createField();
      const { results } = renderToolbar(field, { containerAttrs: {} });
      caretAt(field, 1);

      pressKey('ArrowDown');
      caretAt(field, 1, 2);
      pressKey('ArrowUp');

      expect(named(results)).toEqual([
        { action: 'next', from: 'field', to: 'b' },
        { action: 'prev', from: 'field', to: 'a' },
      ]);
    });

    it.each([
      ['ltr', 'rtl', 'ArrowLeft', ['f1', 'f2']],
      ['ltr', 'rtl', 'ArrowRight', ['f1', 'f0']],
      ['rtl', 'ltr', 'ArrowRight', ['f1', 'f2']],
    ])(
      'pass through %s fields in an %s row on repeated %s',
      (fieldDir, rowDir, code, path) => {
        const fields = ['f0', 'f1', 'f2'].map((id) => {
          const field = createField();
          field.id = id;
          field.dir = fieldDir;

          return field;
        });
        renderList(fields, {
          containerAttrs: { ...HORIZONTAL, dir: rowDir },
          options: { fieldEdges: true },
        });
        const start = fields[path[1] === 'f2' ? 0 : 2] as HTMLInputElement;
        caretAt(start, (code === 'ArrowLeft') === (fieldDir === 'ltr') ? 0 : 3);

        const visited = path.map(() => {
          pressKey(code);

          return document.activeElement?.id;
        });

        expect(visited).toEqual(path);
      },
    );

    it('move between rows of a grid of inputs', () => {
      const results: RoveResult[] = [];
      renderGrid(4, 2, {
        options: { fieldEdges: true },
        onResult: (result) => results.push(result),
      });
      const cell = (id: string) => {
        const input = document.createElement('input');
        input.id = `in${id}`;
        input.setAttribute(KEYROVE_ATTR_ITEM, '');
        byId(id).replaceWith(input);

        return input;
      };
      const top = cell('0');
      cell('2');
      caretAt(top, 0);

      pressKey('ArrowDown');

      expect(document.activeElement?.id).toBe('in2');
    });

    it('stays in a textarea', () => {
      const field = createField({ tag: 'textarea' });
      const { results } = renderToolbar(field, { containerAttrs: {} });
      caretAt(field, 3);

      const down = pressKey('ArrowDown');
      caretAt(field, 0);
      const up = pressKey('ArrowUp');

      expect(document.activeElement).toBe(field);
      expect(down.defaultPrevented).toBe(false);
      expect(up.defaultPrevented).toBe(false);
      expect(results).toEqual([null, null]);
    });

    it('returns null for an arrow the group does not bind', () => {
      const field = createField();
      const { results } = renderToolbar(field);
      caretAt(field, 3);

      const event = pressKey('ArrowDown');

      expect(document.activeElement).toBe(field);
      expect(event.defaultPrevented).toBe(false);
      expect(results).toEqual([null]);
    });
  });

  describe('a textarea', () => {
    it('leaves on → at the end of its text', () => {
      const field = createField({ tag: 'textarea' });
      renderToolbar(field);
      caretAt(field, 3);

      pressKey('ArrowRight');

      expect(document.activeElement).toBe(byId('b'));
    });
  });

  describe('keys that stay with the field', () => {
    it.each([['Home'], ['End'], ['PageUp'], ['PageDown']])(
      'keeps %s',
      (code) => {
        const field = createField();
        const { results } = renderToolbar(field);
        caretAt(field, 3);

        const event = pressKey(code);

        expect(document.activeElement).toBe(field);
        expect(event.defaultPrevented).toBe(false);
        expect(results).toEqual([null]);
      },
    );

    it.each([['shiftKey'], ['ctrlKey'], ['altKey'], ['metaKey']])(
      'keeps → with %s held at the edge',
      (modifier) => {
        const field = createField();
        const { results } = renderToolbar(field);
        caretAt(field, 3);

        const event = pressKey('ArrowRight', field, { [modifier]: true });

        expect(document.activeElement).toBe(field);
        expect(event.defaultPrevented).toBe(false);
        expect(results).toEqual([null]);
      },
    );

    it('keeps Shift+→ at the edge under extend', () => {
      const field = createField();
      const { results } = renderToolbar(field, {
        options: { fieldEdges: true, extend: true },
      });
      caretAt(field, 3);

      pressKey('ArrowRight', field, { shiftKey: true });

      expect(document.activeElement).toBe(field);
      expect(results).toEqual([null]);
    });

    it('keeps a letter binding', () => {
      const field = createField({ value: '' });
      const { results } = renderToolbar(field, {
        options: { fieldEdges: true, keys: { next: 'ArrowRight, KeyJ' } },
      });
      caretAt(field, 0);

      pressKey('KeyJ');

      expect(document.activeElement).toBe(field);
      expect(results).toEqual([null]);
    });

    it('keeps a chord bound to a move', () => {
      const field = createField();
      const { results } = renderToolbar(field, {
        containerAttrs: { [KEYROVE_ATTR_NEXT_KEY]: 'ctrl+ArrowDown' },
      });
      caretAt(field, 3);

      pressKey('ArrowDown', field, { ctrlKey: true });

      expect(document.activeElement).toBe(field);
      expect(results).toEqual([null]);
    });

    it('leaves every key alone while composing', () => {
      const field = createField();
      const { results } = renderToolbar(field);
      caretAt(field, 3);

      pressKey('ArrowRight', field, { isComposing: true });

      expect(document.activeElement).toBe(field);
      expect(results).toEqual([null]);
    });
  });

  describe('fields with no readable caret', () => {
    it.each([['email'], ['number'], ['date'], ['range'], ['radio']])(
      'keeps every arrow in a %s input',
      (type) => {
        const field = createField({ type, value: '' });
        const { results } = renderToolbar(field, { containerAttrs: {} });
        field.focus();

        const presses = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].map(
          (code) => pressKey(code),
        );

        expect(document.activeElement).toBe(field);
        expect(presses.some((event) => event.defaultPrevented)).toBe(false);
        expect(results).toEqual([null, null, null, null]);
      },
    );

    it.each([
      [
        'select',
        () => {
          const select = document.createElement('select');
          select.append(new Option('one'), new Option('two'));
          return select;
        },
      ],
      [
        'contenteditable',
        () => {
          const region = document.createElement('div');
          region.setAttribute('contenteditable', 'true');
          region.tabIndex = 0;
          return region;
        },
      ],
    ])('keeps every arrow in a %s', (_, create) => {
      const field = create();
      field.id = 'field';
      field.setAttribute(KEYROVE_ATTR_ITEM, '');
      const { results } = renderToolbar(field, { containerAttrs: {} });
      field.focus();

      for (const code of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
        pressKey(code);
      }

      expect(document.activeElement).toBe(field);
      expect(results).toEqual([null, null, null, null]);
    });
  });

  describe('a field inside a shadow root', () => {
    const renderShadowField = () => {
      const item = createItem('host-item', { tabindex: '-1' });
      const host = document.createElement('div');
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML = '<input id="inner" value="abc">';
      item.appendChild(host);
      const results: RoveResult[] = [];
      renderList([createItem('a'), item, createItem('b')], {
        containerAttrs: HORIZONTAL,
        options: { fieldEdges: true },
        onResult: (result) => results.push(result),
      });
      const inner = shadow.getElementById('inner') as HTMLInputElement;

      return { inner, results };
    };

    it('leaves at the edge', () => {
      const { inner, results } = renderShadowField();
      caretAt(inner, 3);

      pressKey('ArrowRight', inner, { composed: true });

      expect(named(results)).toEqual([
        { action: 'next', from: 'host-item', to: 'b' },
      ]);
    });

    it('stays inside the text', () => {
      const { inner, results } = renderShadowField();
      caretAt(inner, 1);

      pressKey('ArrowRight', inner, { composed: true });

      expect(results).toEqual([null]);
    });
  });

  describe('the setting', () => {
    const leavesAtEnd = (renderOptions: RenderOptions) => {
      const field = createField();
      renderToolbar(field, renderOptions);
      caretAt(field, 3);

      pressKey('ArrowRight');

      return document.activeElement !== field;
    };

    it('is off by default', () => {
      expect(leavesAtEnd({ options: {} })).toBe(false);
    });

    it('reads a bare root attribute', () => {
      expect(
        leavesAtEnd({
          containerAttrs: { ...HORIZONTAL, [KEYROVE_ATTR_FIELD_EDGES]: '' },
          options: {},
        }),
      ).toBe(true);
    });

    it('is disabled by "false"', () => {
      expect(
        leavesAtEnd({
          containerAttrs: {
            ...HORIZONTAL,
            [KEYROVE_ATTR_FIELD_EDGES]: 'false',
          },
          options: {},
        }),
      ).toBe(false);
    });

    it('takes the option over the attribute', () => {
      expect(
        leavesAtEnd({
          containerAttrs: { ...HORIZONTAL, [KEYROVE_ATTR_FIELD_EDGES]: '' },
          options: { fieldEdges: false },
        }),
      ).toBe(false);
    });
  });

  describe('caret on arrival', () => {
    it('puts the caret at the end after a forward move', () => {
      const field = createField();
      renderToolbar(field);
      field.setSelectionRange(0, 3);
      byId('a').focus();

      pressKey('ArrowRight');

      expect(document.activeElement).toBe(field);
      expect([field.selectionStart, field.selectionEnd]).toEqual([3, 3]);
    });

    it('puts the caret at the start after a backward move', () => {
      const field = createField();
      renderToolbar(field);
      field.setSelectionRange(0, 3);
      byId('b').focus();

      pressKey('ArrowLeft');

      expect([field.selectionStart, field.selectionEnd]).toEqual([0, 0]);
    });

    it('passes the field with a second press of the same arrow', () => {
      const field = createField();
      renderToolbar(field);
      byId('a').focus();

      pressKey('ArrowRight');
      pressKey('ArrowRight');

      expect(document.activeElement).toBe(byId('b'));
    });

    it.each([
      ['End', 3],
      ['Home', 0],
    ])('places it after %s too', (code, offset) => {
      const field = createField();
      const first = createItem('first');
      const last = createItem('last');
      renderList(code === 'End' ? [first, field] : [field, last], {
        containerAttrs: HORIZONTAL,
        options: { fieldEdges: true },
      });
      field.setSelectionRange(1, 2);
      (code === 'End' ? first : last).focus();

      pressKey(code);

      expect(document.activeElement).toBe(field);
      expect([field.selectionStart, field.selectionEnd]).toEqual([
        offset,
        offset,
      ]);
    });

    it.each([
      ['a row move', '1', 'ArrowDown'],
      ['a page jump', '1', 'PageDown'],
      ['a jump to the row end', '2', 'End'],
    ])('puts it at the end after %s forward', (_, from, code) => {
      // 0 1
      // 2 field
      const field = createField();
      renderList([createItem('0'), createItem('1'), createItem('2'), field], {
        containerAttrs: { [KEYROVE_ATTR_COLS]: '2' },
        options: { fieldEdges: true },
      });
      field.setSelectionRange(0, 1);
      byId(from).focus();

      pressKey(code);

      expect(document.activeElement).toBe(field);
      expect([field.selectionStart, field.selectionEnd]).toEqual([3, 3]);
    });

    it('leaves the selection alone without the setting', () => {
      const field = createField();
      renderToolbar(field, { options: {} });
      field.setSelectionRange(0, 3);
      byId('a').focus();

      pressKey('ArrowRight');

      expect(document.activeElement).toBe(field);
      expect([field.selectionStart, field.selectionEnd]).toEqual([0, 3]);
    });
  });
});
