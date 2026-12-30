import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GUIDES = join(ROOT, 'contributing');
const LINKING_IN = [
  '.agents',
  'AGENTS.md',
  'CONTRIBUTING.md',
  'GLOSSARY.md',
  'README.md',
];
const MAX_LINES = 150;
const MAX_WORDS = 1000;

const problems = [];
const warnings = [];

const nameOf = (path) => relative(ROOT, path);

const markdownIn = (path) =>
  statSync(path).isDirectory()
    ? readdirSync(path, { recursive: true })
        .filter((file) => file.endsWith('.md'))
        .map((file) => join(path, file))
    : [path];

const read = (path) => {
  const text = readFileSync(path, 'utf8');
  const [frontMatter = '', fields = ''] =
    text.match(/^---\n([\s\S]*?\n)?---\n/) ?? [];

  const body = text
    .slice(frontMatter.length)
    .replace(/^ *(`{3,})[\s\S]*?^ *\1 *$/gm, '');

  return {
    text,
    body,
    title: body.match(/^\s*# (.+)/)?.[1],
    description: fields.match(/^description: (.+)$/m)?.[1],
  };
};

const anchorsIn = (body) => {
  const uses = new Map();

  return [...body.matchAll(/^#{1,6} (.+)$/gm)].map(([, heading]) => {
    const slug = heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_\- ]/gu, '')
      .replaceAll(' ', '-');
    const count = uses.get(slug) ?? 0;
    uses.set(slug, count + 1);

    return count ? `${slug}-${count}` : slug;
  });
};

const checkLinks = (path) => {
  const prose = read(path).body.replace(/`[^`\n]*`/g, '');

  for (const [, href] of prose.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^([a-z]+:|\/)/.test(href)) continue;

    const [file, anchor] = href.split('#');
    const target = file ? join(dirname(path), file) : path;

    if (!existsSync(target)) {
      problems.push(`${nameOf(path)}: ${href} doesn't exist`);
    } else if (anchor && !anchorsIn(read(target).body).includes(anchor)) {
      problems.push(`${nameOf(path)}: ${href} names no heading`);
    }
  }
};

const checkModule = (path) => {
  const { text, body, title, description } = read(path);
  const lines = text.trimEnd().split('\n').length;
  const words = text.split(/\s+/).filter(Boolean).length;

  if (!title) problems.push(`${nameOf(path)}: doesn't open with an H1`);
  if (!description) problems.push(`${nameOf(path)}: no description`);
  if (body.match(/^# /gm)?.length > 1) {
    problems.push(`${nameOf(path)}: more than one H1`);
  }
  if (lines > MAX_LINES || words > MAX_WORDS) {
    warnings.push(`${nameOf(path)}: ${lines} lines, ${words} words; split it`);
  }
};

const checkIndex = (folder) => {
  const index = join(folder, 'README.md');

  if (!existsSync(index)) {
    problems.push(`${nameOf(folder)}: no README.md`);
    return;
  }

  const rows = read(index)
    .body.split('\n')
    .map((line) => line.replace(/ *\| */g, ' | ').trim());

  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.isDirectory()) checkIndex(join(folder, entry.name));

    const href = entry.isDirectory() ? `${entry.name}/README.md` : entry.name;
    const path = join(folder, href);

    if (path === index || !href.endsWith('.md') || !existsSync(path)) continue;

    const { title, description } = read(path);
    if (!title || !description) continue;

    const row = `| [${title}](${href}) | ${description} |`;

    if (!rows.includes(row)) {
      problems.push(`${nameOf(index)}: needs the row ${row}`);
    }
  }
};

const modules = markdownIn(GUIDES);

modules.forEach(checkModule);
checkIndex(GUIDES);
[
  ...modules,
  ...LINKING_IN.flatMap((path) => markdownIn(join(ROOT, path))),
].forEach(checkLinks);

warnings.forEach((warning) => console.warn(`warning  ${warning}`));
problems.forEach((problem) => console.error(`error  ${problem}`));

if (problems.length) process.exitCode = 1;
else console.log(`${modules.length} contributing guides checked.`);
