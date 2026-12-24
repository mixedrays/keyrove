import { afterEach, describe, expect, it } from 'vitest';
import { keyRove, rove } from '../src/index';
import { activeId, byId, mount, press, tab, unmount } from './testUtils';

afterEach(unmount);

const mountPalette = () => {
  mount(`
    <style>.off { display: none } .unseen { visibility: hidden }</style>
    <div id="palette">
      <input id="search" aria-controls="commands">
      <ul id="commands" role="listbox">
        <li id="new" role="option">New file</li>
        <li id="open" role="option">Open file</li>
        <li id="save" role="option">Save file</li>
        <li id="find" role="option">Find in files</li>
      </ul>
    </div>
  `);
  const input = byId('search') as HTMLInputElement;
  const focusChanges: string[] = [];
  const currentId = () => input.getAttribute('aria-activedescendant');

  for (const type of ['focus', 'blur']) {
    input.addEventListener(type, () => focusChanges.push(type));
  }
  byId('palette').addEventListener('keydown', (e) =>
    keyRove(e, {
      items: '[role="option"]',
      fieldEdges: true,
      from: document.getElementById(currentId() ?? ''),
      focus: false,
      onMove: ({ to }) => input.setAttribute('aria-activedescendant', to.id),
    }),
  );
  input.focus();

  return { input, focusChanges, currentId };
};

describe('a current item while focus stays in a field', () => {
  it('moves the current item and leaves the caret, typing and Tab to the field', async () => {
    const { input, focusChanges, currentId } = mountPalette();
    await press('files{ArrowLeft}');

    await press('{ArrowDown}{ArrowDown}');

    expect(currentId()).toBe('open');
    expect(activeId()).toBe('search');
    expect(input.selectionStart).toBe(4);

    await press('X{ArrowUp}');

    expect(input.value).toBe('fileXs');
    expect(currentId()).toBe('new');
    expect(focusChanges).toEqual(['focus']);

    await tab();

    expect(activeId()).toBe('after');
  });

  it.each([
    [
      'the hidden attribute',
      (item: Element) => item.setAttribute('hidden', ''),
    ],
    ['display: none', (item: Element) => item.classList.add('off')],
    ['visibility: hidden', (item: Element) => item.classList.add('unseen')],
    ['inert', (item: Element) => item.setAttribute('inert', '')],
  ])('passes over items with %s, as focus would', async (_, hide) => {
    const { currentId } = mountPalette();
    hide(byId('new'));
    hide(byId('save'));

    await press('{ArrowDown}');
    expect(currentId()).toBe('open');
    await press('{ArrowDown}');
    expect(currentId()).toBe('find');
  });

  it('passes over items inside an inert shadow host', () => {
    mount('<div id="host" inert></div>');
    const shadow = byId('host').attachShadow({ mode: 'open' });
    shadow.innerHTML = '<button data-keyrove-item>Open</button>';

    const options = { focus: false };
    expect(rove(shadow, 'home', options)?.to).toBeNull();

    byId('host').inert = false;
    expect(rove(shadow, 'home', options)?.to).toBe(
      shadow.querySelector('button'),
    );
  });

  it('finds the first item left by a filter', () => {
    mountPalette();
    byId('new').hidden = true;

    const move = rove(byId('commands'), 'home', {
      items: '[role="option"]',
      focus: false,
    });

    expect(move?.to).toBe(byId('open'));
    expect(activeId()).toBe('search');
  });
});
