#!/usr/bin/env node
// Circular Habitat static site generator.
//   CONTENT_DIR=/path/to/content node scripts/build.mjs [--content DIR] [--out DIR]
// Reads <content>/builds/<slug>/ (read-only) and writes a self-contained site to dist/.
import fs from 'node:fs';
import path from 'node:path';
import { resolveConfig } from './config.mjs';
import { loadContent, walk } from './lib/content.mjs';
import { renderMarkdown } from './lib/md.mjs';
import { makeZip } from './lib/zip.mjs';
import { planDownloads } from './lib/downloads.mjs';
import { countGaps, FORBIDDEN_RE, isBlank } from './lib/util.mjs';
import { homePage, libraryPage, buildPage, aboutPage, safetyPage } from '../site/templates/pages.mjs';

const cfg = resolveConfig();
const fail = (msg) => { console.error(`build failed: ${msg}`); process.exit(1); };

// Safety: never wipe something that is, contains, or sits inside the content dir.
const rel = (a, b) => path.relative(a, b);
if (cfg.outDir === path.parse(cfg.outDir).root || !rel(cfg.outDir, cfg.contentDir).startsWith('..') || !rel(cfg.contentDir, cfg.outDir).startsWith('..')) {
  fail(`refusing to use ${cfg.outDir} as output (overlaps content ${cfg.contentDir})`);
}

let content;
try { content = loadContent(cfg.contentDir); } catch (e) { fail(e.message); }
const { builds, safetyNote, problems } = content;
if (problems.length) fail(`content problems:\n  - ${problems.join('\n  - ')}`);
if (!builds.length) fail('no builds found');

fs.rmSync(cfg.outDir, { recursive: true, force: true });
const write = (relPath, data) => {
  const full = path.join(cfg.outDir, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, data);
};
const copyBytes = (srcFull, relDest) => {
  const full = path.join(cfg.outDir, relDest);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.copyFileSync(srcFull, full);
};

// Static assets
for (const f of walk(path.join(cfg.siteDir, 'assets'))) copyBytes(path.join(cfg.siteDir, 'assets', f), `assets/${f}`);

// Shared safety note download
const safetyMd = `# Safety note\n\n> ${safetyNote}\n`;
write('downloads/safety-note.md', safetyMd);

// Site copy (markdown in site/pages/)
const pageMd = (name) => renderMarkdown(fs.readFileSync(path.join(cfg.siteDir, 'pages', `${name}.md`), 'utf8'), { headingShift: 1 });

// Builds: copy files byte for byte, make the zip, render the page.
const report = [];
for (const b of builds) {
  const dl = planDownloads(b);
  b.sizes = {};
  const entries = [];
  for (const item of dl.items) {
    const src = path.join(b.dir, ...item.src.split('/'));
    b.sizes[item.src] = fs.statSync(src).size;
    copyBytes(src, `builds/${b.slug}/${item.dest}`);
    entries.push({ name: `${b.slug}/${item.src}`, data: fs.readFileSync(src) });
  }
  entries.push({ name: `${b.slug}/safety-note.md`, data: Buffer.from(safetyMd) });
  const zip = makeZip(entries);
  b.zipSize = zip.length;
  write(`builds/${b.slug}/${dl.bundle}`, zip);
  write(`builds/${b.slug}/index.html`, buildPage(b, { safetyNote, dl }));

  const d = b.data;
  const missing = ['title', 'building_type', 'style', 'materials', 'size_class', 'difficulty', 'source_url', 'original_author', 'source_license', 'our_content_license']
    .filter((k) => isBlank(d[k]));
  if (isBlank(d.footprint?.as_stated_in_source)) missing.push('footprint');
  if (isBlank(d.required_attribution) && d.source_license !== 'cc0-1.0') missing.push('required_attribution');
  report.push({
    slug: b.slug,
    frontmatterFieldsShownAsGap: missing,
    materialsCsvGapMarkers: countGaps(b.materialsCsv ?? ''),
    toolsCsvGapMarkers: countGaps(b.toolsCsv ?? ''),
    manualGapMarkers: countGaps(b.manual ?? ''),
    gapsFlaggedEntries: (d.gaps_flagged ?? []).length,
    hasLicenseFile: b.license !== null,
    zipBytes: b.zipSize,
  });
}

write('index.html', homePage({ builds, safetyNote, introHtml: pageMd('home') }));
write('library/index.html', libraryPage({ builds }));
write('about/index.html', aboutPage({ builds, textHtml: pageMd('about') }));
write('safety/index.html', safetyPage({ safetyNote, textHtml: pageMd('safety') }));

// Final guard: no forbidden word in any generated text file.
const textExt = new Set(['.html', '.css', '.js', '.md', '.csv', '.txt']);
for (const f of walk(cfg.outDir)) {
  if (textExt.has(path.extname(f)) && FORBIDDEN_RE.test(fs.readFileSync(path.join(cfg.outDir, f), 'utf8'))) {
    fail(`forbidden word found in output file ${f}`);
  }
}

console.log(`Built ${builds.length} builds, ${walk(cfg.outDir).length} files -> ${cfg.outDir}`);
console.log(`Content: ${cfg.contentDir}`);
if (process.env.BUILD_REPORT) console.log(JSON.stringify(report, null, 2));
