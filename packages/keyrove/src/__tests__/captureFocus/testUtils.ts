import { byId } from '../testUtils';
export const config = { items: 'button', rovingTabindex: true };

export const button = (id: string, tabindex = '-1') => {
  const element = document.createElement('button');
  element.id = id;
  element.setAttribute('tabindex', tabindex);

  return element;
};

export const render = (ids: string[], stop: string) => {
  const root = document.createElement('div');
  root.append(...ids.map((id) => button(id, id === stop ? '0' : '-1')));
  document.body.append(root);

  return root;
};

export const list = (ids: string[], focused: string) => {
  const root = render(ids, focused);
  byId(focused).focus();

  return root;
};

export const lists = () => {
  const from = list(['a', 'b', 'c'], 'b');
  const to = render(['x', 'y'], 'x');
  for (const root of [from, to]) root.setAttribute('data-keyrove-root', '');

  return { from, to };
};

export const outside = (id: string) =>
  document.body.appendChild(button(id, '0'));

export const activeId = () => document.activeElement?.id || null;

export const tabindexes = (root: Element) =>
  Object.fromEntries(
    Array.from(root.children, (child) => [
      child.id,
      child.getAttribute('tabindex'),
    ]),
  );
