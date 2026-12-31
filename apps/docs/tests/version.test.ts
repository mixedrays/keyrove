import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { docsContent } from '../vite-plugin-content.ts';

const versionIn = (manifest: string): string =>
  JSON.parse(readFileSync(new URL(manifest, import.meta.url), 'utf8')).version;

const docsVersion = versionIn('../package.json');
const libraryVersion = versionIn('../../../packages/keyrove/package.json');

const load = docsContent().load as unknown as (id: string) => Promise<string>;
const source = (id: string) => load(`\0virtual:docs/${id}`);

const site = await source('site');
const landing = await source('page/');
const about = await source('page/docs/about');
const files: Record<string, { body: string }> = JSON.parse(
  (await source('files')).replace(/^export const files = |;$/g, ''),
);

test('every .md twin, llms.txt and llms-full.txt opens with the library version it documents', () => {
  const paths = Object.keys(files).filter((path) => /\.md$|llms/.test(path));
  assert.ok(paths.length > 2);

  for (const path of paths) {
    const opening = files[path].body.split('\n\n', 3);
    assert.ok(
      opening.includes(`Docs for @mixedrays/keyrove ${libraryVersion}`),
      `${path} opens with:\n${opening.join('\n\n')}`,
    );
  }
});

test("the footer, the About page and the landing page's structured data take the library version", () => {
  assert.ok(site.includes(`"release":"@mixedrays/keyrove ${libraryVersion}"`));
  assert.ok(about.includes(`["@mixedrays/keyrove ${libraryVersion}"]`));
  assert.ok(landing.includes(`"version":"${libraryVersion}"`));
});

test(
  "nothing public shows the docs app's own version",
  { skip: docsVersion === libraryVersion },
  () => {
    for (const module of [site, landing, about]) {
      assert.ok(!module.includes(docsVersion));
    }
    for (const [path, { body }] of Object.entries(files)) {
      assert.ok(!body.includes(docsVersion), path);
    }
  },
);
