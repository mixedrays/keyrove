import { act, useState, type KeyboardEventHandler } from 'react';
import { createTypeahead, keyRove, type AnyMove } from '@mixedrays/keyrove';
import { afterEach, expect, expectTypeOf, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render, unmount } from './testUtils';

afterEach(unmount);

type Props = { onMove: (move: AnyMove) => void };

let setOnMove: (onMove: Props['onMove']) => void;

const Fruit = ({ initial }: { initial: Props['onMove'] }) => {
  const [{ onMove }, set] = useState<Props>({ onMove: initial });
  setOnMove = (next) => set({ onMove: next });

  const config = { items: 'button', onMove };
  const [typeahead] = useState(() => createTypeahead());

  return (
    <div onKeyDown={(e) => keyRove(e, config) || typeahead(e, config)}>
      <button>Apple</button>
      <button>Banana</button>
      <button>Blueberry</button>
    </div>
  );
};

const focused = () => document.activeElement?.textContent;

const focusApple = () =>
  document.querySelector<HTMLElement>('button:not(#before)')!.focus();

it('calls the onMove of the latest render', async () => {
  const first = vi.fn();
  const second = vi.fn();
  render(<Fruit initial={first} />);
  focusApple();
  act(() => setOnMove(second));

  await userEvent.keyboard('b');

  expect(focused()).toBe('Banana');
  expect(second).toHaveBeenCalledOnce();
  expect(first).not.toHaveBeenCalled();
});

it('keeps the typed prefix through a re-render between two letters', async () => {
  render(<Fruit initial={() => act(() => setOnMove(() => {}))} />);
  focusApple();

  await userEvent.keyboard('bl');

  expect(focused()).toBe('Blueberry');
});

it('fits onKeyDown as it is', () => {
  expectTypeOf<ReturnType<typeof createTypeahead>>().toExtend<
    KeyboardEventHandler<HTMLElement>
  >();
});
