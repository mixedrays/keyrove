import { act, version, type FocusEvent } from 'react';
import { version as domVersion } from 'react-dom';
import { afterEach, expect, inject, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { followFocus } from '@mixedrays/keyrove';
import { render, unmount } from './testUtils';

afterEach(unmount);

const config = { items: 'button', rovingTabindex: true };

const TABS = { ...config, preferred: '[aria-selected="true"]' };

const Tabs = () => {
  const follow = (e: FocusEvent) => followFocus(e, TABS);

  return (
    <div role="tablist" onFocus={follow} onBlur={follow}>
      <button id="a" role="tab" tabIndex={-1}>
        A
      </button>
      <button id="b" role="tab" aria-selected tabIndex={0}>
        B
      </button>
      <button id="c" role="tab" tabIndex={-1}>
        C
      </button>
    </div>
  );
};

type FocusProp = 'onFocus' | 'onFocusCapture';

const Rows = ({ focusProp }: { focusProp: FocusProp }) => {
  const handler = (e: FocusEvent) => followFocus(e, config);

  return (
    <div {...{ [focusProp]: handler }}>
      <button id="a" tabIndex={0}>
        A
      </button>
      <button id="b" tabIndex={-1}>
        B
        <span id="inner" tabIndex={-1}>
          inner
        </span>
      </button>
      <button id="c" tabIndex={-1}>
        C
      </button>
    </div>
  );
};

const byId = (id: string) => document.getElementById(id)!;

const tabindexes = () =>
  ['a', 'b', 'c'].map((id) => byId(id).getAttribute('tabindex'));

it('runs on the React major its project names', () => {
  expect([version, domVersion].map((v) => v.split('.')[0])).toEqual([
    inject('reactMajor'),
    inject('reactMajor'),
  ]);
});

for (const focusProp of ['onFocus', 'onFocusCapture'] satisfies FocusProp[]) {
  it(`moves the stop to a clicked row with ${focusProp}`, async () => {
    render(<Rows focusProp={focusProp} />);
    await userEvent.click(byId('c'));

    expect(document.activeElement).toBe(byId('c'));
    expect(tabindexes()).toEqual(['-1', '-1', '0']);
  });

  it(`moves the stop to the row around a focused inner control with ${focusProp}`, () => {
    render(<Rows focusProp={focusProp} />);
    act(() => byId('inner').focus());

    expect(tabindexes()).toEqual(['-1', '0', '-1']);
  });
}

it('returns the stop to the preferred item with onBlur', async () => {
  render(<Tabs />);
  await userEvent.click(byId('c'));
  expect(tabindexes()).toEqual(['-1', '-1', '0']);

  await userEvent.click(byId('before'));

  expect(tabindexes()).toEqual(['-1', '0', '-1']);
});
