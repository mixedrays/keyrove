import {
  KEYROVE_ATTR_FOCUS_KEY,
  KEYROVE_ATTR_ITEM,
  KEYROVE_ATTR_ROOT,
  KEYROVE_ATTR_SKIP,
  type GroupOptions,
  type KeyRoveOptions,
  captureFocus,
  createTypeahead,
  followFocus,
  initRovingTabindex,
  keyRove,
  matchesCombo,
  rove,
  treeBranch,
} from '@mixedrays/keyrove';

import { demoDefinition, type DemoExtra } from '../build/demo-definitions.ts';
import { wireKeypad } from './keypad.ts';
import { isShown } from './lib/utils.ts';
import { createReadout, keyLabel, type Readout } from './readout.ts';

// Builds no DOM: markup is stamped at build time (build/demos.ts), so this
// wires only listeners and the readout. React never draws the demo itself.

/** A keydown handler with keyrove's contract: truthy when it claimed the key. */
type Handler = (e: KeyboardEvent) => unknown;

/**
 * The listbox page's snippet made live, and the current item page's with the
 * two callbacks. Returns the keydown half to chain.
 */
const wireSelection = (
  surface: HTMLElement,
  readout: Readout,
  signal: AbortSignal,
  onCurrent?: (option: Element) => void,
  onSelect?: (option: Element) => void,
): Handler => {
  const OPTION = '[role="option"]';
  const config = { preferred: '[aria-selected="true"]' };

  const select = (option: Element) => {
    for (const each of surface.querySelectorAll(OPTION)) {
      each.setAttribute('aria-selected', String(each === option));
    }
    onSelect?.(option);
  };

  const follow = (e: FocusEvent) => {
    const option = followFocus(e, config);
    if (option) onCurrent?.(option);
  };

  surface.addEventListener('focusin', follow, { signal });
  surface.addEventListener('focusout', follow, { signal });

  surface.addEventListener(
    'click',
    (e) => {
      const option = (e.target as Element).closest(OPTION);
      if (!option) return;

      select(option);

      // No key to name: the pointer did this one.
      readout.widget(option, '', 'selected');
    },
    { signal },
  );

  return (e) => {
    if (!matchesCombo(e, 'Space, Enter')) return null;

    const option = (e.target as Element).closest(OPTION);
    if (!option) return null;

    e.preventDefault();
    select(option);
    readout.widget(option, keyLabel(e), 'selected');

    return option;
  };
};

const wireMultiSelect = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const OPTION = '[role="option"]';
  const SELECTED = '[aria-selected="true"]';
  let anchor: Element | null = null;

  const pick = (option: Element, extend: boolean, key = '') => {
    if (extend) {
      anchor ??= surface.querySelector(SELECTED) ?? option;
      const options = [...surface.querySelectorAll(OPTION)];
      const [first, last] = [
        options.indexOf(anchor),
        options.indexOf(option),
      ].sort((a, b) => a - b);
      options.forEach((each, i) => {
        each.setAttribute('aria-selected', String(i >= first && i <= last));
      });
      readout.widget(option, key, 'selected range');
    } else {
      anchor = option;
      const selected = !option.matches(SELECTED);
      option.setAttribute('aria-selected', String(selected));
      readout.widget(option, key, selected ? 'selected' : 'deselected');
    }
  };

  const follow = (e: FocusEvent) => followFocus(e, { preferred: SELECTED });
  surface.addEventListener('focusin', follow, { signal });
  surface.addEventListener('focusout', follow, { signal });
  surface.addEventListener(
    'click',
    (e) => {
      const option = (e.target as Element).closest(OPTION);
      if (option) pick(option, e.shiftKey);
    },
    { signal },
  );

  return (e) => {
    const move = keyRove(e, { ...group, onMove: readout.move });
    if (move?.extend && move.to) {
      anchor ??= move.from;
      pick(move.to, true, keyLabel(e));
    }
    if (move || !matchesCombo(e, 'Space, Enter, Shift+Space')) return move;

    const option = (e.target as Element).closest(OPTION);
    if (!option) return null;

    e.preventDefault();
    if (!e.repeat) pick(option, e.shiftKey, keyLabel(e));
    return option;
  };
};

