import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const COLLECTIONS = [
  'docs',
  'launcher',
  'changelog',
  'modpack',
  'eula',
  'multiplayer',
  'downloads',
];

export const COLLECTION_INDEX_PAGES = new Set([
  'docs',
  'launcher',
  'modpack',
  'multiplayer',
  'downloads',
]);

export function normalizeBase(input = '') {
  const raw = String(input || '').trim();
  if (!raw || raw === '/') return '/';
  const withLead = raw.startsWith('/') ? raw : `/${raw}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

export function getEnvConfig() {
  const siteUrl = (process.env.SITE_URL || 'https://docs.hmcl.net').replace(/\/+$/, '');
  const siteBase = normalizeBase(process.env.SITE_BASEURL || '');
  const previewPrNumber = (process.env.PREVIEW_PR_NUMBER || '').trim();
  const disableWebp =
    process.env.DISABLE_WEBP === '1' ||
    process.env.DISABLE_WEBP === 'true' ||
    Boolean(previewPrNumber);
  return {
    siteUrl,
    siteBase,
    basePrefix: siteBase === '/' ? '' : siteBase.slice(0, -1),
    previewPrNumber,
    disableWebp,
  };
}

export function toPosix(filePath) {
  return filePath.replace(/\\/g, '/');
}

export function walkDir(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walkDir(full) : [full];
    });
}

export function parseFrontmatter(content) {
  const match = content.match(/^---\s*\r?\n([\s\S]*?)^---\s*\r?\n?/m);
  if (match && match.index === 0) {
    return {
      data: YAML.parse(match[1]) || {},
      body: content.slice(match[0].length),
    };
  }
  return { data: {}, body: content };
}

/**
 * VitePress `rewrites` mapping: keeps contributor `_<collection>/` folders
 * while emitting the exact legacy public URLs.
 */
export function rewritePagePath(id) {
  const normalized = toPosix(id);
  if (normalized.startsWith('_docs/')) {
    return normalized.slice('_docs/'.length);
  }
  const pageIndexMatch = normalized.match(/^_pages\/([^/]+)\.md$/);
  if (pageIndexMatch) {
    const name = pageIndexMatch[1];
    if (COLLECTION_INDEX_PAGES.has(name)) {
      return `${name}/index.md`;
    }
    return `${name}.md`;
  }
  const colMatch = normalized.match(
    /^_(launcher|modpack|multiplayer|downloads|eula|changelog)\/(.+)$/
  );
  if (colMatch) {
    return `${colMatch[1]}/${colMatch[2]}`;
  }
  return normalized;
}

/**
 * Converts a rewritten markdown path (e.g. `launcher/index.md` or `faq.md`)
 * to its public URL path (e.g. `/launcher/` or `/faq.html`).
 */
export function rewrittenMdToUrl(rewritten) {
  const clean = toPosix(rewritten).replace(/^\//, '');
  if (clean === 'index.md') return '/';
  if (clean.endsWith('/index.md')) {
    return `/${clean.slice(0, -'index.md'.length)}`;
  }
  return `/${clean.replace(/\.md$/, '.html')}`;
}

/**
 * Maps repository source links used by contributors in Markdown
 * (e.g. `/_docs/groups.md#用户群` -> `/groups.html#用户群`).
 */
export function resolveSourceLink(href) {
  if (typeof href !== 'string' || !href.startsWith('/_')) return href;
  const match = href.match(/^([^?#]*)([?#][\s\S]*)?$/);
  if (!match) return href;
  const pathname = match[1];
  const suffix = match[2] || '';
  if (!pathname.endsWith('.md')) return href;
  const sourceRel = pathname.slice(1);
  const rewritten = rewritePagePath(sourceRel);
  if (rewritten === sourceRel) return href;
  return `${rewrittenMdToUrl(rewritten)}${suffix}`;
}

export function compareSemver(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function planAssetImages(rootDir = process.cwd(), { disableWebp = false } = {}) {
  const assetsDir = path.join(rootDir, 'assets');
  const urls = new Map();
  const pending = [];

  for (const source of walkDir(assetsDir)) {
    const relative = toPosix(path.relative(assetsDir, source));
    const url = `/assets/${relative}`;
    if (fs.existsSync(`${source}.webp`)) {
      urls.set(url, `${url}.webp`);
    } else if (!disableWebp && /\.(png|jpe?g|tiff?)$/i.test(source)) {
      urls.set(url, `${url}.webp`);
      pending.push({ source, relative: `${relative}.webp` });
    }
  }

  return { urls, pending };
}
