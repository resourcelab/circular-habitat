import path from 'node:path';
import { layout, SITE_NAME } from './layout.mjs';
import { underTitle, provenanceNotes } from '../editorial.mjs';
import { renderMarkdown, stripSafetyNote } from '../../scripts/lib/md.mjs';
import { parseCsv } from '../../scripts/lib/csv.mjs';
import { planFileLanguage } from '../../scripts/lib/language.mjs';
import { esc, urlPath, humanize, fmtSize, isBlank, describeLicense, markGaps, GAP } from '../../scripts/lib/util.mjs';

const SIZE_CLASS = { under_20m2: 'Under 20 m²', '20_to_50m2': '20–50 m²', '50_to_100m2': '50–100 m²', over_100m2: 'Over 100 m²' };
const SIZE_ORDER = ['under_20m2', '20_to_50m2', '50_to_100m2', 'over_100m2'];
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg']);
const UNPUBLISHED = new Set(['candidate', 'under_review', 'incomplete']);
const NOT_RATED = 'Not rated yet';

const val = (v) => (isBlank(v) ? GAP : esc(v));
const difficultyHtml = (v) => (isBlank(v) ? NOT_RATED : esc(v));
// A class is derived only from a single stated footprint. Conflicting, missing, or blank figures are not a class.
const unambiguousFootprint = (fp) => !!fp && fp.source === 'stated' && !isBlank(fp.as_stated_in_source);
const sizeClassHtml = (id) => (id
  ? `${esc(SIZE_CLASS[id] ?? humanize(id))} <span class="muted">(derived by us from the figures above; see footprint note)</span>`
  : NOT_RATED);
const licenseLink = (id) => {
  const l = describeLicense(id);
  if (!l) return GAP;
  return l.url ? `<a href="${esc(l.url)}" rel="noopener noreferrer">${esc(l.name)}</a>` : esc(l.name);
};
const safetyBox = (note, root, cls = '') => `<aside class="safety ${cls}" aria-label="Safety note">
  <h2 class="safety-title">Safety note</h2>
  <p>${esc(note)}</p>
  <p class="small"><a href="${root}safety/index.html">Safety and building rules</a> · <a href="${root}downloads/safety-note.md" download>Download the safety note</a></p>
</aside>`;

export function buildFacts(b) {
  const d = b.data;
  const fp = d.footprint ?? {};
  const fpSource = fp.source;
  return {
    type: d.building_type, style: d.style,
    typeLabel: isBlank(d.building_type) ? null : humanize(d.building_type),
    styleLabel: isBlank(d.style) ? null : humanize(d.style),
    footprint: fp.as_stated_in_source,
    fpSource,
    footprintConflict: fp.source === 'stated_inconsistent',
    sizeClassId: unambiguousFootprint(fp) && !isBlank(d.size_class) ? d.size_class : '',
    statusLabel: isBlank(d.pipeline_status) ? null : humanize(d.pipeline_status),
    unpublished: UNPUBLISHED.has(d.pipeline_status),
    difficulty: d.difficulty,
  };
}

function card(b, root) {
  const f = buildFacts(b);
  const conflict = f.footprintConflict ? '<span class="chip chip-conflict">Source conflict</span> ' : '';
  return `<li class="card" data-type="${esc(f.type ?? '')}" data-style="${esc(f.style ?? '')}" data-size="${esc(f.sizeClassId)}" data-difficulty="${esc(isBlank(f.difficulty) ? '' : f.difficulty)}">
  <h3><a href="${root}builds/${urlPath(b.slug)}/index.html">${esc(b.data.title)}</a></h3>
  <p class="chips"><span class="chip">${f.typeLabel ? esc(f.typeLabel) : GAP}</span><span class="chip">${f.styleLabel ? esc(f.styleLabel) : GAP}</span>${f.statusLabel ? `<span class="chip chip-status">${esc(f.statusLabel)}</span>` : ''}</p>
  <dl class="mini">
    <div><dt>Footprint (as stated in source)</dt><dd>${conflict}<span class="clamp">${val(f.footprint)}</span></dd></div>
    <div><dt>Difficulty</dt><dd>${difficultyHtml(f.difficulty)}</dd></div>
    <div><dt>Plan files</dt><dd>${b.planFiles.length || GAP} · <span class="muted">downloads on the build page</span></dd></div>
  </dl>
</li>`;
}

