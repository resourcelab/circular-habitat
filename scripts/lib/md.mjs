import { marked } from 'marked';
import { esc, markGaps } from './util.mjs';

marked.setOptions({ gfm: true, breaks: false });

const SAFETY_LINE_RE = /^>\s*\*\*Safety note:\*\*.*$/gm;

/** Pull the fixed safety note text out of a markdown body, or null. */
export function extractSafetyNote(md) {
  const m = /^>\s*\*\*Safety note:\*\*\s*(.+)$/m.exec(md);
  return m ? m[1].trim() : null;
}

export function stripSafetyNote(md) {
  return md.replace(SAFETY_LINE_RE, '').replace(/\n{3,}/g, '\n\n');
}

const slugify = (s) => s.toLowerCase().replace(/<[^>]*>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Render markdown to HTML.
 * headingShift: demote headings (h1 -> h(1+shift)), capped at h6.
 * idPrefix: gives headings stable ids for deep links.
 */
export function renderMarkdown(md, { headingShift = 0, idPrefix = '' } = {}) {
  let html = marked.parse(md);
  const seen = new Map();
  html = html.replace(/<h([1-6])>([\s\S]*?)<\/h\1>/g, (_, d, inner) => {
    const depth = Math.min(6, Number(d) + headingShift);
    let id = idPrefix + slugify(inner);
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n) id += `-${n + 1}`;
    return `<h${depth} id="${esc(id)}">${inner}</h${depth}>`;
  });
  html = html.replace(/<table>/g, '<div class="table-wrap" role="region" aria-label="Table, scrolls sideways on small screens" tabindex="0"><table>')
    .replace(/<\/table>/g, '</table></div>');
  html = html.replace(/<a href="(https?:\/\/[^"]*)"/g, '<a href="$1" rel="noopener noreferrer"');
  return markGaps(html);
}
