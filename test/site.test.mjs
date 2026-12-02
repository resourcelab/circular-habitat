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
import { libraryPage } from '../site/templates/pages.mjs';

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

test('missing difficulty shows Not rated yet, and the filter stays hidden until a build is rated', () => {
  const library = fs.readFileSync(path.join(out, 'library/index.html'), 'utf8');
  assert.equal(library.includes('id="f-difficulty"'), false);
  assert.match(library, /<dt>Difficulty<\/dt><dd>Not rated yet<\/dd>/);
  for (const slug of buildSlugs()) {
    const html = fs.readFileSync(path.join(out, 'builds', slug, 'index.html'), 'utf8');
    const glance = html.slice(html.indexOf('id="glance"'), html.indexOf('id="overview"'));
    assert.match(glance, /<dt>Difficulty<\/dt><dd>Not rated yet<\/dd>/, slug);
    assert.equal(glance.includes('Not in source'), false, `${slug} glance still marks difficulty as not in source`);
  }
  const sample = (difficulty) => ({
    slug: 'sample',
    planFiles: [],
    data: { title: 'Sample', building_type: 'house', style: 'stick-framing', difficulty, footprint: { as_stated_in_source: '1 m' } },
  });
  const hidden = libraryPage({ builds: [sample(null)] });
  assert.equal(hidden.includes('id="f-difficulty"'), false);
  assert.match(hidden, /Not rated yet/);
  const shown = libraryPage({ builds: [sample('intermediate')] });
  assert.match(shown, /id="f-difficulty"/);
  assert.match(shown, /<option value="intermediate">intermediate<\/option>/);
  assert.equal(shown.includes('Not rated yet'), false);
});

test('sauna footprint keeps the source statement and flags the conflict', () => {
  const html = fs.readFileSync(path.join(out, 'builds/timber-frame-sauna/index.html'), 'utf8');
  const statement = "240 sf (page title); URL slug 'studio-12x16' (12 x 16 ft = 192 sf) conflicts; plan dimensions not stated";
  const glance = html.slice(html.indexOf('id="glance"'), html.indexOf('id="overview"'));
  assert.ok(glance.includes(`<dt>Footprint (as stated in source)</dt><dd>${statement} <span class="chip chip-conflict">Source conflict</span></dd>`));
  assert.equal(glance.includes('The source’s own figures conflict.'), false);
  assert.match(html, /<h1>Timber frame sauna \(adapted shell\)<\/h1>\n<p class="under-title">Built on a stick-framed shell; timber-frame details are not in the source\.<\/p>/);
  assert.match(html, /<span class="chip">Stick framing<\/span>/);
});

test('cabin building-type note is the frontmatter comment, verbatim', () => {
  const html = fs.readFileSync(path.join(out, 'builds/straw-bale-cabin/index.html'), 'utf8');
  assert.match(html, /<span class="chip">House<\/span>/);
  assert.ok(html.includes('source is a 900 sq ft two-bedroom house; &quot;cabin&quot; is our working title'));
});

test('compost toilet labels German plan files from the package notes', () => {
  const html = fs.readFileSync(path.join(out, 'builds/compost-toilet/index.html'), 'utf8');
  const plans = html.slice(html.indexOf('id="plans"'), html.indexOf('id="materials"'));
  assert.match(html, /<p class="note">Original source in German; English translation by Circular Habitat<\/p>/);
  assert.match(plans, /Anleitung Kompost-Toiletten\.pdf<\/span> <span class="chip chip-lang">German<\/span>/);
  assert.match(plans, /Rücken\.png<\/span> <span class="chip chip-lang">German<\/span>/);
  assert.match(plans, /Front\.png<\/span> <span class="chip chip-lang">German<\/span>/);
  assert.match(plans, /README\.md<\/span> <span class="chip chip-lang">German and English<\/span>/);
  assert.equal(/SOURCES\.md<\/span> <span class="chip chip-lang">/.test(plans), false);
});

