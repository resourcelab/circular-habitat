#!/usr/bin/env node
// Link checker.
//   node scripts/check-links.mjs --dir dist                      (file mode, no server)
//   node scripts/check-links.mjs --url http://127.0.0.1:8789/circularhabitat/   (HTTP mode)
// Crawls from the home page. Checks every href/src (pages, assets, downloads), anchors, and
// flags root-relative links that do not start with the base path.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ATTR_RE = /\b(href|src)=(?:"([^"]*)"|'([^']*)')/g;
const decodeEntities = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'");
const isExternal = (u) => /^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith('//');

export function extractLinks(html) {
  const out = [];
  for (const m of html.matchAll(ATTR_RE)) out.push(decodeEntities(m[2] ?? m[3] ?? ''));
  return out;
}
const ids = (html) => new Set([...html.matchAll(/\bid="([^"]*)"/g)].map((m) => m[1]));

function finish(result) {
  result.broken = result.problems.length;
  return result;
}

/** File mode: resolve links as a browser would from file://. Returns reached file set. */
export function crawlDir(dir, { basePath = '/circularhabitat/' } = {}) {
  const root = path.resolve(dir);
  const queue = [path.join(root, 'index.html')];
  const seen = new Set();
  const reached = new Set();
  const problems = [];
  let checked = 0;
  while (queue.length) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    const html = fs.readFileSync(file, 'utf8');
    const here = path.relative(root, file);
    for (const raw of extractLinks(html)) {
      if (raw === '' || isExternal(raw)) continue;
      checked++;
      if (raw.startsWith('/') && !raw.startsWith(basePath)) { problems.push(`${here}: root-relative link outside base path: ${raw}`); continue; }
      const [pathPart, frag] = raw.replace(/\?[^#]*/, '').split('#');
      let target;
      try { target = pathPart ? path.resolve(path.dirname(file), decodeURIComponent(pathPart)) : file; } catch { problems.push(`${here}: bad encoding in ${raw}`); continue; }
      if (raw.startsWith('/')) target = path.join(root, decodeURIComponent(pathPart.slice(basePath.length)));
      if (!target.startsWith(root)) { problems.push(`${here}: link escapes site root: ${raw}`); continue; }
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) { problems.push(`${here}: broken link ${raw}`); continue; }
      reached.add(target);
      if (target.endsWith('.html')) {
        if (frag && !ids(fs.readFileSync(target, 'utf8')).has(decodeURIComponent(frag))) problems.push(`${here}: missing anchor #${frag} in ${raw}`);
        queue.push(target);
      }
    }
  }
  return finish({ mode: 'dir', pages: seen.size, linksChecked: checked, filesReached: reached.size, reached, problems });
}

/** HTTP mode: every URL must return 200. */
export async function crawlUrl(startUrl) {
  const start = new URL(startUrl.endsWith('/') ? startUrl : startUrl + '/');
  const basePath = start.pathname;
  const queue = [new URL('index.html', start).href];
  const seen = new Map();
  const problems = [];
  let checked = 0;
  while (queue.length) {
    const url = queue.shift();
    if (seen.has(url)) continue;
    const res = await fetch(url);
    const type = res.headers.get('content-type') ?? '';
    seen.set(url, res.status);
    if (res.status !== 200) { problems.push(`${res.status} ${url}`); await res.arrayBuffer(); continue; }
    if (!type.includes('text/html')) { await res.arrayBuffer(); continue; }
    const html = await res.text();
    for (const raw of extractLinks(html)) {
      if (raw === '' || isExternal(raw)) continue;
      checked++;
      if (raw.startsWith('/') && !raw.startsWith(basePath)) problems.push(`${url}: root-relative link outside base path: ${raw}`);
      const next = new URL(raw, url);
      if (next.origin !== start.origin || !next.pathname.startsWith(basePath)) { problems.push(`${url}: link leaves base path: ${raw}`); continue; }
      next.hash = '';
      if (!seen.has(next.href)) queue.push(next.href);
    }
  }
  return finish({ mode: 'url', start: start.href, urlsFetched: seen.size, linksChecked: checked, statuses: Object.fromEntries(seen), problems });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
  const base = arg('base') ?? '/circularhabitat/';
  const result = arg('url') ? await crawlUrl(arg('url')) : crawlDir(arg('dir') ?? 'dist', { basePath: base });
  const { reached, statuses, ...summary } = result;
  console.log(JSON.stringify(summary, null, 2));
  if (statuses) console.log([...Object.entries(statuses)].map(([u, s]) => `${s} ${u}`).join('\n'));
  process.exit(result.broken ? 1 : 0);
}
