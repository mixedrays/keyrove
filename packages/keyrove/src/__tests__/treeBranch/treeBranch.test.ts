import { afterEach, describe, expect, it, vi } from 'vitest';
import { treeBranch } from '../../index';
import type { TreeBranchOptions, TreeBranchResult } from '../../index';
import { byId, named } from '../testUtils';

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

const config = {
  items: '[role="treeitem"]',
  skip: '[hidden] [role="treeitem"]',
  rovingTabindex: true,
};

const row = (id: string, attributes = '') =>
  `<div role="treeitem" id="${id}" tabindex="-1" ${attributes}>${id}</div>`;

/**
 * src (open)
 *   lib (closed)
 *     a.ts
 *   main.ts
 * docs (closed)
 *   guide.md
 * README
 */
const NESTED = `
  <ul role="tree" id="tree">
    <li role="none">
      ${row('src', 'aria-expanded="true"')}
      <ul role="group">
        <li role="none">
          ${row('lib', 'aria-expanded="false"')}
          <ul role="group" hidden>
            <li role="none">${row('a.ts')}</li>
          </ul>
        </li>
        <li role="none">${row('main.ts')}</li>
      </ul>
    </li>
    <li role="none">
      ${row('docs', 'aria-expanded="false"')}
      <ul role="group" hidden>
        <li role="none">${row('guide.md')}</li>
      </ul>
    </li>
    <li role="none">${row('README')}</li>
  </ul>
`;

const nestedToggle = (item: Element, open: boolean) => {
  item.setAttribute('aria-expanded', String(open));
  (item.nextElementSibling as HTMLElement).hidden = !open;
};

type Render = {
  html?: string;
  options?: Partial<TreeBranchOptions>;
  focus: string;
};

const render = ({ html = NESTED, options, focus }: Render) => {
  document.body.innerHTML = html;
  const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
  const onToggle = vi.fn(nestedToggle);
  const results: (TreeBranchResult | null)[] = [];

  tree.addEventListener('keydown', (e) => {
    results.push(treeBranch(e, { ...config, onToggle, ...options }));
  });

  byId(focus).setAttribute('tabindex', '0');
  byId(focus).focus();

  return { tree, onToggle, results };
};

