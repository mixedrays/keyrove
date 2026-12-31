import { describe, it, expect, vi } from 'vitest';
import { buildBindings, findBinding } from '../../bindings';
import { matchesCombo } from '../../utils/matchesCombo';
import type { BuildBindingsArgs } from '../../bindings';
import type { FocusKey, Layout } from '../../internalTypes';
import type { BoundaryAction, KeyRoveEvent, StrideAction } from '../../types';

const LIST: Layout = {
  kind: 'list',
  cols: 1,
  orientation: 'vertical',
  loop: false,
};
const GRID: Layout = {
  kind: 'grid',
  cols: 3,
  orientation: 'horizontal',
  loop: false,
};

const BOTH: Layout = { ...LIST, orientation: 'both' };

type Explicit = Partial<Record<StrideAction | BoundaryAction, string>>;

// The root's `*-key` attributes as a plain object, looked up per move the way
// `keyRove` reads them off the root.
const lookup =
  (explicit: Explicit) => (intent: StrideAction | BoundaryAction) =>
    explicit[intent];

type BuildOverrides = Partial<Omit<BuildBindingsArgs, 'explicit' | 'rtl'>> & {
  explicit?: Explicit;
  rtl?: boolean;
};

const build = ({
  explicit = {},
  rtl = false,
  ...overrides
}: BuildOverrides = {}) =>
  buildBindings({
    explicit: lookup(explicit),
    layout: LIST,
    rtl: () => rtl,
    ...overrides,
  });

const combos = (bindings: ReturnType<typeof build>) =>
  bindings.map(({ combo }) => combo);

const intents = (bindings: ReturnType<typeof build>) =>
  bindings.map(({ intent }) => intent);