const wireCurrentItem = (
  surface: HTMLElement,
  readout: Readout,
  signal: AbortSignal,
): Handler => {
  const showIn = (id: string) => (option: Element) => {
    surface.querySelector(id)!.textContent = option.textContent;
  };

  return wireSelection(
    surface,
    readout,
    signal,
    showIn('#previewed-theme'),
    showIn('#used-theme'),
  );
};

/**
 * The command palette page's snippet made live. Focus stays in the field, so
 * it calls `keyRove` itself. Returns the keydown half to chain.
 */
const wirePalette = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const input = surface.querySelector('input')!;
  const list = surface.querySelector('ul')!;
  const commands = list.querySelectorAll('li');

  let current = list.querySelector('[aria-selected="true"]');

  const setCurrent = (command: Element | null) => {
    current?.setAttribute('aria-selected', 'false');
    command?.setAttribute('aria-selected', 'true');
    command?.scrollIntoView({ block: 'nearest' });
    input.setAttribute('aria-activedescendant', command?.id ?? '');
    current = command;
  };

  input.addEventListener(
    'input',
    () => {
      const query = input.value.trim().toLowerCase();

      for (const command of commands) {
        command.hidden = !command.textContent.toLowerCase().includes(query);
      }
      setCurrent(rove(surface, 'home', { focus: false })?.to ?? null);
    },
    { signal },
  );

  // A press on a command would take focus from the field.
  list.addEventListener('mousedown', (e) => e.preventDefault(), { signal });

  list.addEventListener(
    'click',
    (e) => {
      const command = (e.target as Element).closest('li');
      if (!command) return;

      setCurrent(command);

      // No key to name: the pointer did this one.
      readout.widget(command, '', 'ran');
    },
    { signal },
  );

  return (e) => {
    const move = keyRove(e, {
      ...group,
      from: current,
      focus: false,
      onMove: (made) => {
        setCurrent(made.to);
        readout.move(made);
      },
    });

    if (move) return move;
    if (!current || e.isComposing || !matchesCombo(e, 'Enter')) return null;

    e.preventDefault();
    readout.widget(current, keyLabel(e), 'ran');

    return current;
  };
};

/**
 * The sidebar page's snippet made live. Enter and Space click the folder
 * button. Returns the keydown half to chain.
 */
const wireFolds = (
  surface: HTMLElement,
  readout: Readout,
  signal: AbortSignal,
): Handler => {
  const setOpen = (folder: Element, open: boolean) => {
    folder.setAttribute('aria-expanded', String(open));

    const group = folder.nextElementSibling;
    if (group instanceof HTMLElement) group.hidden = !open;

    for (const item of surface.querySelectorAll(`[${KEYROVE_ATTR_ITEM}]`)) {
      item.toggleAttribute(KEYROVE_ATTR_SKIP, !!item.closest('[hidden]'));
    }
  };

  surface.addEventListener(
    'click',
    (e) => {
      const folder = (e.target as Element).closest('[aria-expanded]');
      if (!folder) return;

      const open = folder.getAttribute('aria-expanded') === 'false';
      setOpen(folder, open);

      // No key to name: the click did this, whatever set it off.
      readout.widget(folder, '', open ? 'expanded' : 'collapsed');
    },
    { signal },
  );

  return (e) => {
    const open = matchesCombo(e, 'ArrowRight');
    if (!open && !matchesCombo(e, 'ArrowLeft')) return null;

    // A key that would change nothing is left to the browser.
    const folder = e.target as Element;
    if (folder.getAttribute('aria-expanded') !== String(!open)) return null;

    e.preventDefault();
    setOpen(folder, open);
    readout.widget(folder, keyLabel(e), open ? 'expanded' : 'collapsed');

    return folder;
  };
};

/**
 * The tree page's snippet made live. A key with nothing to do is left to the
 * browser, as the handlers before it do. Returns the keydown half to chain.
 */
