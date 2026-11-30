import { afterEach, describe, expect, it } from 'vitest';
import { initRovingTabindex, keyRove, treeBranch } from '../src/index';
import {
  activeId,
  byId,
  mount,
  press,
  shiftTab,
  tab,
  unmount,
} from './testUtils';

afterEach(unmount);

const config = {
  items: '[role="treeitem"]',
  skip: '[hidden] [role="treeitem"]',
  rovingTabindex: true,
};

const TREE = `
  <ul id="tree" role="tree" aria-label="Files">
    <li role="none">
      <div id="src" role="treeitem" aria-expanded="false">src</div>
      <ul role="group" hidden>
        <li role="none"><div id="main" role="treeitem">main.ts</div></li>
      </ul>
    </li>
    <li role="none"><div id="readme" role="treeitem">README.md</div></li>
  </ul>
`;

const setup = () => {
  mount(TREE);
  const tree = byId('tree');
  initRovingTabindex(tree, config);
  tree.addEventListener(
    'keydown',
    (e) =>
      keyRove(e, config) ||
      treeBranch(e, {
        ...config,
        onToggle: (item, open) => {
          item.setAttribute('aria-expanded', String(open));
          (item.nextElementSibling as HTMLElement).hidden = !open;
        },
      }),
  );
  byId('before').focus();
};

describe('treeBranch in a real browser', () => {
  it('opens a folder, enters it, and Tab comes back to the child', async () => {
    setup();
    await tab();
    expect(activeId()).toBe('src');

    await press('{ArrowRight}{ArrowRight}');
    expect(activeId()).toBe('main');

    await tab();
    expect(activeId()).toBe('after');
    await shiftTab();
    expect(activeId()).toBe('main');
  });

  it('goes up to the parent, and Shift+Tab comes back to it', async () => {
    setup();
    await tab();
    await press('{ArrowRight}{ArrowRight}{ArrowLeft}');
    expect(activeId()).toBe('src');

    await shiftTab();
    expect(activeId()).toBe('before');
    await tab();
    expect(activeId()).toBe('src');
  });
});
