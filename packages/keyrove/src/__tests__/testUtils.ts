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

type SlottedCase = [
  scopeName: 'root element' | 'shadow root',
  itemsName: 'the slotted items' | "each root's items",
  mode?: ShadowRootMode,
];

export const slottedCases: SlottedCase[] = [
  ['root element', 'the slotted items'],
  ['root element', "each root's items"],
  ['shadow root', 'the slotted items'],
  ['shadow root', "each root's items"],
];

/**
 * A component on a page that is a root itself: `a`, `b` and `c` are slotted into
 * the component's own root, and `p` is the page's one item.
 */
export const mountInPageRoot = (
  ...[scopeName, itemsName, mode = 'open']: SlottedCase
) => {
  document.body.innerHTML = `
    <div id="page" data-keyrove-root>
      <button id="p" tabindex="0">Back</button>
      <div id="host">
        <button id="a" tabindex="-1">Align</button>
        <button id="b" tabindex="0">Bold</button>
        <button id="c" tabindex="-1">Copy</button>
      </div>
    </div>`;
  const shadow = byId('host').attachShadow({ mode });
  shadow.innerHTML = '<div id="root" data-keyrove-root><slot></slot></div>';
  const root = shadow.getElementById('root')!;
  const slotted = () => shadow.querySelector('slot')!.assignedElements();
  const perRoot = (from: Element) =>
    from === byId('page') ? [byId('p')] : slotted();

  return {
    root,
    scope: scopeName === 'shadow root' ? shadow : root,
    options: {
      items: itemsName === 'the slotted items' ? slotted : perRoot,
      rovingTabindex: true,
    },
  };
};

export const resetTestState = () => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
};