const wireTree = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const toggle = (item: Element, open: boolean) => {
    const owned = document.getElementById(item.getAttribute('aria-owns') ?? '');
    if (!owned) return;

    item.setAttribute('aria-expanded', String(open));
    owned.hidden = !open;
  };

  surface.addEventListener('focusin', (e) => followFocus(e, group), {
    signal,
  });

  surface.addEventListener(
    'click',
    (e) => {
      const folder = (e.target as Element).closest('[aria-expanded]');
      if (!folder) return;

      const open = folder.getAttribute('aria-expanded') === 'false';
      toggle(folder, open);

      // No key to name: the pointer did this one.
      readout.widget(folder, '', open ? 'expanded' : 'collapsed');
    },
    { signal },
  );

  return (e) =>
    treeBranch(e, {
      ...group,
      onMove: readout.move,
      onToggle: (item, open) => {
        toggle(item, open);
        readout.widget(item, keyLabel(e), open ? 'expanded' : 'collapsed');
      },
    });
};

/**
 * The rearrangeable lists page's snippet made live. Alt+↑ and Alt+↓ reorder,
 * and a click, Enter or Space moves the tool to the other list. Returns the
 * keydown half to chain.
 */
const wireRearrange = (
  surface: HTMLElement,
  readout: Readout,
  signal: AbortSignal,
): Handler => {
  const lists = surface.querySelectorAll(`[${KEYROVE_ATTR_ROOT}]`);

  const move = (place: () => void) => {
    const restore = captureFocus(surface);
    place();
    for (const list of lists) initRovingTabindex(list);
    restore();
  };

  surface.addEventListener('focusin', (e) => followFocus(e), { signal });

  surface.addEventListener(
    'click',
    (e) => {
      const row = (e.target as Element).closest('li');
      const other = Array.from(lists).find(
        (list) => list !== row?.parentElement,
      );
      if (!row || !other) return;

      move(() => other.append(row));

      // No key to name: the click did this, whatever set it off.
      readout.widget(row, '', `moved to ${other.getAttribute('aria-label')}`);
    },
    { signal },
  );

  return (e) => {
    const up = matchesCombo(e, 'alt+ArrowUp');
    if (!up && !matchesCombo(e, 'alt+ArrowDown')) return null;

    const row = (e.target as Element).closest('li');
    const sibling = up ? row?.previousElementSibling : row?.nextElementSibling;
    if (!row || !sibling) return null;

    e.preventDefault();
    move(() => (up ? sibling.before(row) : sibling.after(row)));
    readout.widget(row, keyLabel(e), up ? 'moved up' : 'moved down');

    return row;
  };
};

/** The dialog snippets made live, one dialog to a demo. Claims no key. */
const wireDialog = (surface: HTMLElement, signal: AbortSignal): Handler => {
  const dialog = surface.querySelector('dialog');

  surface.addEventListener('focusin', (e) => followFocus(e), { signal });

  surface
    .querySelector('[id$="-open"]')
    ?.addEventListener('click', () => dialog?.showModal(), { signal });
  surface
    .querySelector('[id$="-cancel"]')
    ?.addEventListener('click', () => dialog?.close(), { signal });

  return () => null;
};

/**
 * The tabs page's snippet made live. Selects on every move, so it calls
 * `keyRove` itself. Returns the keydown half to chain.
 */
const wireTabs = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const TAB = '[role="tab"]';
  const tabs = surface.querySelector<HTMLElement>('[role="tablist"]')!;

  const select = (selected: Element) => {
    for (const tab of tabs.querySelectorAll(TAB)) {
      const panel = document.getElementById(
        tab.getAttribute('aria-controls')!,
      )!;

      tab.setAttribute('aria-selected', String(tab === selected));
      panel.hidden = tab !== selected;
    }
  };

  tabs.addEventListener('focusin', (e) => followFocus(e, group), { signal });
  tabs.addEventListener('focusout', (e) => followFocus(e, group), { signal });

  tabs.addEventListener(
    'click',
    (e) => {
      const tab = (e.target as Element).closest<HTMLElement>(TAB);
      if (!tab) return;

      tab.focus();
      select(tab);

      // No key to name: the click did this, whatever set it off.
      readout.widget(tab, '', 'selected');
    },
    { signal },
  );

  initRovingTabindex(tabs, group);

  return (e) => {
    // The page listens on the tab list, so a panel's arrows stay its own.
    if (!tabs.contains(e.target as Element)) return null;

    return keyRove(e, {
      ...group,
      onMove: (move) => {
        select(move.to);
        readout.move(move);
      },
    });
  };
};

/**
 * The menu button page's snippet made live. The arrows open the menu from its
 * button, so it calls `keyRove` itself. Returns the keydown half to chain.
 */
