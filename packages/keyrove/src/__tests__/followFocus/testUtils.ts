import { KEYROVE_ATTR_ITEM, KEYROVE_ATTR_ROVING_TABINDEX } from '../../index';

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
