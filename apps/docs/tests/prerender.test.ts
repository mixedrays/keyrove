import assert from 'node:assert/strict';
import { test } from 'node:test';

import { refuseFailedRender } from '../build/prerender.ts';

test('a prerendered page holding a boundary that errored fails the build and names the page', () => {
  const html =
    '<header></header><main><!--$!--><template></template><!--/$--></main>';

  assert.throws(
    () => refuseFailedRender({ page: { path: '/docs/installation' }, html }),
    /\/docs\/installation/,
  );
});

test('a prerendered page whose boundaries rendered passes', () => {
  const html = '<main><!--$--><h1>Installation</h1><!--/$--></main>';

  assert.doesNotThrow(() =>
    refuseFailedRender({ page: { path: '/docs/installation' }, html }),
  );
});
