export const placeStop = (items: Element[], stop: Element | null): void => {
  for (const item of items) {
    const tabindex = item === stop ? '0' : '-1';

    if (item.getAttribute('tabindex') !== tabindex) {
      item.setAttribute('tabindex', tabindex);
    }
  }
};

// Returns an undo that restores both `tabindex` values, absent included, unless
// `followFocus` has since moved the stop on from `to`.
export const carryStop = (from: Element, to: Element): (() => void) => {
  const before = [from, to].map(
    (element) => [element, element.getAttribute('tabindex')] as const,
  );

  from.setAttribute('tabindex', '-1');
  to.setAttribute('tabindex', '0');

  return () => {
    if (to.getAttribute('tabindex') !== '0') return;

    for (const [element, value] of before) {
      if (value === null) element.removeAttribute('tabindex');
      else element.setAttribute('tabindex', value);
    }
  };
};