export function homePage({ builds, safetyNote, introHtml }) {
  const root = '';
  const main = `<section class="hero">
  <h1>${SITE_NAME}</h1>
  <div class="lead">${introHtml}</div>
  <p><a class="btn" href="library/index.html">Browse the library</a></p>
</section>
${safetyBox(safetyNote, root)}
<section aria-labelledby="builds-h">
  <h2 id="builds-h">Builds</h2>
  <ul class="cards">${builds.map((b) => card(b, root)).join('\n')}</ul>
</section>`;
  return layout({ title: SITE_NAME, description: 'Free-to-adapt building plans for community self-builds.', root, active: 'home', main });
}

export function libraryPage({ builds }) {
  const root = '../';
  const uniq = (k) => [...new Set(builds.map((b) => b.data[k]).filter((v) => !isBlank(v)))].sort();
  const opts = (k) => uniq(k).map((v) => `<option value="${esc(v)}">${esc(humanize(v))}</option>`).join('');
  // Absent until some build actually has a rating. No guessed scale.
  const rated = uniq('difficulty');
  const difficultyFilter = rated.length
    ? `<label>Difficulty <select id="f-difficulty" name="difficulty"><option value="">All difficulties</option>${rated.map((v) => `<option value="${esc(v)}">${esc(String(v))}</option>`).join('')}</select></label>`
    : '';
  const sizeIds = SIZE_ORDER.filter((id) => builds.some((b) => buildFacts(b).sizeClassId === id));
  const sizeFilter = sizeIds.length
    ? `<label>Size class <select id="f-size" name="size"><option value="">All sizes</option>${sizeIds.map((id) => `<option value="${esc(id)}">${esc(SIZE_CLASS[id] ?? humanize(id))}</option>`).join('')}</select></label>`
    : '';
  const main = `<h1>Library</h1>
<p>${builds.length} build${builds.length === 1 ? '' : 's'}. Each page has the plans, materials, tools, manual and source details, all downloadable.</p>
<form class="filters" id="filters" hidden aria-label="Filter builds">
  <label>Building type <select id="f-type" name="type"><option value="">All types</option>${opts('building_type')}</select></label>
  <label>Style <select id="f-style" name="style"><option value="">All styles</option>${opts('style')}</select></label>
  ${sizeFilter}
  ${difficultyFilter}
  <button type="button" id="f-reset">Reset</button>
</form>
<p id="f-status" class="muted" role="status" aria-live="polite"></p>
<ul class="cards" id="cards">${builds.map((b) => card(b, root)).join('\n')}</ul>
<p id="f-empty" class="muted" hidden>No builds match these filters.</p>`;
  return layout({ title: 'Library', description: 'All builds in the Circular Habitat library.', root, active: 'library', main, scripts: ['assets/library.js'] });
}

function csvTable(csv, label, dlHref) {
  if (csv === null) return `<p>No ${label} file in this package: ${GAP}</p>`;
  const { header, rows } = parseCsv(csv);
  const cell = (c) => (c.trim() === '' ? '<span class="muted" title="empty in source">–</span>' : markGaps(esc(c)));
  return `<div class="table-wrap" role="region" aria-label="${esc(label)} table, scrolls sideways on small screens" tabindex="0"><table>
<caption class="sr-only">${esc(label)}: ${rows.length} rows</caption>
<thead><tr>${header.map((h) => `<th scope="col">${esc(humanize(h))}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`).join('\n')}</tbody>
</table></div>
<p><a class="btn btn-small" href="${dlHref}" download>Download ${esc(label)} (CSV)</a></p>`;
}

