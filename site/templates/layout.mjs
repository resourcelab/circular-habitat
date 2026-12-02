import { esc } from '../../scripts/lib/util.mjs';

export const SITE_NAME = 'Circular Habitat';

const NAV = [
  ['home', 'Home', 'index.html'],
  ['library', 'Library', 'library/index.html'],
  ['about', 'About', 'about/index.html'],
  ['safety', 'Safety', 'safety/index.html'],
];

/** root: relative path back to the site root ('' , '../' or '../../'). All links are relative. */
export function layout({ title, description, root, active, main, scripts = [] }) {
  const nav = NAV.map(([id, label, href]) =>
    `<li><a href="${root}${href}"${active === id ? ' aria-current="page"' : ''}>${label}</a></li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}${title === SITE_NAME ? '' : ` · ${SITE_NAME}`}</title>
<meta name="description" content="${esc(description)}">
<link rel="stylesheet" href="${root}assets/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap bar">
    <a class="brand" href="${root}index.html">${SITE_NAME}</a>
    <nav aria-label="Main"><ul>${nav}</ul></nav>
  </div>
</header>
<main id="main" class="wrap">
${main}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p><a href="${root}safety/index.html">Safety and building rules</a> · <a href="${root}about/index.html#licenses">License and attribution</a></p>
    <p class="muted">Free-to-adapt building plans. No tracking, no cookies, no third-party requests.</p>
  </div>
</footer>
${scripts.map((s) => `<script src="${root}${s}" defer></script>`).join('\n')}
</body>
</html>
`;
}
