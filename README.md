# Circular Habitat

Open, free building plans for small structures: cabins, saunas, compost toilets, animal housing and more. Each build comes with its plans, a materials and tools list, a step-by-step manual, a safety note, and full provenance for every source it draws on.

This repository holds the content and the static site that publishes it. Work happens through pull requests.

## Licensing

Our own content is dedicated to the public domain under CC0 1.0 (see `LICENSE`). Plans and material imported from other projects keep their own open licenses. Each build folder states the license of what it contains, with attribution, in its `LICENSE.md`, `provenance.md` and `plans/SOURCES.md`.

## Safety

These plans are not engineering approval. Check your local building rules and, where needed, consult a qualified builder before you build.

## Site

Static site generator for the Circular Habitat build library.
Planned home: `https://resourcelab.dk/circularhabitat/`.

### Layout

```
content/builds/<slug>/   source packages (read-only input)
scripts/build.mjs        the generator (Node 20+, ESM)
scripts/check-links.mjs  link checker (file mode and HTTP mode)
scripts/lib/             CSV parser, zip writer, markdown helpers, content loader
site/templates/          HTML templates (plain JS template strings)
site/pages/              site copy for Home, About, Safety (markdown)
site/assets/             CSS and the small Library filter script
test/                    node --test suite
dist/                    generated output (git-ignored)
```

### Build

```sh
npm ci
npm run build                      # reads ./content, writes ./dist
CONTENT_DIR=/path/to/content npm run build        # content elsewhere
npm run build -- --content /path/to/content --out /tmp/site   # same, with flags
npm test                           # builds into a temp dir and checks the result
```

Dependencies are pinned in `package-lock.json`: `marked` 18.4.0 (markdown) and `js-yaml` 4.3.2 (frontmatter).
Nothing under `content/` is ever modified. `CONTENT_DIR` defaults to `./content`.

### Paths and base path

Every link, asset and download is relative, so `dist/` works under `/circularhabitat/`
and also opened from disk as `dist/index.html`. Page links name `index.html` explicitly
so they also work from `file://`. `BASE_PATH` (default `/circularhabitat/`) is only used
by the link checker in HTTP mode to flag root-relative links outside the base.

### Check it like a user

```sh
mkdir -p _serve && ln -sfn ../dist _serve/circularhabitat
(cd _serve && python3 -m http.server 8789 --bind 0.0.0.0) &
node scripts/check-links.mjs --url http://127.0.0.1:8789/circularhabitat/   # every URL must return 200
node scripts/check-links.mjs --dir dist                                      # same, from the file system
```

### What the generator does

- Home, Library (filter by type and style; without JS the full list shows), one page per build, About, Safety.
- Build page: safety note first, at a glance, overview, plan files (download each), materials and tools
  as tables plus CSV download, manual rendered plus `manual.md` download, source / author / license /
  attribution, known gaps, all downloads, and a zip of the whole package.
- Gaps: missing or null fields show `[Not in source]`; markers already in the source files are highlighted.
- License: from `LICENSE.md` when present; otherwise `source_license` in `build.md` plus `plans/SOURCES.md`.
- The fixed safety note is read from `build.md` (all builds must agree) and is not hand-copied.
- Plan files and downloads are copied byte for byte; names with spaces or umlauts are URL-encoded in links.
- The build fails if any content file contains a forbidden word, or if content problems are found.
- No tracking, no analytics, no third-party requests; system fonts only.

On a narrow screen, wide tables scroll sideways inside their wrapper.

Set `BUILD_REPORT=1` to print per-build gap counts after the build.
