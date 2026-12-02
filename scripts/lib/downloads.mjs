// Decides where each content file lands under <build>/downloads/ in the site.
// Content files are copied byte for byte; only the destination name gets a slug prefix.
export function planDownloads(b) {
  const roleOf = (rel) => {
    if (rel === 'build.md') return 'record';
    if (rel === (typeof b.data.manual === 'string' && b.data.manual.trim() ? b.data.manual : 'manual.md')) return 'manual';
    if (rel === (typeof b.data.materials_list === 'string' ? b.data.materials_list : 'materials.csv')) return 'materials';
    if (rel === (typeof b.data.tools_list === 'string' ? b.data.tools_list : 'tools.csv')) return 'tools';
    if (rel === 'provenance.md') return 'provenance';
    if (rel === 'LICENSE.md') return 'license';
    return 'other';
  };
  const items = [];
  for (const rel of b.files) {
    if (rel.startsWith('plans/')) items.push({ src: rel, dest: `downloads/plans/${rel.slice('plans/'.length)}`, role: 'plan' });
    else items.push({ src: rel, dest: `downloads/${b.slug}-${rel.replace(/\//g, '-')}`, role: roleOf(rel) });
  }
  return { items, bundle: `downloads/${b.slug}.zip`, byRole: (r) => items.filter((i) => i.role === r) };
}