function planList(b, dl) {
  const fm = b.data.plan_files ?? [];
  const entryFor = new Map();
  const order = [];
  const add = (rel, entry) => { if (!entryFor.has(rel)) { entryFor.set(rel, entry ?? null); order.push(rel); } };
  for (const e of fm) {
    if (e.path.endsWith('/')) b.planFiles.filter((f) => f.startsWith(e.path) && !fm.some((x) => x.path === f)).forEach((f) => add(f, { ...e, title: `${e.title}: ${path.posix.basename(f)}` }));
    else add(e.path, e);
  }
  b.planFiles.forEach((f) => add(f, null));
  if (!order.length) return `<p>No plan files in this package: ${GAP}</p>`;
  const items = order.map((rel) => {
    const e = entryFor.get(rel);
    const item = dl.items.find((i) => i.src === rel);
    const href = urlPath(item.dest);
    const name = path.posix.basename(rel);
    const ext = path.extname(rel).toLowerCase();
    const kind = e ? humanize(e.kind) : 'Supporting note';
    const size = fmtSize(b.sizes[rel]);
    const lang = planFileLanguage(b, rel);
    const langTag = lang ? ` <span class="chip chip-lang">${esc(lang)}</span>` : '';
    const thumb = IMAGE_EXT.has(ext) ? `<a class="thumb" href="${href}"><img src="${href}" alt="${esc(e?.title ?? name)}" loading="lazy" width="160" height="120"></a>` : '';
    return `<li>${thumb}<div><strong>${esc(e?.title ?? name)}</strong>
<span class="muted">${esc(kind)} · ${esc(name)}</span>${langTag}<span class="muted"> · ${size}</span><br>
<a href="${href}" download>Download ${esc(name)}</a></div></li>`;
  });
  return `<ul class="files">${items.join('\n')}</ul>`;
}

const dlLink = (label, href, size) => `<li><a href="${href}" download>${esc(label)}</a>${size ? ` <span class="muted">(${size})</span>` : ''}</li>`;