describe('buildBindings', () => {
  describe('default tables (the documented keys tables)', () => {
    const LIST_ENDS = [
      { combo: 'Home', intent: 'home' },
      { combo: 'End', intent: 'end' },
    ];
    const GRID_ROWS = [
      { combo: 'ArrowUp', intent: 'prevRow' },
      { combo: 'ArrowDown', intent: 'nextRow' },
      { combo: 'Home', intent: 'homeRow' },
      { combo: 'End', intent: 'endRow' },
      { combo: 'ctrl+Home', intent: 'home' },
      { combo: 'ctrl+End', intent: 'end' },
    ];
    const HORIZONTAL: Layout = { ...LIST, orientation: 'horizontal' };

    it.each([
      ['a vertical list', LIST, false, 'ArrowUp', 'ArrowDown', LIST_ENDS],
      [
        'a horizontal list, LTR',
        HORIZONTAL,
        false,
        'ArrowLeft',
        'ArrowRight',
        LIST_ENDS,
      ],
      [
        'a horizontal list, RTL — the inline arrows flip',
        HORIZONTAL,
        true,
        'ArrowRight',
        'ArrowLeft',
        LIST_ENDS,
      ],
      [
        'a list in both orientations, LTR — the block arrow first',
        BOTH,
        false,
        'ArrowUp, ArrowLeft',
        'ArrowDown, ArrowRight',
        LIST_ENDS,
      ],
      [
        'a list in both orientations, RTL — only the inline arrows flip',
        BOTH,
        true,
        'ArrowUp, ArrowRight',
        'ArrowDown, ArrowLeft',
        LIST_ENDS,
      ],
      ['a grid, LTR', GRID, false, 'ArrowLeft', 'ArrowRight', GRID_ROWS],
      [
        'a grid, RTL — the cell arrows flip, the row arrows do not',
        GRID,
        true,
        'ArrowRight',
        'ArrowLeft',
        GRID_ROWS,
      ],
    ])('binds %s', (_, layout, rtl, prev, next, rows) => {
      expect(build({ layout, rtl })).toEqual([
        { combo: prev, intent: 'prev' },
        { combo: next, intent: 'next' },
        ...rows,
        { combo: 'PageUp', intent: 'pageUp' },
        { combo: 'PageDown', intent: 'pageDown' },
      ]);
    });
  });

  describe('precedence', () => {
    it('puts explicit bindings ahead of every default', () => {
      const bindings = build({ explicit: { next: 'KeyJ' } });

      expect(bindings[0]).toEqual({
        combo: 'KeyJ',
        intent: 'next',
      });
      // the replaced default is gone — ArrowDown is no longer in the table
      expect(combos(bindings)).not.toContain('ArrowDown');
      // the unbound side keeps its default
      expect(bindings).toContainEqual({
        combo: 'ArrowUp',
        intent: 'prev',
      });
    });

    it('lets an explicit binding claim a key a default also names', () => {
      const bindings = build({ explicit: { next: 'ArrowUp' } });

      // first match wins, so the explicit next takes ArrowUp over the
      // default prev that follows it
      expect(bindings.find(({ combo }) => combo === 'ArrowUp')).toEqual({
        combo: 'ArrowUp',
        intent: 'next',
      });
    });
  });

  describe('rebinding every move', () => {
    it('rebinds Home, End and the page keys on a list', () => {
      const bindings = build({
        explicit: {
          home: 'KeyG',
          end: 'shift+KeyG',
          pageUp: 'ctrl+KeyU',
          pageDown: 'ctrl+KeyD',
        },
      });

      expect(bindings).toEqual([
        { combo: 'KeyG', intent: 'home' },
        { combo: 'shift+KeyG', intent: 'end' },
        { combo: 'ctrl+KeyU', intent: 'pageUp' },
        { combo: 'ctrl+KeyD', intent: 'pageDown' },
        { combo: 'ArrowUp', intent: 'prev' },
        { combo: 'ArrowDown', intent: 'next' },
      ]);
    });
  });

  describe('layout', () => {
    it('reads direction only when an unbound horizontal default could flip', () => {
      const rtl = vi.fn(() => true);

      buildBindings({ explicit: lookup({}), layout: LIST, rtl });
      buildBindings({
        explicit: lookup({ next: 'KeyL', prev: 'KeyH' }),
        layout: GRID,
        rtl,
      });
      expect(rtl).not.toHaveBeenCalled();

      buildBindings({ explicit: lookup({ next: 'KeyL' }), layout: GRID, rtl });
      expect(rtl).toHaveBeenCalledTimes(1);
    });

    it('reads direction for a list in both orientations only while next or prev is unbound', () => {
      const rtl = vi.fn(() => true);

      buildBindings({
        explicit: lookup({ next: 'KeyJ', prev: 'KeyK' }),
        layout: BOTH,
        rtl,
      });
      expect(rtl).not.toHaveBeenCalled();

      buildBindings({ explicit: lookup({ prev: 'KeyK' }), layout: BOTH, rtl });
      expect(rtl).toHaveBeenCalledTimes(1);
    });

    it('looks up only the moves the layout has, and the boundary moves', () => {
      const explicit = vi.fn(lookup({}));

      buildBindings({ explicit, layout: LIST, rtl: () => false });

      expect(explicit.mock.calls.map(([intent]) => intent).sort()).toEqual(
        [
          'end',
          'enter',
          'exit',
          'home',
          'next',
          'pageDown',
          'pageUp',
          'prev',
        ].sort(),
      );
    });
  });

  describe('boundary moves', () => {
    it('leaves exit and enter out of the table unless a root binds them', () => {
      expect(intents(build())).not.toContain('exit');
      expect(intents(build())).not.toContain('enter');
    });

    it('puts bound exit and enter among the explicit bindings, ahead of the defaults', () => {
      const bindings = build({
        explicit: { next: 'KeyJ', exit: 'Escape', enter: 'Enter, ArrowRight' },
      });

      expect(bindings.slice(0, 3)).toEqual([
        { combo: 'KeyJ', intent: 'next' },
        { combo: 'Escape', intent: 'exit' },
        { combo: 'Enter, ArrowRight', intent: 'enter' },
      ]);
    });
  });

  describe('extend', () => {
    it('adds Shift to every default of a vertical list, and Ctrl+Shift to its ends', () => {
      expect(combos(build({ extend: true }))).toEqual([
        'ArrowUp, shift+ArrowUp',
        'ArrowDown, shift+ArrowDown',
        'Home, shift+Home, shift+ctrl+Home',
        'End, shift+End, shift+ctrl+End',
        'PageUp, shift+PageUp',
        'PageDown, shift+PageDown',
      ]);
    });

    it('adds Shift to the flipped arrows of a horizontal list, RTL', () => {
      expect(
        combos(
          build({
            extend: true,
            layout: { ...LIST, orientation: 'horizontal' },
            rtl: true,
          }),
        ).slice(0, 2),
      ).toEqual(['ArrowRight, shift+ArrowRight', 'ArrowLeft, shift+ArrowLeft']);
    });

    it('adds Shift to all four arrows of a list in both orientations', () => {
      expect(combos(build({ extend: true, layout: BOTH })).slice(0, 2)).toEqual(
        [
          'ArrowUp, ArrowLeft, shift+ArrowUp, shift+ArrowLeft',
          'ArrowDown, ArrowRight, shift+ArrowDown, shift+ArrowRight',
        ],
      );
    });

    it('adds Shift to every default of a grid', () => {
      expect(combos(build({ extend: true, layout: GRID }))).toEqual([
        'ArrowLeft, shift+ArrowLeft',
        'ArrowRight, shift+ArrowRight',
        'ArrowUp, shift+ArrowUp',
        'ArrowDown, shift+ArrowDown',
        'Home, shift+Home',
        'End, shift+End',
        'ctrl+Home, shift+ctrl+Home',
        'ctrl+End, shift+ctrl+End',
        'PageUp, shift+PageUp',
        'PageDown, shift+PageDown',
      ]);
    });

    it('leaves explicit bindings literal', () => {
      expect(
        build({ extend: true, explicit: { next: 'KeyJ', exit: 'Escape' } })
          .filter(({ intent }) => intent === 'next' || intent === 'exit')
          .map(({ combo }) => combo),
      ).toEqual(['KeyJ', 'Escape']);
    });
  });
});