const pressKey = (
  code: string,
  init: KeyboardEventInit = {},
  from = document.activeElement as Element,
) => {
  const event = new KeyboardEvent('keydown', {
    code,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  from.dispatchEvent(event);

  return event;
};

describe('treeBranch on a nested tree', () => {
  it('asks to open a closed folder on → and keeps focus on it', () => {
    const { onToggle, results } = render({ focus: 'lib' });

    const event = pressKey('ArrowRight');

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(byId('lib'), true);
    expect(named(results[0])).toEqual({
      action: 'expand',
      from: 'lib',
      to: null,
    });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('lib');
  });

  it('moves to the first child of an open folder on →', () => {
    const { onToggle, results } = render({ focus: 'src' });

    const event = pressKey('ArrowRight');

    expect(onToggle).not.toHaveBeenCalled();
    expect(named(results[0])).toEqual({
      action: 'child',
      from: 'src',
      to: 'lib',
    });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('lib');
  });

  it('asks to close an open folder on ← and keeps focus on it', () => {
    const { onToggle, results } = render({ focus: 'src' });

    const event = pressKey('ArrowLeft');

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(byId('src'), false);
    expect(named(results[0])).toEqual({
      action: 'collapse',
      from: 'src',
      to: null,
    });
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('src');
  });

  it('moves from a child row to its parent on ←', () => {
    const { onToggle, results } = render({ focus: 'main.ts' });

    pressKey('ArrowLeft');

    expect(onToggle).not.toHaveBeenCalled();
    expect(named(results[0])).toEqual({
      action: 'parent',
      from: 'main.ts',
      to: 'src',
    });
    expect(document.activeElement?.id).toBe('src');
  });

  it('moves from a treeitem nested in its parent to it on ←, closing nothing', () => {
    const { onToggle, results } = render({
      html: `
        <ul role="tree">
          <li role="treeitem" id="src" tabindex="-1" aria-expanded="true">
            <ul role="group">
              <li role="treeitem" id="main.ts" tabindex="-1"></li>
            </ul>
          </li>
        </ul>
      `,
      focus: 'main.ts',
    });

    pressKey('ArrowLeft');

    expect(named(results[0])).toEqual({
      action: 'parent',
      from: 'main.ts',
      to: 'src',
    });
    expect(document.activeElement?.id).toBe('src');
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('moves to the nearest parent, not an earlier row of the same depth', () => {
    render({ focus: 'lib' });

    pressKey('ArrowRight');
    pressKey('ArrowRight');
    expect(document.activeElement?.id).toBe('a.ts');

    pressKey('ArrowLeft');
    expect(document.activeElement?.id).toBe('lib');
  });

  it('enters a folder it just opened on the next →', () => {
    render({ focus: 'docs' });

    pressKey('ArrowRight');
    pressKey('ArrowRight');

    expect(document.activeElement?.id).toBe('guide.md');
  });

  it('leaves → on a file untouched', () => {
    const { onToggle, results } = render({ focus: 'main.ts' });

    const event = pressKey('ArrowRight');

    expect(results[0]).toBeNull();
    expect(event.defaultPrevented).toBe(false);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves ← on a closed top-level folder untouched', () => {
    const { onToggle, results } = render({ focus: 'docs' });

    const event = pressKey('ArrowLeft');

    expect(results[0]).toBeNull();
    expect(event.defaultPrevented).toBe(false);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves ← on a top-level file untouched', () => {
    const { results } = render({ focus: 'README' });

    const event = pressKey('ArrowLeft');

    expect(results[0]).toBeNull();
    expect(event.defaultPrevented).toBe(false);
  });

  it('leaves other keys, and arrows with a modifier, untouched', () => {
    const { onToggle, results } = render({ focus: 'lib' });

    const events = [
      pressKey('ArrowDown'),
      pressKey('Enter'),
      pressKey('ArrowRight', { shiftKey: true }),
      pressKey('ArrowLeft', { ctrlKey: true }),
    ];

    expect(results).toEqual([null, null, null, null]);
    expect(events.some((event) => event.defaultPrevented)).toBe(false);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves a press an earlier handler claimed alone', () => {
    const { tree, onToggle, results } = render({ focus: 'lib' });
    tree.addEventListener('keydown', (e) => e.preventDefault(), {
      capture: true,
    });

    pressKey('ArrowRight');

    expect(results[0]).toBeNull();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves a press mid-composition alone', () => {
    const { onToggle, results } = render({ focus: 'lib' });

    pressKey('ArrowRight', { isComposing: true });

    expect(results[0]).toBeNull();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves a branch closed when the native event is composing', () => {
    const { tree, onToggle } = render({ focus: 'lib' });
    const preventDefault = vi.fn();
    const result = treeBranch(
      {
        code: 'ArrowRight',
        target: byId('lib'),
        currentTarget: tree,
        nativeEvent: new KeyboardEvent('keydown', { isComposing: true }),
        preventDefault,
      },
      { ...config, onToggle },
    );

    expect(result).toBeNull();
    expect(preventDefault).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('leaves the arrows to a text field inside a row', () => {
    const { onToggle, results } = render({
      html: `<ul role="tree">
        <li role="none">
          <div role="treeitem" id="src" tabindex="-1" aria-expanded="false">
            <input id="rename" value="src" />
          </div>
        </li>
      </ul>`,
      focus: 'rename',
    });

    pressKey('ArrowRight');

    expect(results[0]).toBeNull();
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('returns null when no row holds focus', () => {
    const { tree, results } = render({ focus: 'lib' });
    (document.activeElement as HTMLElement).blur();

    pressKey('ArrowRight', {}, tree);

    expect(results[0]).toBeNull();
  });

  it('acts on the row around a focused control inside it', () => {
    const { onToggle } = render({
      html: `<ul role="tree">
        <li role="none">
          <div role="treeitem" id="src" tabindex="-1" aria-expanded="false">
            src <button id="menu">…</button>
          </div>
          <ul role="group" hidden><li role="none">${row('a.ts')}</li></ul>
        </li>
      </ul>`,
      focus: 'menu',
    });

    pressKey('ArrowRight');

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(byId('src'), true);
  });
});

describe('treeBranch and the roving tab stop', () => {
  it('carries the stop and fires onMove on a move to a child', () => {
    const onMove = vi.fn();
    render({ focus: 'src', options: { onMove } });

    pressKey('ArrowRight');

    expect(byId('src').getAttribute('tabindex')).toBe('-1');
    expect(byId('lib').getAttribute('tabindex')).toBe('0');
    expect(onMove).toHaveBeenCalledExactlyOnceWith({
      action: 'child',
      from: byId('src'),
      to: byId('lib'),
    });
  });

  it('carries the stop and fires onMove on a move to the parent', () => {
    const onMove = vi.fn();
    render({ focus: 'main.ts', options: { onMove } });

    pressKey('ArrowLeft');

    expect(byId('main.ts').getAttribute('tabindex')).toBe('-1');
    expect(byId('src').getAttribute('tabindex')).toBe('0');
    expect(onMove).toHaveBeenCalledExactlyOnceWith({
      action: 'parent',
      from: byId('main.ts'),
      to: byId('src'),
    });
  });

  it('fires no onMove for an expand or a collapse', () => {
    const onMove = vi.fn();
    render({ focus: 'src', options: { onMove } });

    pressKey('ArrowLeft');
    pressKey('ArrowRight');

    expect(onMove).not.toHaveBeenCalled();
  });
});

describe('treeBranch with skipped and disabled rows', () => {
  const FOLDER = (children: string) => `<ul role="tree">
    <li role="none">
      ${row('src', 'aria-expanded="true"')}
      <ul role="group">${children}</ul>
    </li>
    <li role="none">${row('README')}</li>
  </ul>`;

  it.each([
    ['skipped', 'data-draft'],
    ['disabled', 'disabled'],
  ])('passes over a %s first child', (_, attribute) => {
    render({
      html: FOLDER(`
        <li role="none">${row('draft', attribute)}</li>
        <li role="none">${row('main.ts')}</li>`),
      options: { skip: '[data-draft]' },
      focus: 'src',
    });

    pressKey('ArrowRight');

    expect(document.activeElement?.id).toBe('main.ts');
  });

  it('leaves → alone on an open folder with no navigable child', () => {
    const { results } = render({
      html: FOLDER(`<li role="none">${row('draft', 'data-draft')}</li>`),
      options: { skip: '[data-draft]' },
      focus: 'src',
    });

    const event = pressKey('ArrowRight');

    expect(results[0]).toBeNull();
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement?.id).toBe('src');
  });

  it('never picks a sibling after the folder as its child', () => {
    render({
      html: `<ul role="tree">
        <li role="none">
          ${row('src', 'aria-expanded="true"')}
          <ul role="group"></ul>
        </li>
        <li role="none">${row('README')}</li>
      </ul>`,
      focus: 'src',
    });

    pressKey('ArrowRight');

    expect(document.activeElement?.id).toBe('src');
  });

  it('counts depth by role="group" alone, not by other wrappers', () => {
    const { results } = render({
      html: `<ul role="tree">
        <li role="none">
          ${row('src', 'aria-expanded="true"')}
          <ul role="group"></ul>
        </li>
        <li role="none"><div>${row('README')}</div></li>
      </ul>`,
      focus: 'src',
    });

    pressKey('ArrowRight');

    expect(results[0]).toBeNull();
    expect(document.activeElement?.id).toBe('src');
  });

  it.each([
    ['skipped', 'data-draft'],
    ['disabled', 'disabled'],
  ])('passes over a %s parent to the nearest navigable ancestor', (_, attr) => {
    render({
      html: `<ul role="tree">
        <li role="none">
          ${row('src', 'aria-expanded="true"')}
          <ul role="group">
            <li role="none">${row('assets')}</li>
            <li role="none">
              ${row('lib', `aria-expanded="true" ${attr}`)}
              <ul role="group"><li role="none">${row('a.ts')}</li></ul>
            </li>
          </ul>
        </li>
      </ul>`,
      options: { skip: '[data-draft]' },
      focus: 'a.ts',
    });

    pressKey('ArrowLeft');

    expect(document.activeElement?.id).toBe('src');
  });
});

describe('treeBranch with rows that refuse focus', () => {
  // Inert or hidden in a browser: focusable by its attributes, yet it refuses.
  const refuse = (id: string) =>
    vi.spyOn(byId(id), 'focus').mockImplementation(() => {});

  const stops = () =>
    Array.from(document.querySelectorAll('[tabindex="0"]'), ({ id }) => id);

  it('passes over a child that refuses focus, putting its stop back', () => {
    const { results } = render({ focus: 'src' });
    refuse('lib');

    pressKey('ArrowRight');

    expect(document.activeElement?.id).toBe('main.ts');
    expect(named(results[0])).toEqual({
      action: 'child',
      from: 'src',
      to: 'main.ts',
    });
    expect(stops()).toEqual(['main.ts']);
  });

  it('passes over a parent that refuses focus, putting its stop back', () => {
    const { results } = render({
      html: NESTED.replace('hidden', ''),
      focus: 'a.ts',
    });
    refuse('lib');

    pressKey('ArrowLeft');

    expect(document.activeElement?.id).toBe('src');
    expect(named(results[0])).toEqual({
      action: 'parent',
      from: 'a.ts',
      to: 'src',
    });
    expect(stops()).toEqual(['src']);
  });

  it('claims the key and stays when every child refuses focus', () => {
    const { results } = render({ focus: 'src' });
    refuse('lib');
    refuse('main.ts');

    const event = pressKey('ArrowRight');

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('src');
    expect(named(results[0])).toEqual({
      action: 'child',
      from: 'src',
      to: null,
    });
    expect(stops()).toEqual(['src']);
  });
});

describe('treeBranch on a flat tree', () => {
  type Node = { id: string; level: number; folder?: boolean };

  const NODES: Node[] = [
    { id: 'src', level: 1, folder: true },
    { id: 'lib', level: 2, folder: true },
    { id: 'a.ts', level: 3 },
    { id: 'main.ts', level: 2 },
    { id: 'README', level: 1 },
  ];

  /** Renders only the rows whose ancestors are all open, as a React tree does. */
  const renderFlat = (open: Set<string>, focus: string) => {
    const tree = document.createElement('div');
    tree.setAttribute('role', 'tree');
    document.body.appendChild(tree);

    // Rows that stay are kept in place, as React keeps them, so focus stays.
    const draw = () => {
      const closedAt: number[] = [];
      let previous: Element | null = null;

      for (const { id, level, folder } of NODES) {
        while (closedAt.length && closedAt[closedAt.length - 1]! >= level)
          closedAt.pop();

        const existing = document.getElementById(id);

        if (closedAt.length) {
          existing?.remove();
          continue;
        }

        const element = existing ?? document.createElement('div');
        if (!existing) {
          element.id = id;
          element.setAttribute('role', 'treeitem');
          element.setAttribute('aria-level', String(level));
          element.setAttribute('tabindex', '-1');
          if (previous) previous.after(element);
          else tree.prepend(element);
        }
        if (folder) {
          element.setAttribute('aria-expanded', String(open.has(id)));
          if (!open.has(id)) closedAt.push(level);
        }

        previous = element;
      }
    };

    draw();

    const onToggle = vi.fn((item: Element, isOpen: boolean) => {
      if (isOpen) open.add(item.id);
      else open.delete(item.id);
      draw();
    });

    const results: (TreeBranchResult | null)[] = [];
    tree.addEventListener('keydown', (e) => {
      results.push(
        treeBranch(e, {
          items: '[role="treeitem"]',
          rovingTabindex: true,
          onToggle,
        }),
      );
    });

    byId(focus).setAttribute('tabindex', '0');
    byId(focus).focus();

    return { onToggle, results };
  };

  it('opens, enters, closes and goes up by aria-level', () => {
    const { onToggle, results } = renderFlat(new Set(['src']), 'src');

    pressKey('ArrowRight');
    expect(document.activeElement?.id).toBe('lib');

    pressKey('ArrowRight');
    expect(onToggle).toHaveBeenLastCalledWith(byId('lib'), true);
    expect(byId('a.ts')).not.toBeNull();

    pressKey('ArrowRight');
    expect(document.activeElement?.id).toBe('a.ts');

    pressKey('ArrowLeft');
    expect(document.activeElement?.id).toBe('lib');

    pressKey('ArrowLeft');
    expect(onToggle).toHaveBeenLastCalledWith(byId('lib'), false);
    expect(document.getElementById('a.ts')).toBeNull();

    pressKey('ArrowLeft');
    expect(document.activeElement?.id).toBe('src');

    expect(results.map((result) => result?.action)).toEqual([
      'child',
      'expand',
      'child',
      'parent',
      'collapse',
      'parent',
    ]);
  });

  it('goes up from a row after a closed sibling folder to the parent', () => {
    renderFlat(new Set(['src']), 'main.ts');

    pressKey('ArrowLeft');

    expect(document.activeElement?.id).toBe('src');
  });
});

describe('treeBranch overrides', () => {
  it('reads depth from `level` over the markup', () => {
    document.body.innerHTML = `<div role="tree">
      ${row('src', 'data-depth="1" aria-expanded="true"')}
      ${row('main.ts', 'data-depth="2"')}
    </div>`;
    const tree = document.querySelector<HTMLElement>('[role="tree"]')!;
    tree.addEventListener('keydown', (e) =>
      treeBranch(e, {
        ...config,
        onToggle: () => {},
        level: (item) => Number(item.getAttribute('data-depth')),
      }),
    );
    byId('main.ts').focus();

    pressKey('ArrowLeft');

    expect(document.activeElement?.id).toBe('src');
  });

  it('reads open and closed from `expanded` over aria-expanded', () => {
    const onToggle = vi.fn();
    const { results } = render({
      focus: 'main.ts',
      options: {
        onToggle,
        expanded: (item) => (item.id === 'main.ts' ? false : null),
      },
    });

    pressKey('ArrowRight');

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(byId('main.ts'), true);
    expect(results[0]?.action).toBe('expand');
  });

  it('treats a row `expanded` calls null as a leaf', () => {
    const { results } = render({
      focus: 'src',
      options: { expanded: () => null },
    });

    const event = pressKey('ArrowRight');

    expect(results[0]).toBeNull();
    expect(event.defaultPrevented).toBe(false);
  });
});

describe('treeBranch in right to left', () => {
  const rtl = () => `<div dir="rtl">${NESTED}</div>`;

  it('opens a closed folder on ←', () => {
    const { onToggle } = render({ html: rtl(), focus: 'lib' });

    pressKey('ArrowLeft');

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(byId('lib'), true);
  });

  it('closes an open folder on →', () => {
    const { onToggle } = render({ html: rtl(), focus: 'src' });

    pressKey('ArrowRight');

    expect(onToggle).toHaveBeenCalledExactlyOnceWith(byId('src'), false);
  });

  it('enters on ← and goes up on →', () => {
    render({ html: rtl(), focus: 'src' });

    pressKey('ArrowLeft');
    expect(document.activeElement?.id).toBe('lib');

    pressKey('ArrowRight');
    expect(document.activeElement?.id).toBe('src');
  });
});