export function buildPage(b, { safetyNote, dl }) {
  const root = '../../';
  const d = b.data;
  const f = buildFacts(b);
  const href = (item) => urlPath(`downloads/${item.dest.slice('downloads/'.length)}`);
  const one = (role) => dl.byRole(role)[0];
  const fpNote = f.fpSource === 'not_stated' ? 'The source states no footprint.' : '';
  const conflictTag = f.footprintConflict ? ' <span class="chip chip-conflict">Source conflict</span>' : '';
  const areaM2 = d.area_m2_converted ?? d.footprint?.area_m2_converted;
  const areaConv = areaM2 ? `<div><dt>Area (our conversion)</dt><dd>≈ ${esc(areaM2)} m² <span class="muted">(converted by us; not printed in the source)</span></dd></div>` : '';
  const sizeClass = sizeClassHtml(f.sizeClassId);
  const mats = isBlank(d.materials) ? GAP : esc(d.materials.map(humanize).join(', '));

  const attribution = !isBlank(d.required_attribution) ? `<blockquote>${esc(d.required_attribution)}</blockquote>`
    : (d.source_license === 'cc0-1.0' ? 'None required by the source license (CC0).' : GAP);
  const licenseIdUsed = d.source_license;
  const ourLic = d.our_content_license;
  const licenseFromFile = b.license !== null;

  const overview = renderMarkdown(stripSafetyNote(b.body).replace(/^\s*#\s+.*\n/, ''), { headingShift: 2, idPrefix: 'overview-' });
  const manual = b.manual === null ? `<p>No manual in this package: ${GAP}</p>` : renderMarkdown(stripSafetyNote(b.manual), { headingShift: 2, idPrefix: 'manual-' });
  const gaps = (d.gaps_flagged ?? []).map((g) => {
    if (g.field === 'difficulty') return `<li><strong>${esc(humanize(g.field))}</strong>: ${NOT_RATED}</li>`;
    return `<li><strong>${esc(humanize(g.field))}</strong>: ${/not in source/i.test(g.note) ? `${GAP} ` : ''}${esc(g.note)}</li>`;
  }).join('');

  const planSources = b.sources ? `<details><summary>Where each plan file came from (plans/SOURCES.md)</summary>${renderMarkdown(stripSafetyNote(b.sources), { headingShift: 3, idPrefix: 'sources-' })}</details>` : '';
  const provFull = b.provenance ? `<details><summary>Full provenance record (provenance.md)</summary>${renderMarkdown(stripSafetyNote(b.provenance), { headingShift: 3, idPrefix: 'prov-' })}</details>` : `<p>No provenance.md in this package: ${GAP}</p>`;
  const licenseBlock = licenseFromFile
    ? `<h3>License file</h3><div class="license-file">${renderMarkdown(b.license, { headingShift: 3, idPrefix: 'license-' })}</div>`
    : `<p class="note">This package has no LICENSE.md, so the license shown is the <code>source_license</code> value in build.md${b.sources ? ' together with plans/SOURCES.md' : ''}.</p>`;

  const bundleName = `${b.slug}.zip`;
  const downloads = `<ul class="dl-list">
${dlLink(`Whole build as one zip (${bundleName})`, urlPath(dl.bundle), fmtSize(b.zipSize))}
${[['manual', 'Manual (Markdown)'], ['materials', 'Materials list (CSV)'], ['tools', 'Tools list (CSV)'], ['provenance', 'Provenance (Markdown)'], ['license', 'License (Markdown)'], ['record', 'Build record (build.md)']]
    .flatMap(([role, label]) => dl.byRole(role).map((i) => dlLink(label, href(i), fmtSize(b.sizes[i.src])))).join('\n')}
${dl.byRole('other').map((i) => dlLink(i.src, href(i), fmtSize(b.sizes[i.src]))).join('\n')}
<li><a href="${root}downloads/safety-note.md" download>Safety note (Markdown)</a></li>
</ul>
<p class="muted">Plan files have their own download links in the Plans section.</p>`;

  const shellLine = underTitle[b.slug];
  const typeNote = b.comments?.building_type;
  const provNote = provenanceNotes[b.slug];
  const main = `<p class="crumbs"><a href="${root}library/index.html">← Library</a></p>
<h1>${esc(d.title)}</h1>
${shellLine ? `<p class="under-title">${esc(shellLine)}</p>` : ''}
<p class="chips"><span class="chip">${f.typeLabel ? esc(f.typeLabel) : GAP}</span><span class="chip">${f.styleLabel ? esc(f.styleLabel) : GAP}</span>${f.statusLabel ? `<span class="chip chip-status">${esc(f.statusLabel)}</span>` : ''}</p>
${safetyBox(safetyNote, root)}
${f.unpublished ? `<p class="note"><strong>Status: ${esc(f.statusLabel)}.</strong> This build has not been approved for publication yet. Read it as a draft.</p>` : ''}
<p class="note">Where the source does not say, this page shows ${GAP}. Nothing is filled in by us.</p>
<nav class="toc" aria-label="On this page"><ul>
<li><a href="#glance">At a glance</a></li><li><a href="#overview">Overview</a></li><li><a href="#plans">Plans</a></li><li><a href="#materials">Materials</a></li><li><a href="#tools">Tools</a></li><li><a href="#manual">Manual</a></li><li><a href="#provenance">Source and license</a></li><li><a href="#gaps">Known gaps</a></li><li><a href="#downloads">Downloads</a></li></ul></nav>
<p><a class="btn" href="${urlPath(dl.bundle)}" download>Download the whole build (zip, ${fmtSize(b.zipSize)})</a></p>

<section id="glance"><h2>At a glance</h2>
<dl class="facts">
<div><dt>Building type</dt><dd>${f.typeLabel ? esc(f.typeLabel) : GAP}${typeNote ? `<span class="field-note">${esc(typeNote)}</span>` : ''}</dd></div>
<div><dt>Style</dt><dd>${f.styleLabel ? esc(f.styleLabel) : GAP}</dd></div>
<div><dt>Footprint (as stated in source)</dt><dd>${val(f.footprint)}${conflictTag}${fpNote ? ` <span class="muted">${esc(fpNote)}</span>` : ''}</dd></div>
${areaConv}
<div><dt>Size class</dt><dd>${sizeClass}</dd></div>
<div><dt>Difficulty</dt><dd>${difficultyHtml(d.difficulty)}</dd></div>
<div><dt>Materials</dt><dd>${mats}</dd></div>
<div><dt>Language</dt><dd>${d.language === 'en' ? 'English' : val(d.language)}</dd></div>
<div><dt>Pipeline status</dt><dd>${f.statusLabel ? esc(f.statusLabel) : GAP}${d.pipeline_log_status ? ` <span class="muted">(${esc(d.pipeline_log_status)})</span>` : ''}</dd></div>
</dl></section>

<section id="overview"><h2>Overview</h2><div class="prose">${overview}</div>
${isBlank(d.local_adaptation_required) ? '' : `<p class="note"><strong>Local adaptation required.</strong> ${esc(d.local_adaptation_required)}</p>`}
${isBlank(d.adaptation_notes) ? '' : `<p><strong>Adaptation notes.</strong> ${esc(d.adaptation_notes)}</p>`}</section>

<section id="plans"><h2>Plans</h2>${planList(b, dl)}</section>

<section id="materials"><h2>Materials</h2>${csvTable(b.materialsCsv, 'materials list', one('materials') ? href(one('materials')) : '#')}</section>

<section id="tools"><h2>Tools</h2>${csvTable(b.toolsCsv, 'tools list', one('tools') ? href(one('tools')) : '#')}</section>

<section id="manual"><h2>Manual</h2>
${one('manual') ? `<p><a class="btn btn-small" href="${href(one('manual'))}" download>Download manual.md</a></p>` : ''}
<div class="prose">${manual}</div></section>

<section id="provenance"><h2>Source and license</h2>
${provNote ? `<p class="note">${esc(provNote)}</p>` : ''}
<dl class="facts">
<div><dt>Source</dt><dd>${isBlank(d.source_url) ? GAP : `<a href="${esc(d.source_url)}" rel="noopener noreferrer">${esc(d.source_url)}</a>`}</dd></div>
<div><dt>Original author</dt><dd>${val(d.original_author)}</dd></div>
<div><dt>Source license</dt><dd>${licenseLink(licenseIdUsed)}</dd></div>
<div><dt>License of our additions</dt><dd>${licenseLink(ourLic)}${!isBlank(ourLic) && ourLic !== licenseIdUsed ? ' <span class="muted">(applies to our own additions only; the adapted source material keeps the source license)</span>' : ''}</dd></div>
<div><dt>Required attribution</dt><dd>${attribution}</dd></div>
</dl>
${licenseBlock}
${planSources}
${provFull}</section>

<section id="gaps"><h2>Known gaps</h2>${gaps ? `<ul>${gaps}</ul>` : `<p>No gaps are listed for this build. That does not mean the source is complete.</p>`}</section>

<section id="downloads"><h2>Downloads</h2>${downloads}</section>`;
  return layout({ title: d.title, description: `${d.title}: plans, materials, tools, manual and source details.`, root, active: 'library', main });
}

export function aboutPage({ builds, textHtml }) {
  const root = '../';
  const rows = builds.map((b) => {
    const d = b.data;
    return `<tr><th scope="row"><a href="${root}builds/${urlPath(b.slug)}/index.html">${esc(d.title)}</a></th><td>${val(d.original_author)}</td><td>${licenseLink(d.source_license)}</td><td>${licenseLink(d.our_content_license)}</td></tr>`;
  }).join('\n');
  const main = `<h1>About</h1>
<div class="prose">${textHtml}</div>
<h2 id="licenses">License and attribution by build</h2>
<div class="table-wrap" role="region" aria-label="Licenses by build, scrolls sideways on small screens" tabindex="0"><table>
<thead><tr><th scope="col">Build</th><th scope="col">Original author</th><th scope="col">Source license</th><th scope="col">License of our additions</th></tr></thead>
<tbody>${rows}</tbody></table></div>
<p class="muted">Read from each build’s build.md. Each build page shows the full attribution and license text.</p>`;
  return layout({ title: 'About and license', description: 'About Circular Habitat, its license and how imported plans are credited.', root, active: 'about', main });
}

export function safetyPage({ safetyNote, textHtml }) {
  const root = '../';
  const main = `<h1>Safety</h1>
${safetyBox(safetyNote, root, 'safety-big')}
<div class="prose">${textHtml}</div>`;
  return layout({ title: 'Safety', description: 'Safety note and building rules.', root, active: 'safety', main });
}
