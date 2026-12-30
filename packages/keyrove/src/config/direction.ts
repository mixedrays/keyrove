import { shadowHost } from '../nesting.js';

// A shadow root has no box or style; its children lay out as the host's.
export const boxOf = (root: Element): Element => shadowHost(root) ?? root;

// `dir` first, as the DOM resolves it and jsdom can read it; `dir="auto"`
// needs the browser, so it falls through to the computed style.
export const isRtl = (root: Element): boolean => {
  const box = boxOf(root);
  const dir = box.closest('[dir]')?.getAttribute('dir')?.toLowerCase();

  if (dir === 'rtl' || dir === 'ltr') return dir === 'rtl';

  return (
    typeof getComputedStyle !== 'undefined' &&
    getComputedStyle(box).direction === 'rtl'
  );
};
