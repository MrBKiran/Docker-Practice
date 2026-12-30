// Checks every docs link in the course against a local clone of github.com/docker/docs.
// Usage: node scripts/check-docs-links.mjs <path to the docs clone>
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.argv[2];
if (!root) { console.error('Give the path of a clone of github.com/docker/docs'); process.exit(2); }
const here = dirname(fileURLToPath(import.meta.url));
const course = JSON.parse(readFileSync(join(here, '../src/curriculum.json'), 'utf8'));
const has = (p) => existsSync(join(root, p));

// Pages the docs site pulls in from other Docker repositories (see hugo.yaml there).
const vendored = {
  'reference/dockerfile': '_vendor/github.com/moby/buildkit/frontend/dockerfile/docs/reference.md',
  'reference/cli/dockerd': '_vendor/github.com/moby/moby/v2/docs/reference/dockerd.md',
  'engine/containers/run': '_vendor/github.com/docker/cli/docs/reference/run.md',
};

function known(path) {
  const p = path.replace(/^\/|\/$/g, '').split('#')[0].replace(/\/$/, '');
  if (p.startsWith('learn/')) return 'learn'; // served from outside this repository
  if (vendored[p]) return has(vendored[p]);
  if (['content/manuals/', 'content/'].some((b) => has(`${b}${p}.md`) || has(`${b}${p}/_index.md`) || has(`${b}${p}/index.md`))) return true;
  if (p.startsWith('reference/cli/docker')) {
    const name = p.replace('reference/cli/', '').replaceAll('/', '_');
    const walk = (d) => readdirSync(d, { withFileTypes: true }).some((e) => e.isDirectory() ? walk(join(d, e.name)) : e.name === `${name}.yaml`);
    return walk(join(root, 'data/cli')) || walk(join(root, '_vendor/github.com/docker/compose/v5/docs/reference'));
  }
  return false;
}
let bad = 0; const learn = new Set();
for (const m of course.modules) for (const l of m.lessons) for (const d of l.docs) {
  const r = known(d);
  if (r === 'learn') learn.add(d); else if (!r) { bad++; console.log(`not found: ${l.id} ${d}`); }
}
console.log(`${course.modules.reduce((n, m) => n + m.lessons.length, 0)} lessons, ${bad} links not found; ${learn.size} Learn pages to check by hand:`);
for (const l of learn) console.log('  ' + l);
process.exit(bad ? 1 : 0);