const wireMenuButton = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const button = surface.querySelector<HTMLElement>('[aria-haspopup]')!;
  const menu = surface.querySelector<HTMLElement>('[role="menu"]')!;

  const setOpen = (isOpen: boolean) => {
    menu.hidden = !isOpen;
    button.setAttribute('aria-expanded', String(isOpen));
  };

  const open = (end: 'home' | 'end') => {
    setOpen(true);
    rove(menu, end, group);
  };

  const close = (options?: FocusOptions) => {
    button.focus(options);
    setOpen(false);
  };

  button.addEventListener(
    'click',
    () => {
      const opening = menu.hidden;
      if (opening) open('home');
      else close();

      // No key to name: the click did this, whatever set it off.
      readout.widget(button, '', opening ? 'opened' : 'closed');
    },
    { signal },
  );

  menu.addEventListener(
    'click',
    (e) => {
      const item = (e.target as Element).closest('[role="menuitem"]');
      if (!item) return;

      close();
      readout.widget(item, '', 'picked');
    },
    { signal },
  );

  surface.addEventListener(
    'focusout',
    (e) => {
      const next = e.relatedTarget as Node | null;
      if (next && !surface.contains(next)) setOpen(false);
    },
    { signal },
  );

  document.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target as Element;
      // The on-screen keys stand in for a keyboard, so they aren't outside.
      if (target.closest('.demo-keypad')) return;
      if (menu.hidden || button.contains(target) || menu.contains(target)) {
        return;
      }

      close({ preventScroll: true });
    },
    { signal },
  );

  surface.addEventListener('mousedown', (e) => e.preventDefault(), { signal });

  initRovingTabindex(menu, group);

  return (e) => {
    if (e.repeat && e.key === 'Enter') {
      e.preventDefault();
      readout.widget(button, keyLabel(e), menu.hidden ? 'closed' : 'opened');

      return button;
    }

    if (menu.contains(e.target as Element)) {
      const move = keyRove(e, { ...group, onMove: readout.move });
      if (move) return move;
    } else {
      const down = matchesCombo(e, 'ArrowDown');

      if (down || matchesCombo(e, 'ArrowUp')) {
        e.preventDefault();
        open(down ? 'home' : 'end');
        readout.widget(button, keyLabel(e), 'opened');

        return button;
      }
    }

    if (menu.hidden) return null;

    if (matchesCombo(e, 'Escape')) {
      e.preventDefault();
      close();
      readout.widget(button, keyLabel(e), 'closed');

      return button;
    }

    // Left to the browser, which moves on from the button.
    if (matchesCombo(e, 'Tab, shift+Tab')) close();

    return null;
  };
};

/**
 * The menubar page's snippet made live. An arrow that leaves a submenu moves
 * the menubar, so it calls `keyRove` itself. Returns the keydown half to chain.
 */