describe('findBinding', () => {
  const press = (
    code: string,
    modifiers: Pick<KeyRoveEvent, 'ctrlKey' | 'altKey' | 'shiftKey'> = {},
  ): KeyRoveEvent => ({
    code,
    target: null,
    currentTarget: null,
    preventDefault: () => {},
    ...modifiers,
  });

  type FindOverrides = {
    explicit?: Explicit;
    focus?: FocusKey[];
    layout?: Layout;
    rtl?: boolean;
    extend?: boolean;
  };

  const find = (
    e: KeyRoveEvent,
    {
      explicit = {},
      focus = [],
      layout = LIST,
      rtl = false,
      extend,
    }: FindOverrides = {},
  ) => {
    const readLayout = vi.fn(() => layout);
    const config = {
      explicit: lookup(explicit),
      get layout() {
        return readLayout();
      },
      rtl: () => rtl,
      extend,
    };
    const binding = findBinding(e, config, focus);

    return { binding, readLayout };
  };

  it('leaves the layout unread for a press no move could claim', () => {
    const { binding, readLayout } = find(press('KeyQ'));

    expect(binding).toBeUndefined();
    expect(readLayout).not.toHaveBeenCalled();
  });

  it('resolves a focus key without the layout', () => {
    const target = document.createElement('button');
    const { binding, readLayout } = find(press('KeyF', { altKey: true }), {
      focus: [{ combo: 'alt+KeyF', target }],
    });

    expect(binding).toEqual({
      combo: 'alt+KeyF',
      intent: 'focus',
      target,
    });
    expect(readLayout).not.toHaveBeenCalled();
  });

  it.each([
    ['ArrowUp', {}],
    ['ArrowDown', {}],
    ['ArrowLeft', {}],
    ['ArrowRight', {}],
    ['Home', {}],
    ['End', {}],
    ['Home', { ctrlKey: true }],
    ['End', { ctrlKey: true }],
    ['PageUp', {}],
    ['PageDown', {}],
  ] as const)(
    'reads the layout for %s %o, a default key in some layout',
    (code, modifiers) => {
      const { readLayout } = find(press(code, modifiers));

      expect(readLayout).toHaveBeenCalledOnce();
    },
  );

  it('reads the layout for a key bound to a move the layout may lack', () => {
    const explicit = { nextRow: 'KeyJ' };

    const inList = find(press('KeyJ'), { explicit });
    expect(inList.readLayout).toHaveBeenCalledOnce();
    expect(inList.binding).toBeUndefined();

    const inGrid = find(press('KeyJ'), { explicit, layout: GRID });
    expect(inGrid.binding?.intent).toBe('nextRow');
  });

  it('reads the layout for a bound boundary move', () => {
    const { binding, readLayout } = find(press('Escape'), {
      explicit: { exit: 'Escape' },
    });

    expect(binding?.intent).toBe('exit');
    expect(readLayout).toHaveBeenCalledOnce();
  });

  it('resolves every press as the first match of the full table', () => {
    const setups: FindOverrides[] = [
      {},
      { layout: GRID },
      { layout: { ...LIST, orientation: 'horizontal' }, rtl: true },
      { layout: BOTH },
      { layout: BOTH, rtl: true },
      { layout: BOTH, explicit: { next: 'none', prev: 'KeyK' }, rtl: true },
      { explicit: { next: 'KeyJ', prev: 'none', nextRow: 'KeyN' } },
      { explicit: { home: 'ctrl+Home', exit: 'Escape' }, layout: GRID },
    ];
    const presses = [
      press('KeyQ'),
      press('KeyJ'),
      press('KeyN'),
      press('Escape'),
      press('KeyF', { altKey: true }),
      press('ArrowUp'),
      press('ArrowDown'),
      press('ArrowLeft'),
      press('ArrowRight'),
      press('ArrowDown', { shiftKey: true }),
      press('Home'),
      press('Home', { ctrlKey: true }),
      press('End', { ctrlKey: true }),
      press('PageDown'),
    ];

    for (const setup of setups) {
      const { explicit = {}, layout = LIST, rtl = false } = setup;
      const table = buildBindings({
        explicit: lookup(explicit),
        layout,
        rtl: () => rtl,
      });

      for (const e of presses) {
        expect(find(e, setup).binding).toEqual(
          table.find(({ combo }) => matchesCombo(e, combo)),
        );
      }
    }
  });

  it('answers a focus key ahead of every explicit binding and default', () => {
    const target = document.createElement('button');
    const setup = {
      explicit: { next: 'KeyJ' },
      focus: [{ combo: 'KeyJ, Home', target }],
    };

    for (const e of [press('KeyJ'), press('Home')]) {
      expect(find(e, setup).binding).toEqual({
        combo: 'KeyJ, Home',
        intent: 'focus',
        target,
      });
    }
  });

  it('reads no layout for a focus key on a default key', () => {
    const target = document.createElement('button');
    const { readLayout } = find(press('Home'), {
      focus: [{ combo: 'Home', target }],
    });

    expect(readLayout).not.toHaveBeenCalled();
  });

  it.each(['', '  ', ' , ', 'none', ' NONE '])(
    'never matches a focus key with the combo "%s"',
    (combo) => {
      const focus = [{ combo, target: document.createElement('button') }];

      expect(find(press(''), { focus }).binding).toBeUndefined();
      expect(find(press('KeyQ'), { focus }).binding).toBeUndefined();
      expect(find(press('ArrowDown'), { focus }).binding?.intent).toBe('next');
    },
  );

  describe('unbinding with none', () => {
    const pressesFor = (combo: string) =>
      combo.split(',').map((entry) => {
        const modifiers = entry.trim().split('+');
        const code = modifiers.pop()!;

        return press(code, {
          ctrlKey: modifiers.includes('ctrl'),
          shiftKey: modifiers.includes('shift'),
        });
      });

    it.each([
      ['a list', LIST, false],
      ['a list in both orientations', BOTH, false],
      ['a grid', GRID, false],
      ['an extending list', LIST, true],
      ['an extending grid', GRID, true],
    ])(
      'frees each move of %s bound to none, and no other',
      (_, layout, extend) => {
        const table = build({ layout, extend });

        for (const { intent: unbound } of table) {
          const explicit = { [unbound]: 'none' };

          for (const { combo, intent } of table) {
            for (const e of pressesFor(combo)) {
              const { binding } = find(e, { layout, extend, explicit });

              expect(binding?.intent).toBe(
                intent === unbound ? undefined : intent,
              );
            }
          }
        }
      },
    );

    it('reads the value trimmed and in any case', () => {
      const explicit = { pageDown: ' NONE ', pageUp: 'None' };

      expect(find(press('PageUp'), { explicit }).binding).toBeUndefined();
      expect(find(press('PageDown'), { explicit }).binding).toBeUndefined();
    });
  });
});
