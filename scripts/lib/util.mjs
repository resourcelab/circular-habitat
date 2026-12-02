export const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Encode each path segment (spaces, umlauts, parentheses) but keep the slashes. */
export const urlPath = (p) => p.split('/').map((s) => encodeURIComponent(s).replace(/[()']/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');

export const humanize = (id) => {
  const s = String(id).replace(/[-_]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function fmtSize(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const isBlank = (v) =>
  v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

/** Licence id such as cc-by-sa-4.0 -> { name, url }. Unknown ids are shown as written. */
export function describeLicense(id) {
  if (isBlank(id)) return null;
  let m = /^cc0-(\d\.\d)$/.exec(id);
  if (m) return { name: `CC0 ${m[1]}`, url: `https://creativecommons.org/publicdomain/zero/${m[1]}/` };
  m = /^cc-by(-sa)?-(\d\.\d)$/.exec(id);
  if (m) {
    const kind = m[1] ? 'by-sa' : 'by';
    return { name: `CC ${kind.toUpperCase()} ${m[2]}`, url: `https://creativecommons.org/licenses/${kind}/${m[2]}/` };
  }
  return { name: String(id), url: null };
}

const GAP_RE = /\[Not in source[^\]<]*\]/g;
/** Wrap "[Not in source...]" markers in text nodes (not inside tags) in a visible <mark>. */
export function markGaps(html) {
  return html.replace(/(<[^>]*>)|([^<]+)/g, (all, tag, text) =>
    tag ? tag : text.replace(GAP_RE, (m) => `<mark class="gap">${m}</mark>`));
}
export const countGaps = (text) => (String(text).match(GAP_RE) || []).length;
export const GAP = '<mark class="gap">[Not in source]</mark>';

// Built from pieces so this file never contains the word itself.
export const FORBIDDEN_RE = new RegExp(['fre', 'sco'].join(''), 'i');
