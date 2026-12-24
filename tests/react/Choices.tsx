import { useLayoutEffect, useRef, useState } from 'react';
import {
  createTypeahead,
  followFocus,
  initRovingTabindex,
  keyRove,
} from '@mixedrays/keyrove';

type Item = { id: string; label: string };

const config = { items: 'button', rovingTabindex: true };

export const Choices = ({ items }: { items: Item[] }) => {
  const list = useRef<HTMLDivElement>(null);
  const [typeahead] = useState(() => createTypeahead());

  useLayoutEffect(() => {
    initRovingTabindex(list.current, config);
  }, [items]);

  return (
    <div
      ref={list}
      onKeyDown={(e) => keyRove(e, config) || typeahead(e, config)}
      onFocus={(e) => followFocus(e, config)}
    >
      {items.map((item) => (
        <button key={item.id} tabIndex={-1}>
          {item.label}
        </button>
      ))}
    </div>
  );
};