const wireMenubar = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const opened = () =>
    surface.querySelector<HTMLElement>('[aria-expanded="true"]');
  const submenuOf = (item: Element) => item.nextElementSibling as HTMLElement;

  const show = (shown: Element | null) => {
    for (const item of surface.querySelectorAll('[aria-haspopup]')) {
      item.setAttribute('aria-expanded', String(item === shown));
      submenuOf(item).hidden = item !== shown;
    }
  };

  const open = (item: Element, end: 'home' | 'end') => {
    show(item);
    rove(submenuOf(item), end, group);
  };

  const close = (options?: FocusOptions) => {
    opened()?.focus(options);
    show(null);
  };

  surface.addEventListener(
    'click',
    (e) => {
      const item = (e.target as Element).closest('[role="menuitem"]');
      if (!item) return;

      const isParent = item.hasAttribute('aria-haspopup');
      const opening =
        isParent && !submenuOf(item).contains(document.activeElement);
      if (opening) open(item, 'home');
      else close();

      // No key to name: the click did this, whatever set it off.
      readout.widget(
        item,
        '',
        opening ? 'opened' : isParent ? 'closed' : 'picked',
      );
    },
    { signal },
  );

  surface.addEventListener('focusin', (e) => followFocus(e, group), { signal });
  surface.addEventListener(
    'focusout',
    (e) => {
      const next = e.relatedTarget as Node | null;
      if (next && !surface.contains(next)) show(null);
    },
    { signal },
  );

  document.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target as Element;
      // The on-screen keys stand in for a keyboard, so they aren't outside.
      if (target.closest('.demo-keypad') || surface.contains(target)) return;

      close({ preventScroll: true });
    },
    { signal },
  );

  surface.addEventListener('mousedown', (e) => e.preventDefault(), { signal });

  initRovingTabindex(surface, group);
  for (const submenu of surface.querySelectorAll('[role="menu"]')) {
    initRovingTabindex(submenu, group);
  }

  return (e) => {
    const current = opened();

    if (e.repeat && e.key === 'Enter') {
      const item = current ?? (e.target as Element);
      e.preventDefault();
      readout.widget(item, keyLabel(e), current ? 'opened' : 'closed');

      return item;
    }

    const config: KeyRoveOptions = {
      ...group,
      onMove: (move) => {
        if (current && !move.to.closest('[role="menu"]')) show(move.to);
        readout.move(move);
      },
    };
    const move =
      keyRove(e, config) ||
      keyRove(e, { ...config, root: '[role="menubar"]', from: current });
    if (move) return move;

    const item = (e.target as Element).closest('[aria-haspopup]');
    const down = matchesCombo(e, 'ArrowDown');

    if (item && (down || matchesCombo(e, 'ArrowUp'))) {
      e.preventDefault();
      open(item, down ? 'home' : 'end');
      readout.widget(item, keyLabel(e), 'opened');

      return item;
    }

    if (current && matchesCombo(e, 'Escape')) {
      e.preventDefault();
      close();
      readout.widget(current, keyLabel(e), 'closed');

      return current;
    }

    // Left to the browser, which moves on from the menubar item.
    if (matchesCombo(e, 'Tab, shift+Tab')) close();

    return null;
  };
};

/**
 * The date picker page's snippet made live. A move that found no day turns the
 * month, so it calls `keyRove` itself. Returns the keydown half to chain.
 */
