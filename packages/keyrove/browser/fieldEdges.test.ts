import { afterEach, describe, expect, it } from 'vitest';
import { keyRove } from '../src/index';
import type { MoveResult } from '../src/index';
import { activeId, byId, mount, named, press, tab, unmount } from './testUtils';

afterEach(unmount);

const mountToolbar = (
  field = '<input id="find" type="search" value="abc">',
) => {
  mount(`
    <div id="toolbar" data-keyrove-orientation="horizontal" data-keyrove-field-edges>
      <button id="bold" data-keyrove-item>Bold</button>
      ${field.replace('<input', '<input data-keyrove-item')}
      <button id="replace" data-keyrove-item>Replace</button>
    </div>
  `);
  const results: (MoveResult | null)[] = [];
  byId('toolbar').addEventListener('keydown', (e) => results.push(keyRove(e)));

  return { field: byId('find') as HTMLInputElement, results };
};

const selection = (field: HTMLInputElement) => [
  field.selectionStart,
  field.selectionEnd,
];

describe('a toolbar with a search input under fieldEdges', () => {
  it('keeps → on Tab-selected text, then leaves from the end', async () => {
    const { field, results } = mountToolbar();
    byId('bold').focus();
    await tab();

    expect(activeId()).toBe('find');
    expect(selection(field)).toEqual([0, 3]);

    await press('{ArrowRight}');

    expect(activeId()).toBe('find');
    expect(selection(field)).toEqual([3, 3]);

    await press('{ArrowRight}');

    expect(activeId()).toBe('replace');
    expect(results.map(named)).toEqual([
      null,
      null,
      { action: 'next', from: 'find', to: 'replace' },
    ]);
  });

  it('lands with the caret at the end the arrow points to, and passes on the next press', async () => {
    const { field } = mountToolbar();
    byId('bold').focus();

    await press('{ArrowRight}');

    expect(activeId()).toBe('find');
    expect(selection(field)).toEqual([3, 3]);

    await press('{ArrowRight}');

    expect(activeId()).toBe('replace');

    await press('{ArrowLeft}');

    expect(selection(field)).toEqual([0, 0]);
  });

  it('walks the caret through the text before leaving the other way', async () => {
    const { field } = mountToolbar();
    byId('bold').focus();
    await press('{ArrowRight}');

    await press('{ArrowLeft}{ArrowLeft}{ArrowLeft}');

    expect(activeId()).toBe('find');
    expect(selection(field)).toEqual([0, 0]);

    await press('{ArrowLeft}');

    expect(activeId()).toBe('bold');
  });

  it('reads a dir="auto" field holding right-to-left text as right to left', async () => {
    const { field } = mountToolbar(
      '<input id="find" type="search" dir="auto" value="שלום">',
    );
    field.focus();
    field.setSelectionRange(0, 0);

    await press('{ArrowRight}');

    expect(activeId()).toBe('replace');
  });
});
