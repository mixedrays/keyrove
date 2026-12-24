import { describe, it, expect, afterEach, vi } from 'vitest';
import { createTypeahead } from '../../createTypeahead';
import { activeId, byId, resetTestState, tabindexes } from '../testUtils';
import { pressKey } from './testUtils';
import type { TypeaheadOptions } from '../../index';

afterEach(resetTestState);

const items = 'li';

/** A list with Anna focused, whose handler gets `call()` on each press. */
const renderPeople = (
  creation: TypeaheadOptions | undefined,
  call: () => TypeaheadOptions | undefined,
) => {
  document.body.innerHTML = `
    <main>
      <li id="bea" tabindex="-1">Bea</li>
      <section>
        <li id="anna" tabindex="0">Anna</li>
        <li id="ben" tabindex="-1">Ben</li>
        <li id="emile" tabindex="-1">Émile</li>
        <li id="emma" tabindex="-1">Emma</li>
        <li id="eva" tabindex="-1">Eva</li>
      </section>
    </main>`;
  const typeahead = createTypeahead(creation);
  document
    .querySelector('main')!
    .addEventListener('keydown', (e) => typeahead(e, call()));
  byId('anna').focus();
};

/** Presses each character 100 ms after the last. */
const type = (text: string) => {
  const now = vi.spyOn(Date, 'now');
  [...text].forEach((character, i) => {
    now.mockReturnValue(1000 + i * 100);
    pressKey(character);
  });
};

describe('createTypeahead options per call', () => {
  it('calls the onMove of the call, not the creation one', () => {
    const creation = vi.fn();
    const call = vi.fn();
    renderPeople({ items, onMove: creation }, () => ({ onMove: call }));

    type('b');

    expect(call).toHaveBeenCalledExactlyOnceWith({
      action: 'typeahead',
      from: byId('anna'),
      to: byId('bea'),
    });
    expect(creation).not.toHaveBeenCalled();
  });

  it.each([{}, { onMove: undefined }])(
    'keeps the creation onMove when the call passes %o',
    (call) => {
      const onMove = vi.fn();
      renderPeople({ items, onMove }, () => call);

      type('b');

      expect(onMove).toHaveBeenCalledOnce();
    },
  );

  it('takes every option from the call when created without any', () => {
    const onMove = vi.fn();
    renderPeople(undefined, () => ({ items, onMove }));

    type('b');

    expect(activeId()).toBe('bea');
    expect(onMove).toHaveBeenCalledOnce();
  });

  describe.each<{
    field: keyof TypeaheadOptions;
    text: string;
    creation: TypeaheadOptions;
    call: TypeaheadOptions;
    kept: string;
    overridden: string;
  }>([
    {
      field: 'items',
      text: 'b',
      creation: { items: '#anna, #bea' },
      call: { items: '#anna, #ben' },
      kept: 'bea',
      overridden: 'ben',
    },
    {
      field: 'root',
      text: 'b',
      creation: { items, root: 'main' },
      call: { root: 'section' },
      kept: 'bea',
      overridden: 'ben',
    },
    {
      field: 'skip',
      text: 'b',
      creation: { items, skip: '#bea' },
      call: { skip: '#ben' },
      kept: 'ben',
      overridden: 'bea',
    },
    {
      field: 'label',
      text: 'x',
      creation: { items, label: ({ id }) => (id === 'ben' ? 'X' : '') },
      call: { label: ({ id }) => (id === 'eva' ? 'X' : '') },
      kept: 'ben',
      overridden: 'eva',
    },
    {
      field: 'resetMs',
      text: 'be',
      creation: { items, resetMs: 50 },
      call: { resetMs: 1000 },
      kept: 'emile',
      overridden: 'bea',
    },
    {
      field: 'matchMode',
      text: 'b',
      creation: { items, matchMode: 'cycle' },
      call: { matchMode: 'prefix' },
      kept: 'ben',
      overridden: 'bea',
    },
    {
      field: 'foldDiacritics',
      text: 'e',
      creation: { items, foldDiacritics: false },
      call: { foldDiacritics: true },
      kept: 'emma',
      overridden: 'emile',
    },
  ])('$field', ({ field, text, creation, call, kept, overridden }) => {
    it('is overridden by the call', () => {
      renderPeople(creation, () => call);

      type(text);

      expect(activeId()).toBe(overridden);
    });

    it.each([{}, { [field]: undefined }])(
      'keeps its creation value when the call passes %o',
      (options) => {
        renderPeople(creation, () => options);

        type(text);

        expect(activeId()).toBe(kept);
      },
    );
  });

  it.each([
    [{ rovingTabindex: false }, { anna: '0', bea: '-1' }],
    [{ rovingTabindex: undefined }, { anna: '-1', bea: '0' }],
    [{}, { anna: '-1', bea: '0' }],
  ])('moves the tab stop as the call says: %o', (call, expected) => {
    renderPeople({ items, rovingTabindex: true }, () => call);

    type('b');

    expect(activeId()).toBe('bea');
    expect(tabindexes('anna', 'bea')).toEqual(expected);
  });

  it('goes on with a multi-letter match across options objects', () => {
    renderPeople(undefined, () => ({ items, onMove: () => {} }));

    type('ev');

    expect(activeId()).toBe('eva');
  });

  it.each([
    { from: true, to: false, text: 'ém', focused: 'emma' },
    { from: false, to: true, text: 'év', focused: 'emile' },
  ])(
    'keeps the buffer as it is when foldDiacritics goes from $from to $to',
    ({ from, to, text, focused }) => {
      const calls = [{ foldDiacritics: from }, { foldDiacritics: to }];
      renderPeople({ items }, () => calls.shift());

      type(text);

      expect(activeId()).toBe(focused);
    },
  );

  it('goes back to the creation options on the next call without any', () => {
    const onMove = vi.fn();
    const calls = [{ onMove: () => {} }, undefined];
    renderPeople({ items, onMove }, () => calls.shift());

    type('ev');

    expect(activeId()).toBe('eva');
    expect(onMove).toHaveBeenCalledOnce();
  });

  it.each([undefined, {}])(
    'ignores a later change to the creation object when the call passes %o',
    (call) => {
      const creation = { items: '#anna, #bea' };
      renderPeople(creation, () => call);
      creation.items = '#anna, #ben';

      type('b');

      expect(activeId()).toBe('bea');
    },
  );
});