const wireDatePicker = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const grid = surface.querySelector('table')!;
  const heading = surface.querySelector('p')!;
  const [previous, following] = surface.querySelectorAll('button');

  const DAYS: Record<string, number> = {
    next: 1,
    prev: -1,
    nextRow: 7,
    prevRow: -7,
  };

  const monthName = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const iso = (year: number, month: number, day: number) =>
    new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);

  const addDays = (date: string, days: number) => {
    const [year, month, day] = date.split('-').map(Number);
    return iso(year, month, day + days);
  };

  const addMonths = (date: string, months: number) => {
    const [year, month, day] = date.split('-').map(Number);
    const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
    return iso(year, month + months, Math.min(day, last));
  };

  const now = new Date();
  const today = iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const min = addMonths(today, -3);
  const max = addMonths(today, 3);
  let selected = '';

  const monthOf = (date: string) => date.slice(0, 7);
  const dayCell = (date: string) =>
    grid.querySelector<HTMLElement>(`[data-date="${date}"]`);
  const current = () =>
    grid.querySelector<HTMLElement>('[tabindex="0"]')!.dataset.date!;

  const render = (date: string) => {
    const month = monthOf(date);
    const end = addMonths(`${month}-01`, 1);
    let day = addDays(`${month}-01`, -new Date(`${month}-01`).getUTCDay());

    heading.textContent = monthName.format(new Date(date));
    previous.setAttribute('aria-disabled', String(month === monthOf(min)));
    following.setAttribute('aria-disabled', String(month === monthOf(max)));

    const body = grid.tBodies[0];
    body.replaceChildren();

    while (day < end) {
      const row = body.insertRow();

      for (let i = 0; i < 7; i++, day = addDays(day, 1)) {
        const cell = row.insertCell();
        if (monthOf(day) !== month) continue;

        cell.dataset.date = day;
        cell.textContent = String(Number(day.slice(8)));
        if (day === today) cell.setAttribute('aria-current', 'date');
        if (day === selected) cell.setAttribute('aria-selected', 'true');
        if (day < min || day > max) {
          cell.setAttribute('aria-disabled', 'true');
        } else {
          cell.dataset.keyroveRovingTabindex = '';
          cell.tabIndex = day === date ? 0 : -1;
        }
      }
    }
  };

  const goTo = (date: string) => {
    if (!dayCell(date)) render(date);
    const cell = dayCell(date)!;
    cell.focus();

    return cell;
  };

  const inMonths = (months: number) => {
    const date = addMonths(current(), months);
    return date < min ? min : date > max ? max : date;
  };

  const select = (date: string) => {
    selected = date;
    grid.querySelector('[aria-selected]')?.removeAttribute('aria-selected');
    const cell = goTo(date);
    cell.setAttribute('aria-selected', 'true');

    return cell;
  };

  const turn = (button: Element, months: number) => {
    if (button.getAttribute('aria-disabled') === 'true') return;

    const date = inMonths(months);
    const hadFocus = grid.contains(document.activeElement);
    render(date);
    if (hadFocus) goTo(date);

    // No key to name: the click did this, whatever set it off.
    readout.widget(heading, '', 'showing');
  };

  grid.addEventListener('focusin', (e) => followFocus(e, group), { signal });
  surface.addEventListener('mousedown', (e) => e.preventDefault(), { signal });

  grid.addEventListener(
    'click',
    (e) => {
      const cell = (e.target as Element).closest<HTMLElement>(
        '[data-date]:not([aria-disabled])',
      );
      if (!cell) return;

      // No key to name: the pointer did this one.
      readout.widget(select(cell.dataset.date!), '', 'selected');
    },
    { signal },
  );

  previous.addEventListener('click', () => turn(previous, -1), { signal });
  following.addEventListener('click', () => turn(following, 1), { signal });

  render(today);

  return (e) => {
    // The page listens on the grid, so the month buttons keep their keys.
    if (!grid.contains(e.target as Element)) return null;

    const move = keyRove(e, { ...group, onMove: readout.move });

    if (move) {
      const days = DAYS[move.action];
      if (move.to || !days) return move;

      const date = addDays(current(), days);
      if (date < min || date > max) return move;

      readout.widget(goTo(date), keyLabel(e), heading.textContent);

      return move;
    }

    const back = matchesCombo(e, 'PageUp');

    if (back || matchesCombo(e, 'PageDown')) {
      e.preventDefault();
      const cell = goTo(inMonths(back ? -1 : 1));
      readout.widget(cell, keyLabel(e), heading.textContent);

      return cell;
    }

    if (matchesCombo(e, 'Enter, Space')) {
      e.preventDefault();
      const cell = e.repeat ? dayCell(current())! : select(current());
      readout.widget(cell, keyLabel(e), 'selected');

      return cell;
    }

    return null;
  };
};

/**
 * The custom keys page's feed snippet made live. Its focus keys name elements,
 * so it calls `keyRove` itself. Returns the keydown half to chain.
 */
const wireFeed = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
): Handler => {
  const feed = surface.querySelector('[role="feed"]')!;
  const focusKeys = {
    'ctrl+Home': surface.querySelector('#post-update')!,
    'ctrl+End': surface.querySelector('#email-settings')!,
  };

  return (e) => {
    // The page listens on the feed, so the buttons around it keep their keys.
    if (!feed.contains(e.target as Element)) return null;

    return keyRove(e, { ...group, focusKeys, onMove: readout.move });
  };
};

/**
 * The editable targets page's one-time code snippet made live. Returns the
 * keydown half to chain.
 */
const wireOneTimeCode = (
  surface: HTMLElement,
  readout: Readout,
  signal: AbortSignal,
): Handler => {
  const fields = Array.from(surface.querySelectorAll('input'));
  const digitsIn = (text: string) =>
    text.normalize('NFKC').replace(/\D/g, '').slice(0, fields.length);

  const enter = (field: HTMLInputElement, text: string) => {
    const digits = digitsIn(text);
    const start = digits.length < fields.length ? fields.indexOf(field) : 0;
    const filled = fields.slice(start, start + digits.length);

    field.value = digitsIn(field.value).charAt(0);
    if (!filled.length) return;

    filled.forEach((each, i) => (each.value = digits[i]));
    const last = filled.at(-1)!;
    last.focus();
    const next = rove(surface, 'next')?.to;

    // No key to name: the text did this, typed, pasted or filled in.
    readout.widget(next ?? last, '', next ? 'next' : 'filled');
  };

  const onInput = (e: Event) => {
    const field = e.target as HTMLInputElement;
    const { isComposing, data } = e as InputEvent;
    if (!isComposing) enter(field, data ?? field.value);
  };

  surface.addEventListener('input', onInput, { signal });
  surface.addEventListener('compositionend', onInput, { signal });

  surface.addEventListener(
    'paste',
    (e) => {
      e.preventDefault();
      enter(
        e.target as HTMLInputElement,
        e.clipboardData?.getData('text') ?? '',
      );
    },
    { signal },
  );

  return (e) => {
    if (e.isComposing) return null;

    const field = e.target as HTMLInputElement;
    if (e.key !== 'Backspace' || field.selectionEnd !== 0) return null;

    e.preventDefault();

    return rove(surface, 'prev', {
      onMove: (move) => {
        (move.to as HTMLInputElement).value = '';
        readout.move(move);
      },
    });
  };
};

