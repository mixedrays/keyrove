import {
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_ROOT,
  KEYROVE_ATTR_ROVING_TABINDEX,
} from '../../index';

type Spec = { tabindex?: string; roving?: boolean };

/** A roving item: `tabindex="-1"` unless the spec says otherwise. */
export const item = (
  id: string,
  { tabindex = '-1', roving = true }: Spec = {},
) => {
  const el = document.createElement('button');
  el.id = id;
  el.setAttribute(KEYROVE_ATTR_ITEM, 'true');
  if (roving) el.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, 'true');
  el.setAttribute('tabindex', tabindex);

  return el;
};

export const nestedRoot = (...children: Element[]) => {
  const root = document.createElement('div');
  root.setAttribute(KEYROVE_ATTR_ROOT, '');
  root.append(...children);

  return root;
};

export const byId = (id: string) => document.getElementById(id)!;

export const tabindexes = (...ids: string[]) =>
  Object.fromEntries(ids.map((id) => [id, byId(id).getAttribute('tabindex')]));
