// Single place for build settings. Everything can be overridden by env vars
// or by CLI flags (--content, --out, --base) in scripts/build.mjs.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function resolveConfig(argv = process.argv.slice(2), env = process.env) {
  const flag = (name) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  return {
    root: ROOT,
    // Repo-relative content dir. Override: CONTENT_DIR=/some/path or --content /some/path
    contentDir: path.resolve(ROOT, flag('content') ?? env.CONTENT_DIR ?? 'content'),
    // Override: OUT_DIR=/some/path or --out /some/path
    outDir: path.resolve(ROOT, flag('out') ?? env.OUT_DIR ?? 'dist'),
    siteDir: path.join(ROOT, 'site'),
    // Public base path. All generated links are relative, so the site works
    // under any base path and from file://. This value is only used by the
    // link checker (HTTP mode) to flag root-relative links outside the base.
    basePath: flag('base') ?? env.BASE_PATH ?? '/circularhabitat/',
  };
}