/**
 * The roving tabindex page's message list snippet made live. Returns the
 * keydown half to chain.
 */
const wireMessages = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const messages = surface.querySelector('ul')!;
  const form = surface.querySelector('form')!;
  const field = form.querySelector('input')!;

  messages.addEventListener('focusin', (e) => followFocus(e, group), {
    signal,
  });
  messages.addEventListener('focusout', (e) => followFocus(e, group), {
    signal,
  });

  form.addEventListener(
    'submit',
    (e) => {
      e.preventDefault();
      field.focus();

      const text = field.value.trim();
      if (!text) return;

      const message = document.createElement('li');
      const author = document.createElement('strong');
      author.textContent = 'You';
      message.append(author, ` ${text}`);
      messages.append(message);
      initRovingTabindex(messages, group);
      field.value = '';

      // No key to name: a press on the button sends too.
      readout.widget(message, '', 'sent');
    },
    { signal },
  );

  initRovingTabindex(messages, group);

  return (e) => {
    // The page listens on the list, so an arrow on the button stays its own.
    if (!messages.contains(e.target as Element)) return null;

    return keyRove(e, { ...group, onMove: readout.move });
  };
};

/**
 * The responsive grid page's month picker made live. Returns the keydown half
 * to chain.
 */
const wireMonthPicker = (
  surface: HTMLElement,
  readout: Readout,
  group: GroupOptions,
  signal: AbortSignal,
): Handler => {
  const months = surface.querySelector<HTMLElement>('#months')!;

  months.addEventListener('focusin', (e) => followFocus(e, group), { signal });

  months.addEventListener(
    'click',
    (e) => {
      const selected = (e.target as Element).closest('button');
      if (!selected) return;

      selected.focus();
      for (const month of months.querySelectorAll('button')) {
        month.setAttribute('aria-pressed', String(month === selected));
      }

      // No key to name: the click did this, whatever set it off.
      readout.widget(selected, '', 'selected');
    },
    { signal },
  );

  initRovingTabindex(months, group);

  return () => null;
};

const EXTRAS: Record<
  DemoExtra,
  (
    surface: HTMLElement,
    readout: Readout,
    group: GroupOptions,
    signal: AbortSignal,
  ) => Handler
> = {
  // The same group as navigation: the options page's point.
  typeahead: (_surface, readout, group) =>
    createTypeahead({ ...group, onMove: readout.move }),
  selection: (surface, readout, _group, signal) =>
    wireSelection(surface, readout, signal),
  'current-item': (surface, readout, _group, signal) =>
    wireCurrentItem(surface, readout, signal),
  'multi-select': wireMultiSelect,
  palette: wirePalette,
  folds: (surface, readout, _group, signal) =>
    wireFolds(surface, readout, signal),
  branches: (surface, readout, group, signal) =>
    wireTree(surface, readout, group, signal),
  rearrange: (surface, readout, _group, signal) =>
    wireRearrange(surface, readout, signal),
  dialog: (surface, _readout, _group, signal) => wireDialog(surface, signal),
  tabs: wireTabs,
  'menu-button': wireMenuButton,
  menubar: wireMenubar,
  'date-picker': wireDatePicker,
  feed: wireFeed,
  'one-time-code': (surface, readout, _group, signal) =>
    wireOneTimeCode(surface, readout, signal),
  messages: wireMessages,
  'month-picker': wireMonthPicker,
};

/** Extras that call `keyRove` themselves. */
const NAVIGATES = new Set<DemoExtra>([
  'date-picker',
  'feed',
  'menu-button',
  'menubar',
  'messages',
  'multi-select',
  'palette',
  'tabs',
]);

