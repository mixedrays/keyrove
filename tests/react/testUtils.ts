import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

let mounted: { root: Root; container: HTMLElement }[] = [];

/** Renders after a `#before` button, so Tab has somewhere to come from. */
export const render = (node: ReactNode) => {
  const container = document.createElement('div');
  container.innerHTML = '<button id="before">before</button>';
  document.body.append(container);
  const root = createRoot(container.appendChild(document.createElement('div')));
  act(() => root.render(node));
  mounted.push({ root, container });

  return container;
};

export const unmount = () => {
  for (const { root, container } of mounted) {
    act(() => root.unmount());
    container.remove();
  }
  mounted = [];
};
