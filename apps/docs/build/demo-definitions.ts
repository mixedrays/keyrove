import type { GroupOptions } from '@mixedrays/keyrove';

import type { IconName } from './icons.ts';

// Shared by build and browser, so no filesystem access and type-only imports.

/** Chained in order, as the pages' `||` chains do. */
export type DemoExtra =
  | 'typeahead'
  | 'selection'
  | 'current-item'
  | 'multi-select'
  | 'palette'
  | 'folds'
  | 'branches'
  | 'rearrange'
  | 'dialog'
  | 'tabs'
  | 'menu-button'
  | 'menubar'
  | 'date-picker'
  | 'feed'
  | 'one-time-code'
  | 'messages'
  | 'month-picker';

/** One icon, or a folder's pair, which `aria-expanded` picks between. */
export type ItemIcon = IconName | { closed: IconName; open: IconName };

type DemoItem = {
  label: string;
  /** Carries `aria-expanded`. */
  expandable: boolean;
};

export type DemoDefinition = {
  /** For a demo described in JavaScript; else attributes configure it. */
  group?: GroupOptions;
  extras?: readonly DemoExtra[];
  /**
   * `'page'` puts page keys on the on-screen keypad, for a demo the arrows
   * don't move. `false` leaves the keypad out, for a demo in a modal dialog,
   * which makes everything outside it inert.
   */
  keypad?: 'page' | false;
  /**
   * Live preview only, and `aria-hidden`, so labels and typeahead are
   * unchanged. Only plain-text items are decorated.
   */
  icons?: Readonly<Record<string, IconName>> | ((item: DemoItem) => ItemIcon);
};

const FOLDERS: Record<string, IconName> = {
  Inbox: 'inbox',
  Drafts: 'drafts',
  Sent: 'sent',
};

const TOOLS: Record<string, IconName> = {
  Move: 'pointer',
  Frame: 'frame',
  Rectangle: 'square',
  Ellipse: 'circle',
  Pen: 'pen',
  Text: 'type',
  Eyedropper: 'pipette',
  Hand: 'hand',
};

// Typeahead is opt-in: on a page that never mentions it, letters doing
// something would surprise.
export const DEMO_DEFINITIONS: Readonly<Record<string, DemoDefinition>> = {
  both: {},
  'command-palette': {
    group: { fieldEdges: true, loop: true },
    extras: ['palette'],
    icons: {
      'New file': 'file-text',
      'Open file…': 'folder-open',
      'Find in files': 'search',
      'Go to line…': 'type',
      'Format document': 'file-code',
      'Toggle sidebar': 'frame',
      'Toggle terminal': 'code',
    },
  },
  'current-item': { extras: ['current-item'] },
  'date-picker': {
    group: {
      items: 'td',
      cols: 7,
      skip: ':not([data-date]), [aria-disabled="true"]',
      keys: { pageUp: 'none', pageDown: 'none' },
    },
    extras: ['date-picker'],
  },
  dialog: { extras: ['dialog'], keypad: false },
  editable: {},
  feed: {
    group: {
      keys: { next: 'PageDown', prev: 'PageUp', home: 'none', end: 'none' },
    },
    extras: ['feed'],
    keypad: 'page',
  },
  'field-edges': {
    icons: { Bold: 'bold', Italic: 'italic' },
  },
  grid: {},
  keys: {
    icons: {
      Bold: 'bold',
      Italic: 'italic',
      Underline: 'underline',
      Link: 'link',
      Code: 'code',
    },
  },
  labels: { extras: ['typeahead'] },
  'landing-grid': {},
  'landing-horizontal': { icons: FOLDERS },
  'landing-loop': { icons: FOLDERS },
  'landing-responsive': {},
  'landing-roving': { icons: FOLDERS },
  'landing-tools': { icons: TOOLS },
  list: {},
  listbox: { extras: ['typeahead', 'selection'] },
  loop: {},
  // Typeahead gets the same object as navigation: the options page's point.
  menu: {
    group: { items: '[role="menuitem"]', loop: true, rovingTabindex: true },
    extras: ['typeahead'],
    icons: {
      'Copy link': 'link',
      'Email a copy': 'mail',
      'Export as PDF': 'file-download',
      'Post to Slack': 'message',
      'Open in Figma': 'pen',
    },
  },
  'menu-button': {
    group: { items: '[role="menuitem"]', loop: true, rovingTabindex: true },
    extras: ['menu-button'],
  },
  menubar: {
    group: {
      root: '[role="menubar"], [role="menu"]',
      items: ':scope > [role="none"] > [role="menuitem"]',
      loop: true,
      rovingTabindex: true,
    },
    extras: ['menubar'],
  },
  messages: {
    group: { items: 'li', rovingTabindex: true, preferred: ':last-child' },
    extras: ['messages'],
  },
  'multi-select': { extras: ['multi-select'] },
  // The reaction buttons already have emoji; only the menu rows get icons.
  nested: {
    icons: {
      Reply: 'reply',
      'Reply in thread': 'message',
      'Copy link': 'link',
      'Pin to channel': 'pin',
      'Delete message': 'trash',
    },
  },
  'one-time-code': { extras: ['one-time-code'] },
  orientation: {},
  panes: {},
  rearrange: { extras: ['rearrange'], icons: TOOLS },
  responsive: {
    group: {
      root: '#months',
      items: 'button',
      cols: 'auto',
      rovingTabindex: true,
    },
    extras: ['month-picker'],
  },
  roving: {
    icons: {
      Backlog: 'circle-dashed',
      'To do': 'circle',
      Blocked: 'circle-slash',
      Review: 'circle-dot',
      Done: 'circle-check',
      Archived: 'archive',
    },
  },
  rtl: {},
  sidebar: { extras: ['folds'] },
  skip: {
    icons: {
      'quarterly-report.pdf': 'file-text',
      'budget-v3-final-FINAL.xlsx': 'file-spreadsheet',
      'roadmap.md': 'file-code',
      'design-review.fig': 'pen',
      'pension-fund.xls': 'file-spreadsheet',
    },
  },
  'tab-dialog': { extras: ['dialog'], keypad: false },
  tabs: {
    group: {
      items: '[role="tab"]',
      orientation: 'horizontal',
      loop: true,
      rovingTabindex: true,
      preferred: '[aria-selected="true"]',
    },
    extras: ['tabs'],
  },
  tools: { icons: TOOLS },
  // Rows in a closed folder are still items; `skip` keeps moves off them.
  tree: {
    group: {
      items: '[role="treeitem"]',
      skip: '[hidden] [role="treeitem"]',
      rovingTabindex: true,
    },
    extras: ['typeahead', 'branches'],
    icons: ({ label, expandable }) =>
      expandable
        ? { closed: 'folder', open: 'folder-open' }
        : label.endsWith('.json')
          ? 'file-json'
          : /\.(tsx?|css)$/.test(label)
            ? 'file-code'
            : 'file-text',
  },
  typeahead: { extras: ['typeahead'] },
};

export const demoDefinition = (name: string): DemoDefinition => {
  if (!Object.hasOwn(DEMO_DEFINITIONS, name)) {
    throw new Error(
      `[docs] no demo named "${name}" in build/demo-definitions.ts.`,
    );
  }

  return DEMO_DEFINITIONS[name];
};
