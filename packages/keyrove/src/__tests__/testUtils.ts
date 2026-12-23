import { vi } from 'vitest';
import { KEYROVE_ATTR_ROOT } from '../attributes';

export const byId = (id: string) => document.getElementById(id)!;

export const activeId = () => document.activeElement?.id;

export const tabindexes = (...ids: string[]) =>
  Object.fromEntries(ids.map((id) => [id, byId(id).getAttribute('tabindex')]));

type Move<Action extends string> = {
  action: Action;
  from: Element | null;
  to: Element | null;
};

export const named = <Action extends string>(
  result: Move<Action> | null | undefined,
) =>
  result && {
    action: result.action,
    from: result.from?.id ?? null,
    to: result.to?.id ?? null,
  };

export const nestedRoot = (...children: Element[]) => {
  const root = document.createElement('div');
  root.setAttribute(KEYROVE_ATTR_ROOT, '');
  root.append(...children);

  return root;
};

export const resetTestState = () => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
};
