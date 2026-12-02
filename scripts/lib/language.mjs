// Language of a plan file, taken from the package itself.
// A file is labeled only when build.md frontmatter or plans/SOURCES.md says the language,
// or when its filename carries a non-English letter and those same notes name the language.
// There is no list of guessed words.

const GERMAN_AND_ENGLISH = /german\s+and\s+english/i;
const GERMAN = /\bgerman\b/i;

export function languageLabel(text) {
  if (!text) return null;
  if (GERMAN_AND_ENGLISH.test(text)) return 'German and English';
  if (GERMAN.test(text)) return 'German';
  return null;
}

function basename(rel) {
  return rel.split('/').pop();
}

/** Titles in plan_files whose path is this file, or a directory that contains it. */
function frontmatterTexts(build, rel) {
  const texts = [];
  for (const entry of build.data.plan_files ?? []) {
    if (!entry || typeof entry.path !== 'string') continue;
    const covers = entry.path === rel || (entry.path.endsWith('/') && rel.startsWith(entry.path));
    if (covers && entry.title) texts.push(String(entry.title));
  }
  return texts;
}

function rowLabel(sources, rel) {
  const base = basename(rel);
  const inPlans = rel.replace(/^plans\//, '');
  for (const line of sources.split(/\n/)) {
    if (!line.trim().startsWith('|')) continue;
    if (!line.includes(base) && !line.includes(inPlans)) continue;
    const label = languageLabel(line);
    if (label) return label;
  }
  return null;
}

/**
 * @returns {'German' | 'German and English' | null}
 */
export function planFileLanguage(build, rel) {
  for (const text of frontmatterTexts(build, rel)) {
    const label = languageLabel(text);
    if (label) return label;
  }
  const sources = build.sources ?? '';
  if (!sources) return null;
  const fromRow = rowLabel(sources, rel);
  if (fromRow) return fromRow;
  if (rel.startsWith('plans/drawings/') && /drawing labels are in German/i.test(sources)) return 'German';
  // Filename signal: a non-ASCII letter (for example ü) is not an English name.
  // The label still comes from the package notes, which say which language that is.
  if (/[^\u0000-\u007f]/.test(basename(rel))) {
    const named = languageLabel(sources);
    if (named === 'German' || named === 'German and English') return 'German';
  }
  return null;
}
