import { describe, it, expect, afterEach, vi } from 'vitest';
import { createTypeahead } from '../../createTypeahead';
import {
  KEYROVE_ATTR_FOCUS_KEY,
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_NEXT_KEY,
  KEYROVE_ATTR_ROOT,
} from '../../attributes';
import {
  activeId,
  byId,
  mountInPageRoot,
  named,
  resetTestState,
  slottedCases,
} from '../testUtils';
import { createItem, mailbox, pressKey, renderList } from './testUtils';
import type { ItemSpec } from './testUtils';

afterEach(resetTestState);

describe('createTypeahead', () => {
  describe('matching', () => {
    it('matches case-insensitively in both directions', () => {
      const now = vi.spyOn(Date, 'now');
      renderList([createItem('a', 'drafts'), createItem('b', 'Sent')]);
      document.getElementById('b')!.focus();

      now.mockReturnValue(1000);
      pressKey('D', { shiftKey: true });
      expect(activeId()).toBe('a');

      now.mockReturnValue(2000);
      pressKey('s');
      expect(activeId()).toBe('b');
    });

    it('buffers successive characters to refine the match', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(mailbox());
      document.getElementById('c')!.focus();

      now.mockReturnValue(1000);
      pressKey('d');
      expect(activeId()).toBe('a');

      now.mockReturnValue(1200);
      pressKey('a');
      expect(activeId()).toBe('b');
    });

    it('returns null and leaves the key alone when nothing matches', () => {
      const { results } = renderList(mailbox());
      document.getElementById('a')!.focus();

      const event = pressKey('x');

      expect(activeId()).toBe('a');
      expect(event.defaultPrevented).toBe(false);
      expect(results).toEqual([null]);
    });

    it('is a consumed no-op when the match is already focused', () => {
      const { results } = renderList(mailbox());
      const drafts = document.getElementById('a')!;
      drafts.focus();

      const event = pressKey('d');

      expect(activeId()).toBe('a');
      expect(event.defaultPrevented).toBe(true);
      expect(results).toEqual([
        { action: 'typeahead', from: drafts, to: null },
      ]);
    });

    it('reports from as null when the group is entered from outside', () => {
      const { container, results } = renderList(mailbox());
      container.setAttribute('tabindex', '0');
      container.focus();

      pressKey('s', { from: container });

      expect(activeId()).toBe('c');
      expect(results).toEqual([
        { action: 'typeahead', from: null, to: document.getElementById('c') },
      ]);
    });
  });

  describe('buffer reset', () => {
    it('resets the buffer after the default 500 ms of silence', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(mailbox());
      document.getElementById('b')!.focus();

      now.mockReturnValue(1000);
      pressKey('d');
      expect(activeId()).toBe('a');

      // "ds" matches nothing; a fresh buffer of "s" matches Sent
      now.mockReturnValue(1600);
      pressKey('s');
      expect(activeId()).toBe('c');
    });

    it('respects a custom resetMs', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(mailbox(), { options: { resetMs: 50 } });
      document.getElementById('b')!.focus();

      now.mockReturnValue(1000);
      pressKey('d');

      now.mockReturnValue(1100);
      pressKey('s');

      expect(activeId()).toBe('c');
    });

    it('never lets an expired buffer disguise a leading space', () => {
      const now = vi.spyOn(Date, 'now');
      renderList([createItem('a', 'New York'), createItem('b', 'Sent')]);
      document.getElementById('b')!.focus();

      now.mockReturnValue(1000);
      pressKey('n');
      expect(activeId()).toBe('a');

      // the buffer has expired, so this space is leading again — untouched,
      // and it must not seed the next buffer
      now.mockReturnValue(2000);
      const space = pressKey(' ', { code: 'Space' });
      expect(space.defaultPrevented).toBe(false);

      now.mockReturnValue(2100);
      pressKey('s');
      expect(activeId()).toBe('b');
    });

    it('starts a fresh buffer when typing moves to another group', () => {
      const now = vi.spyOn(Date, 'now');
      const typeahead = createTypeahead();
      const groupA = document.createElement('div');
      groupA.setAttribute(KEYROVE_ATTR_ROOT, 'true');
      groupA.append(createItem('a', 'Apple'));
      const groupB = document.createElement('div');
      groupB.setAttribute(KEYROVE_ATTR_ROOT, 'true');
      groupB.append(createItem('b', 'Drafts'), createItem('c', 'Sent'));
      const page = document.createElement('div');
      page.append(groupA, groupB);
      document.body.appendChild(page);
      page.addEventListener('keydown', (e) => typeahead(e));

      now.mockReturnValue(1000);
      document.getElementById('a')!.focus();
      pressKey('a');

      // well inside resetMs, but a different group: the buffer must not leak
      now.mockReturnValue(1100);
      document.getElementById('b')!.focus();
      pressKey('s');

      expect(activeId()).toBe('c');
    });
  });

  describe('cycle matching', () => {
    it('moves past the focused match on the first press', () => {
      renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Swedish'),
          createItem('c', 'Serbian'),
          createItem('d', 'Thai'),
        ],
        { options: { matchMode: 'cycle' } },
      );
      document.getElementById('b')!.focus();

      pressKey('s');

      expect(activeId()).toBe('c');
    });

    it('wraps to the first match when cycling past the last one', () => {
      const now = vi.spyOn(Date, 'now');
      renderList([createItem('a', 'Spanish'), createItem('b', 'Swedish')], {
        options: { matchMode: 'cycle' },
      });
      document.getElementById('b')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      expect(activeId()).toBe('a');

      now.mockReturnValue(1100);
      pressKey('s');
      expect(activeId()).toBe('b');

      now.mockReturnValue(1200);
      pressKey('s');
      expect(activeId()).toBe('a');
    });

    it('keeps cycling when repeated presses are slower than the reset', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Swedish'),
          createItem('c', 'Thai'),
        ],
        { options: { matchMode: 'cycle' } },
      );
      document.getElementById('c')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      expect(activeId()).toBe('a');

      now.mockReturnValue(2000);
      pressKey('s');
      expect(activeId()).toBe('b');

      now.mockReturnValue(3000);
      pressKey('s');
      expect(activeId()).toBe('a');
    });

    it('starts a new prefix after the reset period', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Swedish'),
          createItem('c', 'Welsh'),
          createItem('d', 'Thai'),
        ],
        { options: { matchMode: 'cycle' } },
      );
      document.getElementById('d')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      expect(activeId()).toBe('a');

      // "sw" would name Swedish; after the silence "w" stands alone
      now.mockReturnValue(2000);
      pressKey('w');
      expect(activeId()).toBe('c');
    });

    it('counts from the focused item even when it does not match', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Thai'),
          createItem('c', 'Swedish'),
        ],
        { options: { matchMode: 'cycle' }, chainKeyRove: true },
      );
      document.getElementById('a')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      expect(activeId()).toBe('c');

      // keyRove moves focus off the matches without touching the buffer
      now.mockReturnValue(1100);
      pressKey('ArrowUp', { code: 'ArrowUp' });
      expect(activeId()).toBe('b');

      now.mockReturnValue(1200);
      pressKey('s');
      expect(activeId()).toBe('c');
    });

    it('passes over skipped and disabled items while cycling', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Swedish', { skip: true }),
          createItem('c', 'Serbian', { disabled: true }),
          createItem('d', 'Slovak'),
          createItem('e', 'Thai'),
        ],
        { options: { matchMode: 'cycle' } },
      );
      document.getElementById('e')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      expect(activeId()).toBe('a');

      now.mockReturnValue(1100);
      pressKey('s');
      expect(activeId()).toBe('d');

      now.mockReturnValue(1200);
      pressKey('s');
      expect(activeId()).toBe('a');
    });

    it('reports every cycle move and fires onMove for each', () => {
      const now = vi.spyOn(Date, 'now');
      const onMove = vi.fn();
      const { results } = renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Swedish'),
          createItem('c', 'Thai'),
        ],
        { options: { matchMode: 'cycle', onMove } },
      );
      const [spanish, swedish, thai] = ['a', 'b', 'c'].map((id) =>
        document.getElementById(id)!,
      );
      thai.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      now.mockReturnValue(1100);
      pressKey('s');

      const moves = [
        { action: 'typeahead', from: thai, to: spanish },
        { action: 'typeahead', from: spanish, to: swedish },
      ];
      expect(results).toEqual(moves);
      expect(onMove.mock.calls).toEqual(moves.map((move) => [move]));
    });

    it('is a consumed no-op when the focused item is the only match', () => {
      const now = vi.spyOn(Date, 'now');
      const onMove = vi.fn();
      const { results } = renderList(
        [createItem('a', 'Spanish'), createItem('b', 'Thai')],
        { options: { matchMode: 'cycle', onMove } },
      );
      const spanish = document.getElementById('a')!;
      spanish.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      now.mockReturnValue(1100);
      const event = pressKey('s');

      expect(activeId()).toBe('a');
      expect(event.defaultPrevented).toBe(true);
      expect(onMove).not.toHaveBeenCalled();
      expect(results).toEqual([
        { action: 'typeahead', from: spanish, to: null },
        { action: 'typeahead', from: spanish, to: null },
      ]);
    });

    it('refines the one-character prefix after cycling', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Swedish'),
          createItem('c', 'Thai'),
        ],
        { options: { matchMode: 'cycle' } },
      );
      document.getElementById('c')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      now.mockReturnValue(1100);
      pressKey('s');
      expect(activeId()).toBe('b');

      // the buffer is "sp", not "ssp"
      now.mockReturnValue(1200);
      pressKey('p');
      expect(activeId()).toBe('a');
    });

    it('continues to refine a prefix with different characters', () => {
      const now = vi.spyOn(Date, 'now');
      renderList(
        [
          createItem('a', 'Spanish'),
          createItem('b', 'Swedish'),
          createItem('c', 'Thai'),
        ],
        { options: { matchMode: 'cycle' } },
      );
      document.getElementById('c')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      expect(activeId()).toBe('a');

      now.mockReturnValue(1100);
      pressKey('w');
      expect(activeId()).toBe('b');
    });

    it('keeps repeated characters as a prefix by default', () => {
      const now = vi.spyOn(Date, 'now');
      renderList([createItem('a', 'Spanish'), createItem('b', 'Swedish')]);
      document.getElementById('b')!.focus();

      now.mockReturnValue(1000);
      pressKey('s');
      expect(activeId()).toBe('a');

      now.mockReturnValue(1100);
      const event = pressKey('s');

      expect(activeId()).toBe('a');
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('an event already consumed', () => {
    it('leaves a canceled press alone, buffer included', () => {
      const items = [
        createItem('a', 'Alpha'),
        createItem('b', 'Bravo'),
        createItem('e', 'Echo'),
      ];
      const { results } = renderList(items);
      const cancelOnce = (e: Event) => {
        e.preventDefault();
        items[0].removeEventListener('keydown', cancelOnce);
      };
      items[0].addEventListener('keydown', cancelOnce);
      items[0].focus();

      pressKey('b');
      expect(activeId()).toBe('a');

      // Had "b" joined the buffer, "be" would match nothing.
      pressKey('e');
      expect(activeId()).toBe('e');
      expect(results).toEqual([
        null,
        { action: 'typeahead', from: items[0], to: items[2] },
      ]);
    });

    it('cycles on from an item nested in an item', () => {
      const src = createItem('src', '', { typeahead: 'Src' });
      src.append(createItem('a', 'Sa'), createItem('b', 'Sb'));
      renderList([src, createItem('z', 'Sz')], {
        options: { matchMode: 'cycle' },
      });
      document.getElementById('a')!.focus();

      pressKey('s');
      expect(activeId()).toBe('b');

      pressKey('s');
      expect(activeId()).toBe('z');
    });

    it('moves once when two ancestors run typeahead on the same press', () => {
      const inner = document.createElement('div');
      inner.append(
        createItem('a', 'Sa'),
        createItem('b', 'Sb'),
        createItem('c', 'Sc'),
      );
      const outer = document.createElement('div');
      outer.appendChild(inner);
      document.body.appendChild(outer);
      for (const listener of [inner, outer]) {
        const typeahead = createTypeahead({ matchMode: 'cycle' });
        listener.addEventListener('keydown', (e) => typeahead(e));
      }
      document.getElementById('a')!.focus();

      pressKey('s');

      expect(activeId()).toBe('b');
    });
  });

  describe('inside a shadow root', () => {
    it('cycles on from the focused item', () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      const shadow = host.attachShadow({ mode: 'open' });
      const list = document.createElement('div');
      list.append(
        createItem('a', 'Sa'),
        createItem('b', 'Sb'),
        createItem('c', 'Sc'),
      );
      shadow.appendChild(list);
      const typeahead = createTypeahead({ matchMode: 'cycle' });
      list.addEventListener('keydown', (e) => typeahead(e));
      shadow.getElementById('b')!.focus();

      pressKey('s', { from: shadow.activeElement! });
      expect(shadow.activeElement?.id).toBe('c');

      pressKey('s', { from: shadow.activeElement! });
      expect(shadow.activeElement?.id).toBe('a');
    });

    describe('in an item of a light-DOM list', () => {
      // A web component's control in item `b`: a listener on the list sees
      // the press retargeted to the host.
      const renderShadowControl = (html: string) => {
        const host = document.createElement('div');
        const shadow = host.attachShadow({ mode: 'open' });
        shadow.innerHTML = html;
        const item = createItem('b', '', { tabindex: '-1' });
        item.appendChild(host);
        const rendered = renderList([
          createItem('a', 'Apple'),
          item,
          createItem('c', 'Cherry'),
        ]);

        return { ...rendered, inner: shadow.getElementById('inner')! };
      };

      it('leaves typing in an input to the input', () => {
        const { inner, results } = renderShadowControl('<input id="inner">');
        inner.focus();

        const event = pressKey('c', { from: inner, composed: true });

        expect(results).toEqual([null]);
        expect(event.defaultPrevented).toBe(false);
      });

      it('matches from a button', () => {
        const { inner } = renderShadowControl('<button id="inner">B</button>');
        inner.focus();

        pressKey('c', { from: inner, composed: true });

        expect(activeId()).toBe('c');
      });
    });
  });

  describe('labels', () => {
    it('prefers the typeahead attribute over the text', () => {
      renderList([
        createItem('a', 'Drafts'),
        createItem('b', '#42 — invoice', { typeahead: 'Invoice' }),
      ]);
      document.getElementById('a')!.focus();

      pressKey('i');

      expect(activeId()).toBe('b');
    });

    it('falls back to trimmed text for a bare or empty attribute', () => {
      renderList([
        createItem('a', 'Drafts'),
        createItem('b', '  Sent  ', { typeahead: '' }),
      ]);
      document.getElementById('a')!.focus();

      pressKey('s');

      expect(activeId()).toBe('b');
    });

    it('collapses interior whitespace in the text, as rendering does', () => {
      const now = vi.spyOn(Date, 'now');
      const multiword = createItem('a', '');
      multiword.innerHTML = '<span>New</span>\n  <span>York</span>';
      // New Jersey holds focus from "n" on, unless "new y" matches.
      renderList([
        createItem('b', 'Boston'),
        createItem('j', 'New Jersey'),
        multiword,
      ]);
      document.getElementById('b')!.focus();

      for (const key of ['n', 'e', 'w', ' ', 'y']) {
        now.mockReturnValue(1000);
        pressKey(key);
      }

      expect(activeId()).toBe('a');
    });
  });

  describe('a character typed with AltGr', () => {
    // Windows reports AltGr as Ctrl+Alt, with the AltGraph modifier state set
    // too: on a Polish programmer layout, AltGr+L types "ł" and AltGr+O "ó".
    const ALTGR = { ctrlKey: true, altKey: true, modifierAltGraph: true };

    it('joins the buffer like any typed character', () => {
      const { results } = renderList(
        [
          createItem('a', 'Kraków'),
          createItem('b', 'Lublin'),
          createItem('c', 'Łeba'),
          createItem('d', 'Łódź'),
        ],
        { chainKeyRove: true },
      );
      document.getElementById('a')!.focus();

      const first = pressKey('ł', { code: 'KeyL', ...ALTGR });
      expect(activeId()).toBe('c');
      expect(first.defaultPrevented).toBe(true);

      // the buffer is "łó", which only Łódź starts with
      pressKey('ó', { code: 'KeyO', ...ALTGR });
      expect(activeId()).toBe('d');
      expect(results.map((result) => result?.to?.id)).toEqual(['c', 'd']);
    });
  });

  describe('keys that never typeahead', () => {
    it('ignores presses with Ctrl, Alt, or Meta held', () => {
      const { results } = renderList(mailbox());
      document.getElementById('c')!.focus();

      pressKey('d', { ctrlKey: true });
      pressKey('d', { altKey: true });
      pressKey('d', { metaKey: true });

      expect(activeId()).toBe('c');
      expect(results).toEqual([null, null, null]);
    });

    it('ignores non-printable keys, even where a label spells one out', () => {
      const { results } = renderList([
        createItem('a', 'ArrowDown'),
        createItem('b', 'Enter'),
        createItem('c', 'Sent'),
        createItem('d', 'F6'),
      ]);
      document.getElementById('c')!.focus();

      pressKey('ArrowDown', { code: 'ArrowDown' });
      pressKey('Enter', { code: 'Enter' });
      pressKey('F6', { code: 'F6' });

      expect(activeId()).toBe('c');
      expect(results).toEqual([null, null, null]);
    });

    it('keeps Shift pressed mid-buffer out of the buffer', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1000);
      renderList([
        createItem('a', 'Ada'),
        createItem('b', 'Dale'),
        createItem('c', 'Dora'),
      ]);
      document.getElementById('a')!.focus();

      pressKey('d');
      expect(activeId()).toBe('b');

      pressKey('Shift', { shiftKey: true });
      pressKey('O', { shiftKey: true });
      expect(activeId()).toBe('c');
    });

    it('ignores an event with no key, as autofill sends', () => {
      const { container, results } = renderList(mailbox());

      container.dispatchEvent(new Event('keydown', { cancelable: true }));

      expect(results).toEqual([null]);
    });

    it('leaves typing inside an editable target alone', () => {
      const host = createItem('host', '');
      const input = document.createElement('input');
      host.appendChild(input);
      renderList([createItem('a', 'Drafts'), host]);
      input.focus();

      const event = pressKey('d', { from: input });

      expect(document.activeElement).toBe(input);
      expect(event.defaultPrevented).toBe(false);
    });

    it.each(['textarea', 'select'])(
      'leaves typing in a %s with contenteditable="false" alone',
      (tag) => {
        const host = createItem('host', '');
        const field = document.createElement(tag);
        field.setAttribute('contenteditable', 'false');
        host.appendChild(field);
        renderList([createItem('a', 'Drafts'), host]);
        field.focus();

        const event = pressKey('d', { from: field });

        expect(document.activeElement).toBe(field);
        expect(event.defaultPrevented).toBe(false);
      },
    );

    it('never captures a leading space, only one inside a match', () => {
      const now = vi.spyOn(Date, 'now');
      renderList([
        createItem('b', 'Boston'),
        createItem('j', 'New Jersey'),
        createItem('a', 'New York'),
      ]);
      document.getElementById('b')!.focus();

      now.mockReturnValue(1000);
      const leading = pressKey(' ', { code: 'Space' });
      expect(leading.defaultPrevented).toBe(false);
      expect(activeId()).toBe('b');

      for (const key of ['n', 'e', 'w', ' ', 'y']) {
        now.mockReturnValue(1000);
        pressKey(key);
      }

      expect(activeId()).toBe('a');
    });
  });

  describe('a space typed mid-buffer', () => {
    for (const matchMode of ['prefix', 'cycle'] as const) {
      it(`is consumed when it matches nothing: ${matchMode}`, () => {
        const now = vi.spyOn(Date, 'now');
        const onMove = vi.fn();
        const { results } = renderList(
          [
            createItem('ada', 'Ada Lovelace'),
            createItem('alan', 'Alan Turing'),
            createItem('grace', 'Grace Hopper'),
          ],
          { options: { matchMode, onMove } },
        );
        const grace = document.getElementById('grace');
        document.getElementById('ada')!.focus();

        now.mockReturnValue(1000);
        pressKey('g');
        now.mockReturnValue(1100);
        const space = pressKey(' ', { code: 'Space' });

        expect(space.defaultPrevented).toBe(true);
        expect(results[results.length - 1]).toEqual({
          action: 'typeahead',
          from: grace,
          to: null,
        });
        expect(activeId()).toBe('grace');
        expect(onMove).toHaveBeenCalledOnce();
      });
    }

    it('is consumed after an unmatched letter, which is left alone', () => {
      const now = vi.spyOn(Date, 'now');
      const { results } = renderList(mailbox());
      const sent = document.getElementById('c');
      sent!.focus();

      now.mockReturnValue(1000);
      const letter = pressKey('x');
      now.mockReturnValue(1100);
      const space = pressKey(' ', { code: 'Space' });

      expect(letter.defaultPrevented).toBe(false);
      expect(space.defaultPrevented).toBe(true);
      expect(results).toEqual([
        null,
        { action: 'typeahead', from: sent, to: null },
      ]);
      expect(activeId()).toBe('c');
    });
  });

  describe('item filtering', () => {
    it.each([
      ['skipped', { skip: true }],
      ['disabled', { disabled: true }],
    ])('passes over a %s match', (_, spec) => {
      renderList([
        createItem('a', 'Drafts', spec),
        createItem('b', 'Dashboard'),
        createItem('c', 'Sent'),
      ]);
      document.getElementById('c')!.focus();

      pressKey('d');

      expect(activeId()).toBe('b');
    });

    it('matches nothing in a control a disabled fieldset disables, and leaves the key untouched', () => {
      const button = (id: string, label: string) => {
        const el = document.createElement('button');
        el.id = id;
        el.textContent = label;
        el.setAttribute(KEYROVE_ATTR_ITEM, '');

        return el;
      };
      const fieldset = document.createElement('fieldset');
      fieldset.disabled = true;
      fieldset.appendChild(button('b', 'Banana'));
      const { results } = renderList([
        button('a', 'Apple'),
        fieldset,
        button('c', 'Cherry'),
      ]);
      document.getElementById('a')!.focus();

      const event = pressKey('b');

      expect(results[results.length - 1]).toBeNull();
      expect(event.defaultPrevented).toBe(false);
      expect(activeId()).toBe('a');
    });
  });

  describe('roving tabindex', () => {
    it('moves the tab stop with the match', () => {
      const first = createItem('a', 'Drafts', { roving: true, tabindex: '0' });
      const second = createItem('b', 'Sent', { roving: true, tabindex: '-1' });
      renderList([first, second]);
      first.focus();

      pressKey('s');

      expect(activeId()).toBe('b');
      expect(first.getAttribute('tabindex')).toBe('-1');
      expect(second.getAttribute('tabindex')).toBe('0');
    });

    describe('reporting from', () => {
      const renderRoving = (
        stop: ItemSpec,
        options: Parameters<typeof createTypeahead>[0] = {},
      ) => {
        const onMove = vi.fn();
        const { container, results } = renderList(
          [
            createItem('a', 'Drafts', { roving: true, tabindex: '-1' }),
            createItem('b', 'Dashboard', { roving: true, ...stop }),
            createItem('c', 'Sent', { roving: true, tabindex: '-1' }),
          ],
          {
            containerAttrs: { tabindex: '-1' },
            options: { ...options, onMove },
          },
        );
        container.focus();

        return { container, onMove, results };
      };

      it.each<[string, ItemSpec, string | null]>([
        ['the item holding the stop', { tabindex: '0' }, 'b'],
        ['a skipped item holding it', { tabindex: '0', skip: true }, 'b'],
        ['null for a disabled one', { tabindex: '0', disabled: true }, null],
        ['null without a stop', { tabindex: '-1' }, null],
      ])('reports as from %s', (_, stop, from) => {
        const { onMove, results } = renderRoving(stop);

        pressKey('s');

        const move = { action: 'typeahead', from, to: 'c' };
        expect(results.map(named)).toEqual([move]);
        expect(onMove.mock.calls.map(([made]) => named(made))).toEqual([move]);
      });

      it('reports the stop from a control that is not an item', () => {
        const { container, results } = renderRoving({ tabindex: '0' });
        const button = document.createElement('button');
        container.prepend(button);
        button.focus();

        pressKey('s');

        expect(results.map(named)).toEqual([
          { action: 'typeahead', from: 'b', to: 'c' },
        ]);
      });

      it('reports the focused item over the stop', () => {
        const { results } = renderRoving({ tabindex: '0' });
        document.getElementById('a')!.focus();

        pressKey('s');

        expect(results.map(named)).toEqual([
          { action: 'typeahead', from: 'a', to: 'c' },
        ]);
      });

      it('focuses the item holding the stop where it matches', () => {
        const { onMove, results } = renderRoving({
          tabindex: '0',
          typeahead: 'Overview',
        });

        pressKey('o');

        expect(activeId()).toBe('b');
        expect(results.map(named)).toEqual([
          { action: 'typeahead', from: 'b', to: 'b' },
        ]);
        expect(onMove).toHaveBeenCalledOnce();
      });

      it('cycles from the first match, not from the stop', () => {
        const { results } = renderRoving(
          { tabindex: '0' },
          { matchMode: 'cycle' },
        );

        pressKey('d');

        expect(results.map(named)).toEqual([
          { action: 'typeahead', from: 'b', to: 'a' },
        ]);
      });
    });
  });

  describe('onMove', () => {
    it('fires with the action and both endpoints of the move', () => {
      const onMove = vi.fn();
      renderList(mailbox(), { options: { onMove } });
      document.getElementById('c')!.focus();

      pressKey('d');

      expect(onMove).toHaveBeenCalledWith({
        action: 'typeahead',
        from: document.getElementById('c'),
        to: document.getElementById('a'),
      });
    });

    it('stays silent when the match is already focused or nothing matches', () => {
      const onMove = vi.fn();
      renderList(mailbox(), { options: { onMove } });
      document.getElementById('a')!.focus();

      pressKey('d');
      pressKey('x');

      expect(onMove).not.toHaveBeenCalled();
    });
  });

  describe('chaining with keyRove', () => {
    it('keeps focus and the typed prefix during composition', () => {
      vi.spyOn(Date, 'now').mockReturnValue(1000);
      const { results } = renderList(mailbox(), { chainKeyRove: true });
      document.getElementById('c')!.focus();
      pressKey('d');

      const event = pressKey('a', { code: 'KeyA', isComposing: true });

      expect(event.defaultPrevented).toBe(false);
      expect(results[1]).toBeNull();
      expect(activeId()).toBe('a');

      pressKey('a');
      expect(activeId()).toBe('b');
    });

    it('stands down for a printable focus key keyRove claims', () => {
      const cherry = createItem('c', 'Cherry');
      cherry.setAttribute(KEYROVE_ATTR_FOCUS_KEY, 'KeyB');
      renderList(
        [createItem('a', 'Apple'), createItem('b', 'Banana'), cherry],
        { chainKeyRove: true },
      );
      document.getElementById('a')!.focus();

      // physical B is Cherry's focus key: the jump wins over typing "b"
      pressKey('b', { code: 'KeyB' });

      expect(activeId()).toBe('c');
    });

    it('stands down for keys keyRove claims, so bindings never enter the buffer', () => {
      const { results } = renderList(
        [
          createItem('a', 'Apple'),
          createItem('b', 'Banana'),
          createItem('c', 'Notes'),
        ],
        {
          containerAttrs: { [KEYROVE_ATTR_NEXT_KEY]: 'KeyJ' },
          chainKeyRove: true,
        },
      );
      document.getElementById('a')!.focus();

      // physical J is the next-key binding: navigation wins over typing
      pressKey('j', { code: 'KeyJ' });
      expect(activeId()).toBe('b');

      // an unbound letter falls through to typeahead with a clean buffer
      pressKey('n', { code: 'KeyN' });
      expect(activeId()).toBe('c');

      expect(results).toEqual([
        {
          action: 'next',
          from: document.getElementById('a'),
          to: document.getElementById('b'),
          extend: false,
        },
        {
          action: 'typeahead',
          from: document.getElementById('b'),
          to: document.getElementById('c'),
        },
      ]);
    });
  });

  describe('a match that does not take focus', () => {
    it('is a consumed no-op that leaves the roving stop alone', () => {
      const onMove = vi.fn();
      const items = [
        createItem('a', 'Drafts', { roving: true }),
        createItem('b', 'Sent', { roving: true, tabindex: '-1' }),
      ];
      const { results } = renderList(items, { options: { onMove } });
      // Inert or hidden in a browser: focusable by its attributes, and still
      // refusing focus.
      vi.spyOn(items[1], 'focus').mockImplementation(() => {});
      items[0].focus();

      const event = pressKey('s');

      expect(activeId()).toBe('a');
      expect(event.defaultPrevented).toBe(true);
      expect(onMove).not.toHaveBeenCalled();
      expect(results).toEqual([
        { action: 'typeahead', from: items[0], to: null },
      ]);
      expect(items.map((item) => item.getAttribute('tabindex'))).toEqual([
        '0',
        '-1',
      ]);
    });
  });

  describe('a match that refuses focus, with another beyond it', () => {
    it('lands on the next match and puts the passed-over stop back', () => {
      const onMove = vi.fn();
      const items = [
        createItem('a', 'Drafts', { roving: true }),
        createItem('b', 'Sent', { roving: true, tabindex: '-1' }),
        createItem('c', 'Inbox', { roving: true, tabindex: '-1' }),
        createItem('d', 'Spam', { roving: true, tabindex: '-1' }),
      ];
      const { results } = renderList(items, { options: { onMove } });
      vi.spyOn(items[1], 'focus').mockImplementation(() => {});
      items[0].focus();

      pressKey('s');

      expect(activeId()).toBe('d');
      expect(results).toEqual([
        { action: 'typeahead', from: items[0], to: items[3] },
      ]);
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(items.map((item) => item.getAttribute('tabindex'))).toEqual([
        '-1',
        '-1',
        '-1',
        '0',
      ]);
    });
  });

  describe('a run of matches that refuse focus', () => {
    it('reads each label before them once, however many refuse', () => {
      const label = vi.fn((item: Element) => item.textContent!);
      const others = ['Archive', 'Drafts', 'Inbox'].map((name, i) =>
        createItem(`o${i}`, name),
      );
      const refusing = [0, 1, 2, 3].map((i) => createItem(`r${i}`, 'Spam'));
      const items = [...others, ...refusing, createItem('sent', 'Sent')];
      renderList(items, { options: { label } });
      for (const item of refusing) {
        vi.spyOn(item, 'focus').mockImplementation(() => {});
      }
      others[0].focus();

      pressKey('s');

      expect(activeId()).toBe('sent');
      for (const item of others) {
        expect(
          label.mock.calls.filter(([read]) => read === item),
          item.id,
        ).toHaveLength(1);
      }
    });
  });

  describe('across nested groups', () => {
    it("moves the matched item's own group stop and keeps the outer one", () => {
      const inner = document.createElement('div');
      inner.setAttribute(KEYROVE_ATTR_ROOT, '');
      inner.append(
        createItem('b', 'Beta', { roving: true }),
        createItem('c', 'Gamma', { roving: true, tabindex: '-1' }),
      );
      const outer = [
        createItem('a', 'Alpha', { roving: true }),
        inner,
        createItem('d', 'Delta', { roving: true, tabindex: '-1' }),
      ];
      const { container } = renderList(outer);
      document.getElementById('a')!.focus();

      pressKey('g');

      expect(activeId()).toBe('c');
      expect(
        Object.fromEntries(
          Array.from(container.querySelectorAll('[tabindex]')).map((el) => [
            el.id,
            el.getAttribute('tabindex'),
          ]),
        ),
      ).toEqual({ a: '0', b: '-1', c: '0', d: '-1' });
    });
  });

  it.each(slottedCases)(
    'matches slotted items, not the page around them, given the %s and %s',
    (...slottedCase) => {
      const { scope, options } = mountInPageRoot(...slottedCase);
      const typeahead = createTypeahead(options);
      scope.addEventListener('keydown', (e) => typeahead(e as KeyboardEvent));
      byId('a').focus();

      pressKey('b');

      expect(activeId()).toBe('b');
    },
  );
});
