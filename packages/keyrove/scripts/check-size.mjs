import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';

const dist = fileURLToPath(new URL('../dist/index.js', import.meta.url));

// Gzipped bytes of an app's minified bundle importing only these names. The
// small ones catch a top-level call no bundler can drop.
const LIMITS = {
  '*': 7600,
  keyRove: 5300,
  'keyRove, initRovingTabindex, followFocus': 5600,
  createTypeahead: 2350,
  matchesCombo: 450,
  KEYROVE_ATTR_ITEM: 120,
};

const gzippedSize = async (names) => {
  const entry = `export ${names === '*' ? '*' : `{ ${names} }`} from ${JSON.stringify(dist)};`;
  const { output } = await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [
      {
        name: 'entry',
        resolveId: (id) => (id === 'entry' ? id : null),
        load: (id) => (id === 'entry' ? entry : null),
      },
    ],
    build: {
      write: false,
      rolldownOptions: { input: 'entry', preserveEntrySignatures: 'strict' },
    },
  });

  return gzipSync(output[0].code, { level: 9 }).length;
};

for (const [names, limit] of Object.entries(LIMITS)) {
  const size = await gzippedSize(names);

  if (size > limit) process.exitCode = 1;

  console.log(
    `${size > limit ? 'over' : 'ok  '}  ${size} / ${limit}  ${names}`,
  );
}
