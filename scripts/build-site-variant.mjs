import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { comFooterPages, footerPages, renderFooter } from '../website/scripts/footer-template.mjs';
import { englishPages, origin as canonicalOrigin, pages, searchFiles, seoHead } from '../website/scripts/seo.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceSite = join(repoRoot, 'website');
const variantsPath = join(sourceSite, 'scripts/site-variants.json');

const LANGUAGE_LABELS = {
  zh: '中文',
  en: 'EN',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
  fr: 'Français',
};

const EXCLUDED_STATIC_ENTRIES = new Set([
  'scripts',
  'locales',
  '_worker.js',
  '_routes.json',
  '_headers',
  'DESIGN.md',
  '.DS_Store',
]);

const EXCLUDED_STATIC_PREFIXES = [
  'guides/content',
  'privacy',
];

const EXCLUDED_BASENAMES = new Set([
  '.DS_Store',
  '.gitattributes',
]);

export function readVariants() {
  return JSON.parse(readFileSync(variantsPath, 'utf8'));
}

export function formatLanguageNamesLine(languageOrder) {
  const expected = Object.keys(LANGUAGE_LABELS).sort();
  const provided = [...languageOrder].sort();
  if (expected.length !== provided.length || expected.some((code, index) => code !== provided[index])) {
    throw new Error(`Invalid languageOrder: ${JSON.stringify(languageOrder)}`);
  }
  const entries = languageOrder.map(code => `${code}: '${LANGUAGE_LABELS[code]}'`).join(', ');
  return `  const names = { ${entries} };`;
}

function isSameOrInside(child, parent) {
  const rel = relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function resolveReal(targetPath) {
  const absolute = resolve(targetPath);
  const missingSegments = [];
  let cursor = absolute;
  while (!existsSync(cursor)) {
    const parent = dirname(cursor);
    if (parent === cursor) break;
    missingSegments.unshift(cursor.slice(parent.length).replace(/^[/\\]+/, ''));
    cursor = parent;
  }
  const base = existsSync(cursor) ? realpathSync(cursor) : cursor;
  return missingSegments.length ? join(base, ...missingSegments) : base;
}

export function assertSafeOutputDir(destination) {
  const realRepo = realpathSync(repoRoot);
  const realSource = realpathSync(sourceSite);
  const realOutputRoot = resolveReal(join(realRepo, 'output'));
  const realDest = resolveReal(destination);

  if (realDest === parse(realDest).root) {
    throw new Error(`Refusing to write build output to filesystem root: ${destination}`);
  }
  if (isSameOrInside(realRepo, realDest)) {
    throw new Error(`Refusing to overwrite repository or an ancestor directory: ${destination}`);
  }
  if (isSameOrInside(realDest, realSource) || isSameOrInside(realSource, realDest)) {
    throw new Error(`Refusing to overwrite or nest build output inside website source: ${destination}`);
  }
  if (isSameOrInside(realDest, realRepo) && (!isSameOrInside(realDest, realOutputRoot) || realDest === realOutputRoot)) {
    throw new Error(`Refusing to write repository build output outside output/<subdir>: ${destination}`);
  }
}

function replaceRegion(source, name, html, fileLabel) {
  const start = `<!-- shared-${name}:start -->`;
  const end = `<!-- shared-${name}:end -->`;
  if (source.split(start).length !== 2 || source.split(end).length !== 2 || source.indexOf(start) > source.indexOf(end)) {
    throw new Error(`${fileLabel}: expected one ordered shared-${name} region.`);
  }
  return source.slice(0, source.indexOf(start)) + html + source.slice(source.indexOf(end) + end.length);
}

function walkFiles(dir, result = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, result);
    else result.push(full);
  }
  return result;
}

// Enforce deterministic, web-server-readable permissions (0755 dirs, 0644 files) so staging via mkdtempSync
// or host umask never produces 0700 directories or inconsistent file modes.
function normalizePermissions(rootDir) {
  chmodSync(rootDir, 0o755);
  for (const entry of readdirSync(rootDir, { withFileTypes: true })) {
    const full = join(rootDir, entry.name);
    if (entry.isDirectory()) normalizePermissions(full);
    else if (entry.isFile()) chmodSync(full, 0o644);
  }
}