test('sauna size class is Not rated yet and the sauna is excluded from size filtering', () => {
  const glanceOf = (slug) => {
    const html = fs.readFileSync(path.join(out, 'builds', slug, 'index.html'), 'utf8');
    return html.slice(html.indexOf('id="glance"'), html.indexOf('id="overview"'));
  };
  const sauna = glanceOf('timber-frame-sauna');
  assert.match(sauna, /<dt>Size class<\/dt><dd>Not rated yet<\/dd>/);
  assert.equal(sauna.includes('20–50'), false);
  assert.equal(sauna.includes('20_to_50m2'), false);

  const library = fs.readFileSync(path.join(out, 'library/index.html'), 'utf8');
  const select = library.match(/<select id="f-size"[\s\S]*?<\/select>/);
  assert.ok(select, 'size filter should exist for builds with one unambiguous footprint');
  const values = [...select[0].matchAll(/<option value="([^"]*)"/g)].map((m) => m[1]).filter(Boolean);
  assert.deepEqual(values, ['under_20m2', '50_to_100m2']);
  assert.equal(select[0].includes('20–50'), false);
  assert.equal(select[0].includes('20_to_50m2'), false);
  const cardAt = (type) => {
    const start = library.indexOf(`data-type="${type}"`);
    return library.slice(start, library.indexOf('</li>', start));
  };
  const saunaCard = cardAt('sauna');
  assert.match(saunaCard, /data-size=""/);
  for (const value of values) assert.equal(saunaCard.includes(`data-size="${value}"`), false, value);
  assert.match(cardAt('animal_housing'), /data-size="under_20m2"/);
  assert.match(cardAt('house'), /data-size="50_to_100m2"/);
  assert.match(cardAt('bathroom'), /data-size=""/);
  assert.match(glanceOf('chicken-coop'), /<dt>Size class<\/dt><dd>Under 20 m² <span class="muted">\(derived by us from the figures above; see footprint note\)<\/span><\/dd>/);
  assert.match(glanceOf('straw-bale-cabin'), /<dt>Size class<\/dt><dd>50–100 m² <span class="muted">\(derived by us from the figures above; see footprint note\)<\/span><\/dd>/);
  assert.match(glanceOf('compost-toilet'), /<dt>Size class<\/dt><dd>Not rated yet<\/dd>/);

  const page = libraryPage({ builds: [
    { slug: 'conflict', planFiles: [], data: { title: 'Conflict', building_type: 'sauna', style: 'stick-framing', size_class: '20_to_50m2', footprint: { source: 'stated_inconsistent', as_stated_in_source: '240 sf vs 192 sf' } } },
    { slug: 'clear', planFiles: [], data: { title: 'Clear', building_type: 'house', style: 'stick-framing', size_class: 'under_20m2', footprint: { source: 'stated', as_stated_in_source: '2 m x 2 m' } } },
  ] });
  const filter = page.match(/<select id="f-size"[\s\S]*?<\/select>/)[0];
  assert.match(filter, /value="under_20m2"/);
  assert.equal(filter.includes('20_to_50m2'), false);
  assert.match(page, /data-type="sauna"[^>]*data-size=""/);
});

test('straw bale cabin shows the converted area from footprint.area_m2_converted', () => {
  const html = fs.readFileSync(path.join(out, 'builds/straw-bale-cabin/index.html'), 'utf8');
  const glance = html.slice(html.indexOf('id="glance"'), html.indexOf('id="overview"'));
  assert.match(glance, /<dt>Area \(our conversion\)<\/dt><dd>≈ 83\.6 m² <span class="muted">\(converted by us; not printed in the source\)<\/span><\/dd>/);
});

test('each build page shows its license and the shared safety note', () => {
  const safety = 'Check your own local building rules before you start — for example BR18 in Denmark — and consult a qualified builder.';
  const expected = {
    'chicken-coop': ['CC BY 4.0', 'Creative Commons Attribution 4.0 International License (CC BY 4.0)'],
    'straw-bale-cabin': ['CC BY-SA 3.0', 'https://web.archive.org/web/20140409212722/http://openarchitecturenetwork.org/node/641'],
    'timber-frame-sauna': ['CC BY-SA 4.0', 'Creative Commons Attribution-ShareAlike 4.0 International License (CC BY-SA 4.0)'],
    'compost-toilet': ['CC0 1.0', 'This package has no LICENSE.md'],
  };
  for (const [slug, bits] of Object.entries(expected)) {
    const html = fs.readFileSync(path.join(out, 'builds', slug, 'index.html'), 'utf8');
    assert.ok(html.includes(`<aside class="safety`), `${slug} safety box`);
    assert.ok(html.includes(safety), `${slug} safety note`);
    for (const bit of bits) assert.ok(html.includes(bit), `${slug} missing ${bit}`);
  }
});

test('forbidden word is absent from output, generator, site, tests and docs', () => {
  const dirs = [out, path.join(ROOT, 'scripts'), path.join(ROOT, 'site'), path.join(ROOT, 'test'), path.join(ROOT, 'docs')];
  const files = dirs.filter((d) => fs.existsSync(d)).flatMap((d) => walk(d).map((f) => path.join(d, f))).filter((f) => !/\.(png|pdf|odg|odt|zip)$/.test(f));
  for (const f of ['README.md', 'package.json', 'package-lock.json', '.gitignore']) files.push(path.join(ROOT, f));
  assert.ok(dirs.includes(path.join(ROOT, 'docs')));
  assert.ok(files.some((f) => f.endsWith('package-lock.json')));
  for (const f of files) assert.ok(!FORBIDDEN_RE.test(fs.readFileSync(f, 'utf8')), `forbidden word in ${f}`);
});
