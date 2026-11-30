import { describe, expect, it, afterEach } from 'vitest';
import {
  initRovingTabindex,
  keyRove,
  rove,
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_PREFERRED,
  KEYROVE_ATTR_ROOT,
  KEYROVE_ATTR_ROVING_TABINDEX,
  KEYROVE_ATTR_SKIP,
} from '../../index';

afterEach(() => {
  document.body.innerHTML = '';
});

type Spec = { tabindex?: string | null; roving?: boolean };

/** A roving item: `tabindex="-1"` unless the spec says otherwise. */
const item = (id: string, { tabindex = '-1', roving = true }: Spec = {}) => {
  const el = document.createElement('button');
  el.id = id;
  el.setAttribute(KEYROVE_ATTR_ITEM, 'true');
  if (roving) el.setAttribute(KEYROVE_ATTR_ROVING_TABINDEX, 'true');
  if (tabindex !== null) el.setAttribute('tabindex', tabindex);

  return el;
};

const unavailable = <T extends Element>(element: T) => {
  element.setAttribute('aria-disabled', 'true');

  return element;
};

const eligible = ':not([aria-disabled="true"])';

const group = (...children: Element[]) => {
  const root = document.createElement('div');
  root.append(...children);
  document.body.appendChild(root);

  return root;
};

const nestedRoot = (...children: Element[]) => {
  const root = document.createElement('div');
  root.setAttribute(KEYROVE_ATTR_ROOT, '');
  root.append(...children);

  return root;
};

/** Every element's `tabindex`, by id, for the ids given. */
const tabindexes = (...ids: string[]) =>
  Object.fromEntries(
    ids.map((id) => [
      id,
      document.getElementById(id)!.getAttribute('tabindex'),
    ]),
  );