/**
 * Nested items are passed over while the surface has its own, so the nested
 * demo opens on the menu: the inner group's keys aren't introduced yet.
 */
const entryPoint = (surface: HTMLElement, { items: named }: GroupOptions) => {
  // A closed menu's items can't take focus; its button can.
  const opener =
    surface.querySelector<HTMLElement>('[aria-haspopup][tabindex="0"]') ??
    surface.querySelector<HTMLElement>('[aria-haspopup]');
  if (opener) return opener;

  // A group described in JavaScript has no attribute to look for.
  const selector =
    typeof named === 'string'
      ? named
      : `[${KEYROVE_ATTR_ITEM}]:not([${KEYROVE_ATTR_SKIP}])`;

  const items = Array.from(
    surface.querySelectorAll<HTMLElement>(`${selector}:not([disabled])`),
  );

  const isNested = (item: HTMLElement) => {
    const root = item.closest(`[${KEYROVE_ATTR_ROOT}]`);

    return root !== null && root !== surface;
  };

  const own = items.filter((item) => !isNested(item));
  const candidates = own.length > 0 ? own : items;

  return (
    // Its items never take focus: they are the field's active descendants.
    surface.querySelector<HTMLElement>('[role="combobox"]') ??
    candidates.find((item) => item.getAttribute('tabindex') === '0') ??
    candidates[0] ??
    surface.querySelector<HTMLElement>(`[${KEYROVE_ATTR_FOCUS_KEY}]`)
  );
};

const LIVE_DEMO = '[data-demo], .hero-demo';

/** The keys that bring the opening demo into play from the page. */
const ARRIVAL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
]);

/** Whether all of `element` is on screen. */
const inView = (element: HTMLElement) => {
  // In a closed dialog it has an empty box, which reads as on screen.
  if (!isShown(element)) return false;

  const { top, bottom } = element.getBoundingClientRect();

  return top >= 0 && bottom <= window.innerHeight;
};

/**
 * Hands a bare navigation key to the `entry` element while nothing holds focus
 * and that element is in view. Taking focus on load sent the first Tab through
 * the demo and started screen readers mid-page.
 */
export const focusOnArrival = (
  demo: HTMLElement,
  entry: () => HTMLElement | null,
  signal: AbortSignal,
) => {
  if (document.querySelector(LIVE_DEMO) !== demo) return;

  document.addEventListener(
    'keydown',
    (e) => {
      const unclaimed =
        !document.activeElement || document.activeElement === document.body;
      const bare = !(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey);
      if (
        e.defaultPrevented ||
        !unclaimed ||
        !bare ||
        !ARRIVAL_KEYS.has(e.key)
      ) {
        return;
      }

      const item = entry();
      if (!item || !inView(item)) return;

      e.preventDefault();
      item.focus();
    },
    { signal },
  );
};

/** Listeners come off when `signal` aborts. Throws on unstamped markup. */
export const mountDemo = (demo: HTMLElement, signal: AbortSignal) => {
  const { group = {}, extras = [] } = demoDefinition(demo.dataset.demo ?? '');
  const surface = demo.querySelector<HTMLElement>(
    ':scope > .demo-panel-preview > .demo-surface',
  );
  if (!surface) {
    throw new Error(`[docs] the "${demo.dataset.demo}" demo has no surface.`);
  }

  const entry = () => entryPoint(surface, group);
  focusOnArrival(demo, entry, signal);

  const readout = createReadout(demo, surface, signal);
  wireKeypad(demo, surface, entry, signal);
  const handlers: Handler[] = extras.map((extra) =>
    EXTRAS[extra](surface, readout, group, signal),
  );
  if (!extras.some((extra) => NAVIGATES.has(extra))) {
    handlers.unshift((e) => keyRove(e, { ...group, onMove: readout.move }));
  }

  // One listener serves nested roots too: keyrove resolves from the target.
  surface.addEventListener(
    'keydown',
    (e) => {
      // The pages' `||` chain, keeping the claim for the readout.
      let claimed: unknown = null;
      for (const handle of handlers) {
        claimed = handle(e);
        if (claimed) break;
      }

      readout.keydown(e, claimed);
    },
    { signal },
  );
};
