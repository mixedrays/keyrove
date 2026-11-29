import assert from 'node:assert/strict';
import { test } from 'node:test';

import { toHtmlTree, type HtmlNode } from '../build/html-tree.ts';
import { renderPage } from '../build/page-render.ts';
import { page } from './page.ts';

test('text followed by two adjacent elements stays three children', () => {
  assert.deepEqual(
    toHtmlTree('<p>Let keyrove own <code>tabindex</code><span>#</span></p>'),
    [
      [
        'p',
        {},
        ['Let keyrove own ', ['code', {}, ['tabindex']], ['span', {}, ['#']]],
      ],
    ],
  );
  assert.deepEqual(toHtmlTree('<p>a <b>1</b><i>2</i> z</p>'), [
    ['p', {}, ['a ', ['b', {}, ['1']], ['i', {}, ['2']], ' z']],
  ]);
  assert.deepEqual(toHtmlTree('<p>a <br><i>2</i></p>'), [
    ['p', {}, ['a ', ['br', {}, []], ['i', {}, ['2']]]],
  ]);
});

test('elements apart from each other, a lone element and lone text keep their shape', () => {
  assert.deepEqual(toHtmlTree('<p>a <b>1</b> c <i>2</i></p>'), [
    ['p', {}, ['a ', ['b', {}, ['1']], ' c ', ['i', {}, ['2']]]],
  ]);
  assert.deepEqual(toHtmlTree('<p><code>x</code></p>'), [
    ['p', {}, [['code', {}, ['x']]]],
  ]);
  assert.deepEqual(toHtmlTree('<p>x</p>'), [['p', {}, ['x']]]);
});

const find = (nodes: HtmlNode[], tag: string): HtmlNode | undefined => {
  for (const node of nodes) {
    if (typeof node === 'string') continue;
    if (node[0] === tag) return node;
    const found = find(node[2], tag);
    if (found) return found;
  }
};

test('a heading that ends in inline code keeps its text, code and anchor mark', async () => {
  const tree = await renderPage(
    page('docs/guide', '### Let keyrove own `tabindex`\n\nText.'),
    new Map(),
  ).tree();

  assert.deepEqual(find(tree, 'h3'), [
    'h3',
    { id: 'let-keyrove-own-tabindex' },
    [
      [
        'a',
        { className: 'heading-anchor', href: '#let-keyrove-own-tabindex' },
        [
          'Let keyrove own ',
          ['code', { className: 'code-inline' }, ['tabindex']],
          [
            'span',
            { className: 'heading-anchor-mark', 'aria-hidden': 'true' },
            ['#'],
          ],
        ],
      ],
    ],
  ]);
});