describe('initRovingTabindex', () => {
  describe('placing the stop', () => {
    it('does nothing without a root', () => {
      expect(initRovingTabindex(null)).toBeNull();
      expect(initRovingTabindex(undefined)).toBeNull();
    });

    it('gives the first navigable roving item the stop in a fresh group', () => {
      const ignored = item('ignored', { tabindex: '0' });
      ignored.setAttribute(KEYROVE_ATTR_ITEM, 'false');
      const skipped = item('skipped');
      skipped.setAttribute(KEYROVE_ATTR_SKIP, 'true');
      const first = item('first');
      first.setAttribute(KEYROVE_ATTR_SKIP, 'false');
      const later = item('later');
      const disabled = item('disabled', { tabindex: '0' });
      disabled.setAttribute('disabled', '');
      const plain = item('plain', { tabindex: '0', roving: false });
      const root = group(ignored, skipped, first, later, disabled, plain);

      expect(initRovingTabindex(root)).toBe(first);
      expect(
        tabindexes('ignored', 'skipped', 'first', 'later', 'disabled', 'plain'),
      ).toEqual({
        ignored: '0',
        skipped: '-1',
        first: '0',
        later: '-1',
        disabled: '-1',
        plain: '0',
      });
    });

    it('gives a rendered item without a tabindex its -1', () => {
      const root = group(
        item('a', { tabindex: null }),
        item('b', { tabindex: null }),
      );

      initRovingTabindex(root);

      expect(tabindexes('a', 'b')).toEqual({ a: '0', b: '-1' });
    });
  });

  describe('repairing rather than resetting', () => {
    it('keeps the stop on an item that still holds it', () => {
      const root = group(
        item('a'),
        item('b'),
        item('c', { tabindex: '0' }),
        item('d'),
      );
      // A re-render appends an item.
      root.append(item('e', { tabindex: null }));

      expect(initRovingTabindex(root)).toBe(document.getElementById('c'));
      expect(tabindexes('a', 'b', 'c', 'd', 'e')).toEqual({
        a: '-1',
        b: '-1',
        c: '0',
        d: '-1',
        e: '-1',
      });
    });

    it('moves the stop to the first navigable item when its holder was removed', () => {
      const root = group(item('a'), item('b'), item('c', { tabindex: '0' }));
      document.getElementById('c')!.remove();

      expect(initRovingTabindex(root)).toBe(document.getElementById('a'));
      expect(tabindexes('a', 'b')).toEqual({ a: '0', b: '-1' });
    });

    it('moves the stop off a holder that is now skipped or disabled', () => {
      const skipped = item('skipped', { tabindex: '0' });
      skipped.setAttribute(KEYROVE_ATTR_SKIP, '');
      const disabled = item('disabled', { tabindex: '0' });
      disabled.setAttribute('disabled', '');
      const root = group(skipped, disabled, item('a'), item('b'));

      expect(initRovingTabindex(root)).toBe(document.getElementById('a'));
      expect(tabindexes('skipped', 'disabled', 'a', 'b')).toEqual({
        skipped: '-1',
        disabled: '-1',
        a: '0',
        b: '-1',
      });
    });

    it('never gives the stop to an item a disabled fieldset disables', () => {
      const fieldset = document.createElement('fieldset');
      fieldset.disabled = true;
      fieldset.append(item('holder', { tabindex: '0' }), item('fresh'));
      const root = group(fieldset, item('a'), item('b'));

      expect(initRovingTabindex(root)).toBe(document.getElementById('a'));
      expect(tabindexes('holder', 'fresh', 'a', 'b')).toEqual({
        holder: '-1',
        fresh: '-1',
        a: '0',
        b: '-1',
      });
    });

    it('collapses several stops to the first navigable one of them', () => {
      const root = group(
        item('a'),
        item('b', { tabindex: '0' }),
        item('c', { tabindex: '0' }),
      );

      expect(initRovingTabindex(root)).toBe(document.getElementById('b'));
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
    });

    it('writes nothing to a group that is already whole', () => {
      const root = group(item('a'), item('b', { tabindex: '0' }), item('c'));
      const observer = new MutationObserver(() => {});
      observer.observe(root, { attributes: true, subtree: true });

      initRovingTabindex(root);

      expect(observer.takeRecords()).toEqual([]);
      observer.disconnect();
    });

    it('keeps the stop keyboard moves carried, across a re-render', () => {
      const root = group(item('a', { tabindex: '0' }), item('b'), item('c'));
      root.addEventListener('keydown', (e) => keyRove(e));
      document.getElementById('a')!.focus();
      const down = () =>
        document.activeElement!.dispatchEvent(
          new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true }),
        );

      down();
      down();
      root.append(item('d', { tabindex: null }));
      initRovingTabindex(root);

      expect(tabindexes('a', 'b', 'c', 'd')).toEqual({
        a: '-1',
        b: '-1',
        c: '0',
        d: '-1',
      });
    });
  });

  describe('choosing the item', () => {
    it('gives the stop to initial over the one the group has', () => {
      const root = group(item('a', { tabindex: '0' }), item('b'), item('c'));
      const c = document.getElementById('c');

      expect(initRovingTabindex(root, { initial: c })).toBe(c);
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '-1', c: '0' });
    });

    it('gives the stop to initial in a group with none', () => {
      const root = group(
        item('a', { tabindex: null }),
        item('b', { tabindex: null }),
      );
      const b = document.getElementById('b');

      expect(initRovingTabindex(root, { initial: b })).toBe(b);
      expect(tabindexes('a', 'b')).toEqual({ a: '-1', b: '0' });
    });

    it('falls back to keep-or-first when initial is nullish', () => {
      const root = group(item('a'), item('b', { tabindex: '0' }));

      expect(initRovingTabindex(root, { initial: null })).toBe(
        document.getElementById('b'),
      );
      expect(initRovingTabindex(root, { initial: undefined })).toBe(
        document.getElementById('b'),
      );
      expect(tabindexes('a', 'b')).toEqual({ a: '-1', b: '0' });
    });

    it('falls back to keep-or-first when initial is not a navigable roving item', () => {
      const skipped = item('skipped');
      skipped.setAttribute(KEYROVE_ATTR_SKIP, '');
      const disabled = item('disabled');
      disabled.setAttribute('disabled', '');
      const plain = item('plain', { roving: false });
      const inside = document.createElement('span');
      const root = group(
        skipped,
        disabled,
        plain,
        item('a'),
        item('b', { tabindex: '0' }),
        nestedRoot(item('n0', { tabindex: '0' })),
      );
      document.getElementById('a')!.append(inside);
      const outside = item('outside');
      document.body.append(outside);

      for (const initial of [
        skipped,
        disabled,
        plain,
        inside,
        document.getElementById('n0'),
        outside,
      ]) {
        expect(initRovingTabindex(root, { initial })).toBe(
          document.getElementById('b'),
        );
      }
      expect(tabindexes('skipped', 'disabled', 'plain', 'a', 'b')).toEqual({
        skipped: '-1',
        disabled: '-1',
        plain: '-1',
        a: '-1',
        b: '0',
      });
      expect(tabindexes('n0', 'outside')).toEqual({ n0: '0', outside: '-1' });
    });

    it('takes initial beside the settings of a group described in options', () => {
      const root = group();
      root.innerHTML = ['a', 'b', 'c']
        .map(
          (id) =>
            `<div id="${id}" role="option" aria-selected="${id === 'b'}">${id}</div>`,
        )
        .join('');

      const stop = initRovingTabindex(root, {
        items: '[role="option"]',
        rovingTabindex: true,
        initial: root.querySelector('[aria-selected="true"]'),
      });

      expect(stop).toBe(document.getElementById('b'));
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
    });
  });

  describe('the preferred item', () => {
    const preferred = <T extends Element>(element: T) => {
      element.setAttribute(KEYROVE_ATTR_PREFERRED, '');

      return element;
    };

    it('gives the stop to the preferred item over an existing stop while focus is outside the group', () => {
      const root = group(
        item('a'),
        preferred(item('b')),
        item('c', { tabindex: '0' }),
      );

      expect(initRovingTabindex(root)).toBe(document.getElementById('b'));
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
    });

    it('reads the preferred item from a selector or a predicate', () => {
      const root = group();
      root.innerHTML = ['a', 'b', 'c']
        .map(
          (id) =>
            `<div id="${id}" role="option" aria-selected="${id === 'b'}" tabindex="${id === 'c' ? 0 : -1}">${id}</div>`,
        )
        .join('');
      const config = { items: '[role="option"]', rovingTabindex: true };
      const b = document.getElementById('b');

      expect(
        initRovingTabindex(root, {
          ...config,
          preferred: '[aria-selected="true"]',
        }),
      ).toBe(b);
      b!.setAttribute('tabindex', '-1');
      document.getElementById('c')!.setAttribute('tabindex', '0');
      expect(
        initRovingTabindex(root, {
          ...config,
          preferred: (el) => el.getAttribute('aria-selected') === 'true',
        }),
      ).toBe(b);
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '0', c: '-1' });
    });

    it('still gives the stop to initial over the preferred item', () => {
      const root = group(
        item('a'),
        preferred(item('b')),
        item('c', { tabindex: '0' }),
      );
      const a = document.getElementById('a');

      expect(initRovingTabindex(root, { initial: a })).toBe(a);
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '0', b: '-1', c: '-1' });
    });

    it('keeps an existing stop while focus is inside the group', () => {
      const root = group(
        item('a'),
        preferred(item('b')),
        item('c', { tabindex: '0' }),
      );
      document.getElementById('c')!.focus();

      expect(initRovingTabindex(root)).toBe(document.getElementById('c'));
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '-1', b: '-1', c: '0' });
    });

    it('passes over a preferred item that is not navigable', () => {
      const skipped = preferred(item('skipped'));
      skipped.setAttribute(KEYROVE_ATTR_SKIP, '');
      const root = group(skipped, item('a'), item('c', { tabindex: '0' }));

      expect(initRovingTabindex(root)).toBe(document.getElementById('c'));
      expect(tabindexes('skipped', 'a', 'c')).toEqual({
        skipped: '-1',
        a: '-1',
        c: '0',
      });
    });
  });

  describe('eligible items', () => {
    it('gives a fresh stop to the first eligible item', () => {
      const root = group(
        unavailable(item('undo')),
        item('bold'),
        item('italic'),
      );

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('bold'),
      );
      expect(tabindexes('undo', 'bold', 'italic')).toEqual({
        undo: '-1',
        bold: '0',
        italic: '-1',
      });
    });

    it('reads eligible items from a predicate as from a selector', () => {
      const root = group(
        unavailable(item('undo')),
        item('bold'),
        item('italic'),
      );

      expect(
        initRovingTabindex(root, {
          eligible: (el) => el.getAttribute('aria-disabled') !== 'true',
        }),
      ).toBe(document.getElementById('bold'));
      expect(tabindexes('undo', 'bold', 'italic')).toEqual({
        undo: '-1',
        bold: '0',
        italic: '-1',
      });
    });

    it('moves the stop off an item that is not eligible', () => {
      const root = group(
        item('bold'),
        unavailable(item('undo', { tabindex: '0' })),
        item('italic'),
      );

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('bold'),
      );
      expect(tabindexes('bold', 'undo', 'italic')).toEqual({
        bold: '0',
        undo: '-1',
        italic: '-1',
      });
    });

    it('keeps the stop on an item that is not eligible while focus is in it', () => {
      const root = group(
        item('bold'),
        unavailable(item('undo', { tabindex: '0' })),
        item('italic'),
      );
      document.getElementById('undo')!.focus();

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('undo'),
      );
      expect(tabindexes('bold', 'undo', 'italic')).toEqual({
        bold: '-1',
        undo: '0',
        italic: '-1',
      });
    });

    it('keeps the stop keyboard moves carried to an eligible item, across a re-render', () => {
      const root = group(
        unavailable(item('undo')),
        item('bold', { tabindex: '0' }),
        item('italic'),
      );
      root.addEventListener('keydown', (e) => keyRove(e));
      document.getElementById('bold')!.focus();
      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'ArrowDown', bubbles: true }),
      );
      (document.activeElement as HTMLElement).blur();
      root.append(item('strike', { tabindex: null }));

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('italic'),
      );
      expect(tabindexes('undo', 'bold', 'italic', 'strike')).toEqual({
        undo: '-1',
        bold: '-1',
        italic: '0',
        strike: '-1',
      });
    });

    it('still reaches an item that is not eligible by arrow keys', () => {
      const root = group(unavailable(item('undo')), item('bold'));
      root.addEventListener('keydown', (e) => keyRove(e));
      (initRovingTabindex(root, { eligible }) as HTMLElement).focus();

      document.activeElement!.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'ArrowUp', bubbles: true }),
      );

      expect(document.activeElement).toBe(document.getElementById('undo'));
    });

    it('gives the stop to initial even when it is not eligible', () => {
      const root = group(
        unavailable(item('undo')),
        item('bold', { tabindex: '0' }),
      );
      const undo = document.getElementById('undo');

      expect(initRovingTabindex(root, { eligible, initial: undo })).toBe(undo);
      expect(tabindexes('undo', 'bold')).toEqual({ undo: '0', bold: '-1' });
    });

    it('gives the stop to the preferred item even when it is not eligible', () => {
      const undo = unavailable(item('undo'));
      undo.setAttribute(KEYROVE_ATTR_PREFERRED, '');
      const root = group(item('bold', { tabindex: '0' }), undo);

      expect(initRovingTabindex(root, { eligible })).toBe(undo);
      expect(tabindexes('bold', 'undo')).toEqual({ bold: '-1', undo: '0' });
    });

    it('gives the stop to the first navigable item when none is eligible', () => {
      const skipped = item('skipped');
      skipped.setAttribute(KEYROVE_ATTR_SKIP, '');
      const root = group(
        skipped,
        unavailable(item('undo')),
        unavailable(item('redo')),
      );

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('undo'),
      );
      expect(tabindexes('skipped', 'undo', 'redo')).toEqual({
        skipped: '-1',
        undo: '0',
        redo: '-1',
      });
    });

    it('counts every item eligible when the option is left out', () => {
      const root = group(unavailable(item('undo')), item('bold'));

      expect(initRovingTabindex(root)).toBe(document.getElementById('undo'));
      expect(tabindexes('undo', 'bold')).toEqual({ undo: '0', bold: '-1' });
    });

    it("leaves a nested group's stop alone, eligible or not", () => {
      const root = group(
        nestedRoot(unavailable(item('n0', { tabindex: '0' })), item('n1')),
        unavailable(item('o0')),
        item('o1'),
      );

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('o1'),
      );
      expect(tabindexes('n0', 'n1', 'o0', 'o1')).toEqual({
        n0: '0',
        n1: '-1',
        o0: '-1',
        o1: '0',
      });
    });
  });

  describe('a group with no navigable item', () => {
    const skipped = (id: string, spec?: Spec) => {
      const element = item(id, spec);
      element.setAttribute(KEYROVE_ATTR_SKIP, '');

      return element;
    };

    const disabled = (id: string, spec?: Spec) => {
      const element = item(id, spec);
      element.setAttribute('disabled', '');

      return element;
    };

    it('gives the stop to the first skipped roving item, so Tab still reaches the group', () => {
      const root = group(skipped('cut'), skipped('copy', { tabindex: null }));

      expect(initRovingTabindex(root)).toBe(document.getElementById('cut'));
      expect(tabindexes('cut', 'copy')).toEqual({ cut: '0', copy: '-1' });
    });

    it('passes over disabled items to the first skipped one', () => {
      const root = group(
        disabled('cut', { tabindex: '0' }),
        skipped('copy'),
        skipped('paste'),
      );

      expect(initRovingTabindex(root)).toBe(document.getElementById('copy'));
      expect(tabindexes('cut', 'copy', 'paste')).toEqual({
        cut: '-1',
        copy: '0',
        paste: '-1',
      });
    });

    it('passes over a skipped item that is not roving', () => {
      const root = group(skipped('plain', { roving: false }), skipped('cut'));

      expect(initRovingTabindex(root)).toBe(document.getElementById('cut'));
      expect(tabindexes('plain', 'cut')).toEqual({ plain: '-1', cut: '0' });
    });

    it('gives every roving item -1 and returns null when all are disabled', () => {
      const root = group(disabled('cut', { tabindex: '0' }), disabled('copy'));

      expect(initRovingTabindex(root)).toBeNull();
      expect(tabindexes('cut', 'copy')).toEqual({ cut: '-1', copy: '-1' });
    });

    it('returns null for a group with no roving item', () => {
      const root = group(item('plain', { tabindex: '0', roving: false }));

      expect(initRovingTabindex(root)).toBeNull();
      expect(initRovingTabindex(group())).toBeNull();
      expect(tabindexes('plain')).toEqual({ plain: '0' });
    });

    it('keeps the stop on a skipped item that holds it, writing nothing', () => {
      const root = group(
        skipped('cut'),
        skipped('copy', { tabindex: '0' }),
        skipped('paste'),
      );
      const observer = new MutationObserver(() => {});
      observer.observe(root, { attributes: true, subtree: true });

      expect(initRovingTabindex(root)).toBe(document.getElementById('copy'));
      expect(initRovingTabindex(root)).toBe(document.getElementById('copy'));
      expect(observer.takeRecords()).toEqual([]);
      observer.disconnect();
    });

    it('moves the stop to the first navigable item once the group has one', () => {
      const root = group(skipped('cut'), skipped('copy'), skipped('paste'));
      initRovingTabindex(root);
      document.getElementById('paste')!.removeAttribute(KEYROVE_ATTR_SKIP);

      expect(initRovingTabindex(root)).toBe(document.getElementById('paste'));
      expect(tabindexes('cut', 'copy', 'paste')).toEqual({
        cut: '-1',
        copy: '-1',
        paste: '0',
      });
    });

    it('moves the stop to the preferred item once the group has one', () => {
      const root = group(skipped('cut'), skipped('copy'), skipped('paste'));
      initRovingTabindex(root);
      for (const id of ['copy', 'paste']) {
        document.getElementById(id)!.removeAttribute(KEYROVE_ATTR_SKIP);
      }
      document
        .getElementById('paste')!
        .setAttribute(KEYROVE_ATTR_PREFERRED, '');

      expect(initRovingTabindex(root)).toBe(document.getElementById('paste'));
      expect(tabindexes('cut', 'copy', 'paste')).toEqual({
        cut: '-1',
        copy: '-1',
        paste: '0',
      });
    });

    it('gives a skipped initial no stop over the first skipped item', () => {
      const root = group(skipped('cut'), skipped('copy'));

      expect(
        initRovingTabindex(root, { initial: document.getElementById('copy') }),
      ).toBe(document.getElementById('cut'));
    });

    it('reads skipped items from the skip option', () => {
      const root = group(item('cut'), item('copy'));

      expect(initRovingTabindex(root, { skip: '#cut, #copy' })).toBe(
        document.getElementById('cut'),
      );
      expect(tabindexes('cut', 'copy')).toEqual({ cut: '0', copy: '-1' });
    });

    it('leaves nested stops alone, in both directions', () => {
      const root = group(
        nestedRoot(item('n0', { tabindex: '0' }), item('n1')),
        skipped('o0'),
        skipped('o1'),
      );
      const inner = group(skipped('i0'), skipped('i1'));
      root.append(inner);
      inner.setAttribute(KEYROVE_ATTR_ROOT, '');

      expect(initRovingTabindex(root)).toBe(document.getElementById('o0'));
      expect(initRovingTabindex(inner)).toBe(document.getElementById('i0'));
      expect(tabindexes('n0', 'n1', 'o0', 'o1', 'i0', 'i1')).toEqual({
        n0: '0',
        n1: '-1',
        o0: '0',
        o1: '-1',
        i0: '0',
        i1: '-1',
      });
    });

    it('moves nowhere from the item holding the fallback stop', () => {
      const root = group(skipped('cut'), skipped('copy'));
      const results: ReturnType<typeof keyRove>[] = [];
      root.addEventListener('keydown', (e) => results.push(keyRove(e)));
      const cut = initRovingTabindex(root) as HTMLElement;
      cut.focus();

      const down = new KeyboardEvent('keydown', {
        code: 'ArrowDown',
        bubbles: true,
        cancelable: true,
      });
      cut.dispatchEvent(down);

      expect(results).toEqual([
        { action: 'next', from: cut, to: null, extend: false },
      ]);
      expect(down.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(cut);
    });

    it('acts from the fallback stop in rove, with nowhere to go', () => {
      const root = group(skipped('cut'), skipped('copy'));
      const cut = initRovingTabindex(root);

      for (const action of ['home', 'next', 'end', 'prev'] as const) {
        expect(rove(root, action)).toEqual({
          action,
          from: cut,
          to: null,
          extend: false,
        });
      }
      expect(document.activeElement).toBe(document.body);
    });

    it('leaves a key from outside the group untouched', () => {
      const root = group(skipped('cut'), skipped('copy'));
      initRovingTabindex(root);
      const results: ReturnType<typeof keyRove>[] = [];
      root.addEventListener('keydown', (e) => results.push(keyRove(e)));
      root.tabIndex = -1;
      root.focus();

      const down = new KeyboardEvent('keydown', {
        code: 'ArrowDown',
        bubbles: true,
        cancelable: true,
      });
      root.dispatchEvent(down);

      expect(results).toEqual([null]);
      expect(down.defaultPrevented).toBe(false);
    });

    it('enters no nested group whose stop is the fallback', () => {
      const nested = nestedRoot(skipped('n0'), skipped('n1'));
      const outer = item('outer', { tabindex: '0' });
      outer.append(nested);
      const root = group(outer, item('o1'));
      initRovingTabindex(nested);
      const results: ReturnType<typeof keyRove>[] = [];
      root.addEventListener('keydown', (e) =>
        results.push(keyRove(e, { keys: { enter: 'ArrowRight' } })),
      );
      outer.focus();

      outer.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true }),
      );

      expect(tabindexes('n0', 'n1')).toEqual({ n0: '0', n1: '-1' });
      expect(results).toEqual([null]);
      expect(document.activeElement).toBe(outer);
    });

    it('gives the stop to the first eligible skipped item', () => {
      const root = group(unavailable(skipped('cut')), skipped('copy'));

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('copy'),
      );
      expect(tabindexes('cut', 'copy')).toEqual({ cut: '-1', copy: '0' });
    });

    it('moves the stop off a skipped item that is not eligible, then keeps it', () => {
      const root = group(
        skipped('cut'),
        unavailable(skipped('copy', { tabindex: '0' })),
        skipped('paste'),
      );

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('cut'),
      );
      const observer = new MutationObserver(() => {});
      observer.observe(root, { attributes: true, subtree: true });
      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('cut'),
      );
      expect(observer.takeRecords()).toEqual([]);
      observer.disconnect();
    });

    it('keeps the stop on an eligible skipped item that holds it', () => {
      const root = group(skipped('cut'), skipped('copy', { tabindex: '0' }));

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('copy'),
      );
      expect(tabindexes('cut', 'copy')).toEqual({ cut: '-1', copy: '0' });
    });

    it('gives the stop to the first skipped item when none is eligible', () => {
      const root = group(
        unavailable(skipped('cut')),
        unavailable(skipped('copy')),
      );

      expect(initRovingTabindex(root, { eligible })).toBe(
        document.getElementById('cut'),
      );
      expect(tabindexes('cut', 'copy')).toEqual({ cut: '0', copy: '-1' });
    });
  });

  describe('nested groups', () => {
    it("leaves a nested group's stop alone", () => {
      const root = group(
        nestedRoot(item('n0', { tabindex: '0' }), item('n1')),
        item('o0'),
        item('o1'),
      );

      expect(initRovingTabindex(root)).toBe(document.getElementById('o0'));
      expect(tabindexes('n0', 'n1', 'o0', 'o1')).toEqual({
        n0: '0',
        n1: '-1',
        o0: '0',
        o1: '-1',
      });
    });
  });

  describe('a group described in options', () => {
    it('reads the items and roving the options name, with no attributes', () => {
      const root = group();
      root.innerHTML = ['a', 'b', 'c']
        .map((id) => `<div id="${id}" role="menuitem" tabindex="0">${id}</div>`)
        .join('');

      const stop = initRovingTabindex(root, {
        items: '[role="menuitem"]',
        rovingTabindex: true,
      });

      expect(stop).toBe(document.getElementById('a'));
      expect(tabindexes('a', 'b', 'c')).toEqual({ a: '0', b: '-1', c: '-1' });
    });
  });

  it('gives the group of a shadow root its stop', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const items = [item('a'), item('b'), item('c')];
    shadow.append(...items);

    expect(initRovingTabindex(shadow)).toBe(items[0]);
    expect(items.map((each) => each.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
    ]);
  });
});
