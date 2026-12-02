import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { extractSafetyNote } from './md.mjs';
import { FORBIDDEN_RE } from './util.mjs';

const TEXT_EXT = new Set(['.md', '.csv', '.txt', '.yml', '.yaml', '.json', '.html']);

export function walk(dir, base = dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    if (ent.name.startsWith('.')) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(full, base));
    else if (ent.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

/** Inline `# comment` on a top-level key, ignoring hashes inside quotes. */
export function inlineComments(yaml) {
  const comments = {};
  for (const line of yaml.split(/\r?\n/)) {
    if (!line.trim() || /^\s/.test(line)) continue;
    const key = /^([A-Za-z0-9_]+)\s*:/.exec(line);
    if (!key) continue;
    const text = commentOnLine(line);
    if (text) comments[key[1]] = text;
  }
  return comments;
}

function commentOnLine(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote) {
      if (c === quote && line[i - 1] !== '\\') quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '#') {
      const text = line.slice(i + 1).trim();
      return text || null;
    }
  }
  return null;
}

export function parseFrontmatter(text, where) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${where}: missing YAML frontmatter`);
  const data = yaml.load(m[1]);
  if (!data || typeof data !== 'object') throw new Error(`${where}: frontmatter is not a mapping`);
  return { data, body: m[2], comments: inlineComments(m[1]) };
}

/** Load every build package under <contentDir>/builds/<slug>/. Read-only. */
export function loadContent(contentDir) {
  const buildsDir = path.join(contentDir, 'builds');
  if (!fs.existsSync(buildsDir)) {
    throw new Error(`Content not found: ${buildsDir}\nSet CONTENT_DIR (or --content) to a folder containing builds/<slug>/.`);
  }
  const slugs = fs.readdirSync(buildsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort();
  const problems = [];
  const builds = [];
  for (const slug of slugs) {
    const dir = path.join(buildsDir, slug);
    const files = walk(dir);
    if (!files.includes('build.md')) { problems.push(`${slug}: no build.md, skipped`); continue; }
    const read = (rel) => (files.includes(rel) ? fs.readFileSync(path.join(dir, rel), 'utf8') : null);
    const { data, body, comments } = parseFrontmatter(read('build.md'), `${slug}/build.md`);
    if (data.slug !== slug) problems.push(`${slug}/build.md: frontmatter slug "${data.slug}" does not match folder name`);
    for (const rel of files) {
      if (TEXT_EXT.has(path.extname(rel).toLowerCase()) && FORBIDDEN_RE.test(fs.readFileSync(path.join(dir, rel), 'utf8'))) {
        problems.push(`${slug}/${rel}: contains a forbidden word; remove it from the source content`);
      }
    }
    const planFiles = files.filter((f) => f.startsWith('plans/'));
    const planPaths = (data.plan_files ?? []).map((p) => p.path);
    for (const p of planPaths) {
      const ok = p.endsWith('/') ? planFiles.some((f) => f.startsWith(p)) : files.includes(p);
      if (!ok) problems.push(`${slug}/build.md: plan_files path not found: ${p}`);
    }
    builds.push({
      slug, dir, files, data, body, comments,
      manual: read(typeof data.manual === 'string' && data.manual.trim() ? data.manual : 'manual.md'),
      materialsCsv: read(typeof data.materials_list === 'string' ? data.materials_list : 'materials.csv'),
      toolsCsv: read(typeof data.tools_list === 'string' ? data.tools_list : 'tools.csv'),
      provenance: read('provenance.md'),
      license: read('LICENSE.md'),
      sources: read('plans/SOURCES.md'),
      planFiles,
    });
  }
  builds.sort((a, b) => String(a.data.title).localeCompare(String(b.data.title), 'en'));

  // The safety note is fixed text; take it from the content and require that all builds agree.
  const notes = builds.map((b) => extractSafetyNote(b.body)).filter(Boolean);
  const counts = new Map();
  for (const n of notes) counts.set(n, (counts.get(n) ?? 0) + 1);
  const safetyNote = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!safetyNote) problems.push('No safety note found in any build.md ("> **Safety note:** ...")');
  for (const b of builds) {
    const n = extractSafetyNote(b.body);
    if (n !== safetyNote) problems.push(`${b.slug}/build.md: safety note ${n ? 'differs from the others' : 'is missing'}`);
  }
  return { builds, safetyNote, problems };
}