export function buildSiteVariant({ target = 'cn', outDir, variantsOverride } = {}) {
  const allVariants = variantsOverride || readVariants();
  const base = allVariants.com;
  const variant = allVariants[target];
  if (!base || !variant) throw new Error(`Unknown site variant: ${target}`);
  if (base.origin !== canonicalOrigin) {
    throw new Error(`site-variants.json com.origin (${base.origin}) diverged from website/scripts/seo.mjs (${canonicalOrigin})`);
  }

  const destination = resolve(repoRoot, outDir || join('output/sites', target));
  assertSafeOutputDir(destination);

  // Build in a sibling staging directory on the same filesystem, then swap only after every step succeeds.
  mkdirSync(dirname(destination), { recursive: true });
  const staging = mkdtempSync(join(dirname(destination), '.rminte-site-staging-'));
  try {
    cpSync(sourceSite, staging, {
      recursive: true,
      filter: src => {
        const rel = relative(sourceSite, src);
        if (!rel) return true;
        const posixRel = rel.split(sep).join('/');
        const parts = posixRel.split('/');
        if (EXCLUDED_BASENAMES.has(parts.at(-1))) return false;
        if (target !== 'com') {
          if (EXCLUDED_STATIC_ENTRIES.has(parts[0])) return false;
          if (EXCLUDED_STATIC_PREFIXES.some(prefix => posixRel === prefix || posixRel.startsWith(prefix + '/'))) return false;
        }
        return true;
      },
    });

    // 1. Apply target language dropdown order in assets/i18n.js.
    const i18nFile = join(staging, 'assets/i18n.js');
    const i18nSource = readFileSync(i18nFile, 'utf8');
    const namesPattern = /^  const names = \{[^}]+\};$/m;
    if (!namesPattern.test(i18nSource)) {
      throw new Error('Could not find language names map in assets/i18n.js');
    }
    writeFileSync(i18nFile, i18nSource.replace(namesPattern, formatLanguageNamesLine(variant.languageOrder)));

    // 2. Write static visitor-language.js when the target does not run Cloudflare _worker.js geo detection.
    if (variant.defaultVisitorLanguage) {
      writeFileSync(
        join(staging, 'visitor-language.js'),
        `window.RM_DEFAULT_LANG = ${JSON.stringify(variant.defaultVisitorLanguage)};\n`,
      );
    }

    // 3. Rebuild SEO blocks for all registered pages and English search pages using target origin.
    const seoBlock = /<!-- SEO:[\s\S]*?<!-- \/SEO -->/;
    for (const [key, page] of Object.entries(pages)) {
      const file = join(staging, page.file);
      const html = readFileSync(file, 'utf8');
      if (!seoBlock.test(html)) throw new Error(`Missing SEO block in ${page.file}`);
      writeFileSync(file, html.replace(seoBlock, () => seoHead(key, 'zh', variant.origin)));
    }
    for (const [key, page] of Object.entries(englishPages)) {
      const file = join(staging, page.file);
      const html = readFileSync(file, 'utf8');
      if (!seoBlock.test(html)) throw new Error(`Missing SEO block in ${page.file}`);
      writeFileSync(file, html.replace(seoBlock, () => seoHead(key, 'en', variant.origin)));
    }

    // 4. Rebuild sitemap.xml and robots.txt for target origin.
    for (const [file, content] of Object.entries(searchFiles(variant.origin))) {
      writeFileSync(join(staging, file), content);
    }

    // 5. Re-render shared footer regions with target filing metadata (ICP / MPS).
    const englishFooterFiles = new Map(Object.values(englishPages).map(page => [page.file, 'en']));
    const allFooterFiles = [
      ...(target === 'com' ? comFooterPages : footerPages).map(file => [file, 'zh']),
      ...[...englishFooterFiles.entries()].filter(([file]) => existsSync(join(staging, file))),
    ];
    for (const [relFile, lang] of allFooterFiles) {
      const file = join(staging, relFile);
      const html = readFileSync(file, 'utf8');
      const relPrefix = relative(dirname(file), staging).split(sep).join('/');
      const assetPrefix = relPrefix ? `${relPrefix}/` : '';
      const updated = replaceRegion(html, 'footer', renderFooter(assetPrefix, { filing: variant.filing, lang, target }), relFile);
      writeFileSync(file, updated);
    }

    // 6. Rewrite companion service subdomain origins (downloads, ota, mcp) across HTML, JS, and JSON.
    //    Intentionally never touches mailto:*@rminte.com, company names, or copyright copy.
    const originReplacements = [
      [base.downloadsOrigin, variant.downloadsOrigin],
      [base.otaOrigin, variant.otaOrigin],
      [base.mcpOrigin, variant.mcpOrigin],
    ].filter(([from, to]) => from && to && from !== to);

    if (originReplacements.length) {
      for (const file of walkFiles(staging)) {
        if (!/\.(?:html|js|mjs|json)$/i.test(file)) continue;
        let content = readFileSync(file, 'utf8');
        let changed = false;
        for (const [from, to] of originReplacements) {
          if (content.includes(from)) {
            content = content.replaceAll(from, to);
            changed = true;
          }
        }
        if (changed) writeFileSync(file, content);
      }
    }

    normalizePermissions(staging);
    rmSync(destination, { recursive: true, force: true });
    renameSync(staging, destination);
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }

  return { target, outDir: destination, variant };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const arg = name => process.argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3);
  const target = arg('target') || 'cn';
  const outDir = arg('out');
  const result = buildSiteVariant({ target, outDir });
  console.log(`Built site variant "${result.target}" (${result.variant.origin}) -> ${relative(repoRoot, result.outDir)}`);
}
