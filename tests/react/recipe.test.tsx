import { act, useState } from 'react';
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Choices } from './Choices';
import { render, unmount } from './testUtils';

afterEach(unmount);

type Item = { id: string; label: string };

const inbox = { id: 'inbox', label: 'Inbox' };
const drafts = { id: 'drafts', label: 'Drafts' };
const deleted = { id: 'deleted', label: 'Deleted' };
const sent = { id: 'sent', label: 'Sent' };

let setItems: (items: Item[]) => void;

const StatefulChoices = ({ initial }: { initial: Item[] }) => {
  const [items, set] = useState(initial);
  setItems = set;

  return <Choices items={items} />;
};

const items = () => [
  ...document.querySelectorAll<HTMLButtonElement>('button:not(#before)'),
];

const stops = () =>
  items()
    .filter((item) => item.tabIndex === 0)
    .map((item) => item.textContent);

const focused = () => document.activeElement?.textContent;

const tabIn = async () => {
  document.getElementById('before')!.focus();
  await userEvent.keyboard('{Tab}');
};

it('enters at the first item on Tab and moves with the arrow keys', async () => {
  render(<Choices items={[inbox, drafts, deleted, sent]} />);
  await tabIn();
  expect(focused()).toBe('Inbox');

  await userEvent.keyboard('{ArrowDown}');
  expect(focused()).toBe('Drafts');
  expect(stops()).toEqual(['Drafts']);
});

it.each([
  ['ArrowDown', 'ArrowDown'],
  ['KeyD', 'd'],
])('leaves %s to the input method mid-composition', async (code, key) => {
  render(<Choices items={[inbox, drafts]} />);
  await tabIn();

  const event = new KeyboardEvent('keydown', {
    code,
    key,
    bubbles: true,
    cancelable: true,
    isComposing: true,
  });
  items()[0].dispatchEvent(event);

  expect(event.defaultPrevented).toBe(false);
  expect(focused()).toBe('Inbox');
  expect(stops()).toEqual(['Inbox']);
});

it('matches typeahead across characters', async () => {
  render(<Choices items={[inbox, drafts, deleted, sent]} />);
  await tabIn();
  await userEvent.keyboard('del');

  expect(focused()).toBe('Deleted');
  expect(stops()).toEqual(['Deleted']);
});

it('keeps the stop on its item when a row is inserted at the top', async () => {
  render(<StatefulChoices initial={[inbox, drafts, deleted]} />);
  await userEvent.click(items()[2]);
  act(() => setItems([sent, inbox, drafts, deleted]));

  expect(stops()).toEqual(['Deleted']);
});

it('repairs a removed stop before the next Tab', async () => {
  render(<StatefulChoices initial={[inbox, drafts, deleted, sent]} />);
  await tabIn();
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  expect(stops()).toEqual(['Deleted']);

  document.getElementById('before')!.focus();
  act(() => setItems([inbox, drafts, sent]));
  expect(stops()).toEqual(['Inbox']);

  await userEvent.keyboard('{Tab}');
  expect(focused()).toBe('Inbox');
});
