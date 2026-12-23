import { act, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { captureFocus } from '@mixedrays/keyrove';
import { render, unmount } from './testUtils';

afterEach(unmount);

const config = { items: 'button', rovingTabindex: true };

let remove: (id: string) => void;

const Rows = () => {
  const list = useRef<HTMLDivElement>(null);
  const [ids, setIds] = useState(['inbox', 'drafts', 'sent']);

  remove = (removed) => {
    const restore = captureFocus(list.current, config);
    flushSync(() => setIds((all) => all.filter((id) => id !== removed)));
    restore();
  };

  return (
    <div ref={list}>
      {ids.map((id) => (
        <button key={id} id={id} tabIndex={-1}>
          {id}
        </button>
      ))}
    </div>
  );
};

it('focuses the neighbour of a removed row after flushSync', async () => {
  render(<Rows />);
  await userEvent.click(document.getElementById('drafts')!);

  act(() => remove('drafts'));

  expect(document.getElementById('drafts')).toBeNull();
  expect(document.activeElement?.id).toBe('sent');
  expect(document.getElementById('sent')!.tabIndex).toBe(0);
});
