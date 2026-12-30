import { afterEach, describe, expect, it } from 'vitest';
import { captureFocus, keyRove } from '../src/index';
import type { MoveResult } from '../src/index';
import { activeId, byId, mount, named, press, unmount } from './testUtils';

afterEach(unmount);

const config = { items: 'button', rovingTabindex: true };

const LIST = `
  <div id="list" data-keyrove-root>
    <button id="a" tabindex="0">A</button>
    <button id="b" tabindex="-1">B</button>
  </div>
`;

// A form exposes its controls as properties, and a document its named elements.
describe.each([
  ['a form', '<form name="host"></form>'],
  ['a cross-origin frame', '<iframe name="host" sandbox srcdoc=""></iframe>'],
])('on a page with %s named "host"', (_, element) => {
  it('keyRove moves focus', async () => {
    mount(element + LIST);
    const results: (MoveResult | null)[] = [];
    byId('list').addEventListener('keydown', (e) =>
      results.push(keyRove(e, config)),
    );
    byId('a').focus();

    await press('{ArrowDown}');

    expect(results.map(named)).toEqual([
      { action: 'next', from: 'a', to: 'b' },
    ]);
  });

  it('captureFocus follows an item out of its list', () => {
    mount(`${element}${LIST}<div id="other" data-keyrove-root></div>`);
    byId('a').focus();

    const restore = captureFocus(byId('list'), config);
    byId('other').append(byId('a'));

    expect(restore()).toBe(byId('a'));
    expect(activeId()).toBe('a');
  });
});

it('captureFocus restores into a new render of a form with a control named "host"', () => {
  const form = `<form><input name="host" />${LIST}</form>`;
  mount(`<div id="app">${form}</div>`);
  byId('a').focus();

  const restore = captureFocus(byId('list'), config);
  byId('app').innerHTML = form;

  expect(restore()).toBe(byId('a'));
  expect(activeId()).toBe('a');
});
