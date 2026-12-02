// Run with: CONTENT_DIR=/path/to/content npm test   (defaults to ./content)
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { ROOT } from '../scripts/config.mjs';
import { walk } from '../scripts/lib/content.mjs';
import { crawlDir, extractLinks } from '../scripts/check-links.mjs';
import { listZip } from '../scripts/lib/zip.mjs';
import { FORBIDDEN_RE } from '../scripts/lib/util.mjs';

const contentDir = path.resolve(ROOT, process.env.CONTENT_DIR ?? 'content');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-site-test-'));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const htmlFiles = () => walk(out).filter((f) => f.endsWith('.html'));
// Match the loader: only real build folders, not .gitkeep or other files in builds/.
const buildSlugs = () => fs.readdirSync(path.join(contentDir, 'builds'), { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
  .map((e) => e.name);
let build;

before(() => {
  build = spawnSync(process.execPath, [path.join(ROOT, 'scripts/build.mjs')], {
    env: { ...process.env, CONTENT_DIR: contentDir, OUT_DIR: out }, encoding: 'utf8',
  });
});

test('the build runs clean', () => {
  assert.equal(build.status, 0, build.stderr + build.stdout);
  assert.equal(build.stderr.trim(), '', 'build wrote to stderr');
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
});

test('expected pages exist', () => {
  const builds = buildSlugs();
  assert.ok(builds.length > 0);
  for (const f of ['index.html', 'library/index.html', 'about/index.html', 'safety/index.html']) assert.ok(fs.existsSync(path.join(out, f)), f);
  for (const b of builds) assert.ok(fs.existsSync(path.join(out, 'builds', b, 'index.html')), b);
});

test('every generated page has lang="en" and a <title>', () => {
  for (const f of htmlFiles()) {
    const html = fs.readFileSync(path.join(out, f), 'utf8');
    assert.match(html, /<html lang="en">/, `${f}: lang`);
    assert.match(html, /<title>[^<]+<\/title>/, `${f}: title`);
  }
});

test('no broken internal links, and no root-relative links', () => {
  const r = crawlDir(out);
  assert.deepEqual(r.problems, []);
  for (const f of htmlFiles()) {
    for (const l of extractLinks(fs.readFileSync(path.join(out, f), 'utf8'))) {
      assert.ok(!l.startsWith('/'), `${f}: root-relative link ${l}`);
    }
  }
});

test('every content file is linked from the site (byte-identical copy reachable)', () => {
  const reached = new Set([...crawlDir(out).reached].map(sha));
  const buildsRoot = path.join(contentDir, 'builds');
  for (const slug of buildSlugs()) {
    for (const rel of walk(path.join(buildsRoot, slug))) {
      assert.ok(reached.has(sha(path.join(buildsRoot, slug, rel))), `${slug}/${rel} is not linked from the site`);
    }
  }
});

test('zip bundles list every package file', () => {
  const buildsRoot = path.join(contentDir, 'builds');
  for (const slug of buildSlugs()) {
    const names = listZip(fs.readFileSync(path.join(out, 'builds', slug, 'downloads', `${slug}.zip`)));
    for (const rel of walk(path.join(buildsRoot, slug))) assert.ok(names.includes(`${slug}/${rel}`), `${slug}.zip lacks ${rel}`);
  }
});

test('no third-party requests: pages load only local css/js/images', () => {
  for (const f of htmlFiles()) {
    const html = fs.readFileSync(path.join(out, f), 'utf8');
    for (const m of html.matchAll(/<(?:link|script|img)\b[^>]*\b(?:href|src)="([^"]*)"/g)) assert.ok(!/^(?:[a-z]+:)?\/\//i.test(m[1]), `${f}: external resource ${m[1]}`);
  }
});

test('forbidden word is absent from output, generator, site, tests and docs', () => {
  const dirs = [out, path.join(ROOT, 'scripts'), path.join(ROOT, 'site'), path.join(ROOT, 'test')];
  const files = dirs.flatMap((d) => walk(d).map((f) => path.join(d, f))).filter((f) => !/\.(png|pdf|odg|odt|zip)$/.test(f));
  for (const f of ['README.md', 'package.json', '.gitignore']) files.push(path.join(ROOT, f));
  for (const f of files) assert.ok(!FORBIDDEN_RE.test(fs.readFileSync(f, 'utf8')), `forbidden word in ${f}`);
});
