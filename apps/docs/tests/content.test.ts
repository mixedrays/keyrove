import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

import { CONTENT_DIR, loadPages } from '../build/content.ts';
import { loadDemos } from '../build/demos.ts';
import { renderPage } from '../build/page-render.ts';

// The production origin, not META.siteUrl: a preview build overrides that, and
// the comment is read on GitHub, where only the real site is worth linking to.
const SITE = 'https://keyrove.pages.dev';

test('every indexed page links from its source to its live page', async () => {
  const pages = await loadPages();
  for (const page of pages.filter((page) => !page.noindex)) {
    const source = await readFile(page.file, 'utf8');
    const expected = `---\n# Live page: ${SITE}/${page.route}\n`;
    assert.ok(
      source.startsWith(expected),
      `${page.file} should open with:\n${expected}`,
    );
  }
});

// The hero isn't stamped from one file like the demos, so this keeps its live
// list and HTML tab in step. Each `<!-- … -->` fold stands for 1+ folders.
test('the hero shows the markup its list runs', async () => {
  const source = await readFile(path.join(CONTENT_DIR, 'index.md'), 'utf8');
  const live = /<ul id="menu"[^>]*data-hero-list>([\s\S]*?)<\/ul>/.exec(
    source,
  )?.[1];
  const shown = /```html[^\n]*\n(<ul id="menu">[\s\S]*?<\/ul>)\n```/.exec(
    source,
  )?.[1];
  assert.ok(live, 'the hero list is missing from content/index.md');
  assert.ok(shown, 'the hero HTML tab is missing from content/index.md');

  const folders = (markup: string) =>
    Array.from(
      markup.matchAll(/<li data-keyrove-item tabindex="0"[^>]*>(.*?)<\/li>/g),
      ([, inner]) => inner.replace(/<[^>]+>/g, '').trim(),
    );

  assert.ok(folders(live).length > 0, 'the hero list has no folders');

  // Folders as `|Inbox|Drafts|…|`, so a fold can match a run of whole names.
  const escape = (name: string) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = shown
    .split(/<!--\s*(?:…|\.\.\.)\s*-->/)
    .map((part) =>
      folders(part)
        .map((name) => `${escape(name)}\\|`)
        .join(''),
    )
    .join('(?:[^|]+\\|)+');

  assert.match(`|${folders(live).join('|')}|`, new RegExp(`^\\|${pattern}$`));
});

// The overview is hand-written, so nothing else would catch a missing link.
test('the examples overview links to every example', async () => {
  const pages = await loadPages();
  const overview = pages.find((page) => page.route === 'docs/examples');
  assert.ok(overview, 'content/docs/examples/index.md is missing');

  for (const page of pages) {
    if (!page.route.startsWith('docs/examples/')) continue;

    assert.ok(
      overview.body.includes(`](/${page.route})`),
      `the examples overview should link to /${page.route}`,
    );
  }
});

// An agent may read only the twin, so a folded month would be a missing one.
test('the responsive grid’s .md twin carries the whole month picker', async () => {
  const pages = await loadPages();
  const grid = pages.find(
    (page) => page.route === 'docs/examples/responsive-grid',
  );
  assert.ok(grid, 'content/docs/examples/responsive-grid.md is missing');

  const { markdown } = renderPage(grid, await loadDemos());
  assert.doesNotMatch(markdown, /data-demo/);

  const [, markup, script] =
    /```html\n(<div id="month-picker">[\s\S]*?)\n```\n\n```ts\n([\s\S]*?)\n```/.exec(
      markdown,
    ) ?? [];
  assert.ok(markup, 'the month picker needs its markup, then its script');

  assert.equal(markup.match(/<button /g)?.length, 12);
  assert.match(markup, /<style>/);
  assert.doesNotMatch(markup, /<!--/);

  assert.match(script, /cols: 'auto'/);
  for (const call of ['initRovingTabindex', 'keyRove', 'followFocus']) {
    assert.match(script, new RegExp(`import [^;]*\\b${call}\\b`), call);
    assert.match(script, new RegExp(`\\b${call}\\(`), call);
  }
});
