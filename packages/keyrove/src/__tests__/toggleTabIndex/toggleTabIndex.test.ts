import { describe, it, expect } from 'vitest';
import { toggleTabIndex } from '../../toggleTabIndex';

describe('toggleTabIndex', () => {
  const buildTree = () => {
    const root = document.createElement('div');
    root.setAttribute('tabindex', '-1');
    const child = document.createElement('button');
    child.setAttribute('tabindex', '-1');
    root.append(child);

    return { root, child };
  };

  it('does nothing when the root is null', () => {
    expect(() => toggleTabIndex({ root: null, isActive: true })).not.toThrow();
  });

  it('deactivates the root', () => {
    const { root } = buildTree();
    root.setAttribute('tabindex', '0');

    toggleTabIndex({ root, isActive: false });

    expect(root.getAttribute('tabindex')).toBe('-1');
  });

  it('leaves consumer tabindex on descendants untouched', () => {
    const { root, child } = buildTree();

    toggleTabIndex({ root, isActive: true });

    expect(root.getAttribute('tabindex')).toBe('0');
    expect(child.getAttribute('tabindex')).toBe('-1');
  });
});
