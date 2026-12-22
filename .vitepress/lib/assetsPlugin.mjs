import fs from 'node:fs';
import path from 'node:path';
import { minify as minifyJs } from 'terser';
import {
  COLLECTIONS,
  getEnvConfig,
  parseFrontmatter,
  planAssetImages,
  rewritePagePath,
  rewrittenMdToUrl,
  toPosix,
  walkDir,
} from './routes.mjs';

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.json': 'application/json; charset=utf-8',
};

const LEGACY_REMOVED_PREFIXES = [
  'css/',
  'js/plugins/',
  'js/vendor/',
  'js/meta.js',
  'js/_main.js',
  'js/theme.js',
  'js/settings.js',
  'js/main.min.js.map',
  'js/hmcl-signature-verify.js',
];

function shouldCopyAsset(relPosix) {
  if (/\.(?:scss|map)$/i.test(relPosix)) return false;
  return !LEGACY_REMOVED_PREFIXES.some(
    (prefix) => relPosix === prefix || relPosix.startsWith(prefix)
  );
}

/**
 * Vite plugin that serves root `/assets/` and `/favicon.ico` directly in dev mode
 * so contributors keep putting Typora images in `/assets/img/docs/...` without moving to `public/`.
 */
export function hmclAssetsVitePlugin({ rootDir = process.cwd(), basePrefix = '' } = {}) {
  const assetsRoot = path.resolve(rootDir, 'assets');
  const faviconPath = path.resolve(rootDir, 'favicon.ico');

  function serveStaticMiddleware(req, res, next) {
    if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next();

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      return next();
    }

    if (basePrefix && pathname.startsWith(`${basePrefix}/`)) {
      pathname = pathname.slice(basePrefix.length);
    }

    if (pathname === '/favicon.ico' && fs.existsSync(faviconPath)) {
      res.setHeader('Content-Type', 'image/x-icon');
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(faviconPath).pipe(res);
    }

    if (!pathname.startsWith('/assets/')) return next();

    if (pathname === '/assets/js/hmcl-signature-verify.min.js') {
      pathname = '/assets/js/hmcl-signature-verify.js';
    }

    let target = path.resolve(assetsRoot, pathname.slice('/assets/'.length));
    if (target !== assetsRoot && !target.startsWith(assetsRoot + path.sep)) {
      res.statusCode = 403;
      return res.end();
    }

    // Fallback `.png.webp` -> `.png` in dev when on-the-fly WebP isn't built yet
    if (!fs.existsSync(target) && /\.(?:png|jpe?g|gif|tiff?)\.webp$/i.test(target)) {
      const original = target.slice(0, -5);
      if (fs.existsSync(original)) {
        target = original;
      }
    }

    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) return next();

    const ext = path.extname(target).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(target).pipe(res);
  }

  return {
    name: 'hmcl-root-assets',
    configureServer(server) {
      server.middlewares.use(serveStaticMiddleware);
    },
  };
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function writeOut(outDir, relPath, content) {
  const full = path.join(outDir, relPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

function collectDocuments(rootDir) {
  const byCollection = {};
  const all = [];

  for (const name of COLLECTIONS) {
    const dir = path.join(rootDir, `_${name}`);
    const items = walkDir(dir)
      .filter((f) => f.endsWith('.md'))
      .map((file) => {
        const rel = toPosix(path.relative(rootDir, file));
        const { data, body } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
        const rewritten = rewritePagePath(rel);
        const url = rewrittenMdToUrl(rewritten);
        return {
          path: rel,
          collection: name,
          title: data.title || path.basename(file, '.md'),
          excerpt: data.excerpt || '',
          date: data.date ? new Date(data.date).toISOString() : null,
          last_modified_at: data.last_modified_at
            ? new Date(data.last_modified_at).toISOString()
            : null,
          author: data.author || (Array.isArray(data.authors) ? data.authors.join(', ') : ''),
          redirect_from: [].concat(data.redirect_from || []),
          url,
          body,
        };
      });

    items.sort((a, b) => {
      if (a.date && b.date) {
        const diff = Date.parse(a.date) - Date.parse(b.date);
        if (diff !== 0) return diff;
      }
      return a.path.localeCompare(b.path, 'en');
    });

    byCollection[name] = items;
    all.push(...items);
  }

  return { byCollection, all };
}

/**
 * Generates all static assets & external contract files into `outDir` (`_site/`):
 * - Root `assets/` + `favicon.ico` + optional Sharp WebP images
 * - `/index.json` (consumed by HMCL Launcher)
 * - Redirect HTML pages + `/redirects.json` (`redirects/*.yml` + `redirect_from`)
 * - Atom feeds (`/feed.xml`, `/feed/<collection>.xml`)
 * - `/robots.txt`
 */
export async function generateStaticArtifacts(outDir, rootDir = process.cwd()) {
  const env = getEnvConfig();
  const originWithBase = `${env.siteUrl}${env.basePrefix}`;

  // 1. Copy root assets/ and favicon.ico
  const assetsSrc = path.join(rootDir, 'assets');
  for (const file of walkDir(assetsSrc)) {
    const rel = toPosix(path.relative(assetsSrc, file));
    if (!shouldCopyAsset(rel)) continue;
    const dest = path.join(outDir, 'assets', rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(file, dest);
  }

  const faviconSrc = path.join(rootDir, 'favicon.ico');
  if (fs.existsSync(faviconSrc)) {
    fs.copyFileSync(faviconSrc, path.join(outDir, 'favicon.ico'));
  }

  // 1b. Emit minified hmcl-signature-verify.min.js for native HTML <script src> in _pages/verify.md
  const verifySrc = path.join(assetsSrc, 'js', 'hmcl-signature-verify.js');
  if (fs.existsSync(verifySrc)) {
    const minified = await minifyJs(fs.readFileSync(verifySrc, 'utf8'));
    if (minified.code) {
      writeOut(outDir, 'assets/js/hmcl-signature-verify.min.js', minified.code);
    }
  }

  // 2. Generate WebP copies into _site/assets/ (unless DISABLE_WEBP=1 / PR preview)
  if (!env.disableWebp) {
    const { default: sharp } = await import('sharp');
    const plan = planAssetImages(rootDir, { disableWebp: false });
    const pending = [...plan.pending];
    await Promise.all(
      Array.from({ length: 2 }, async () => {
        while (pending.length) {
          const item = pending.shift();
          const target = path.join(outDir, 'assets', item.relative);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          await sharp(item.source).webp({ quality: 100 }).toFile(target);
        }
      })
    );
  }

  const { byCollection, all } = collectDocuments(rootDir);

  // 3. Generate /index.json (HMCL Launcher help index contract)
  const indexCollections = [
    { name: 'launcher', title: '启动器' },
    { name: 'modpack', title: '整合包' },
  ];
  const indexJson = indexCollections.map(({ name, title }) => ({
    title,
    items: (byCollection[name] || []).map((doc) => ({
      title: doc.title,
      subtitle: doc.excerpt,
      url: `${originWithBase}${doc.url}`,
    })),
  }));
  writeOut(outDir, 'index.json', JSON.stringify(indexJson));

  // 4. Generate redirect HTML files & redirects.json
  const redirectEntries = [];
  for (const file of walkDir(path.join(rootDir, 'redirects'))) {
    if (!/\.ya?ml$/i.test(file)) continue;
    const { data } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    if (data.permalink && data.redirect_to) {
      redirectEntries.push({ permalink: data.permalink, redirect_to: data.redirect_to });
    }
  }
  for (const doc of all) {
    for (const from of doc.redirect_from) {
      if (from) redirectEntries.push({ permalink: from, redirect_to: doc.url });
    }
  }

  const redirectsMap = {};
  for (const entry of redirectEntries) {
    const target = entry.redirect_to.startsWith('/')
      ? `${originWithBase}${entry.redirect_to}`
      : entry.redirect_to;
    redirectsMap[entry.permalink] = target;
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
  <meta charset="utf-8">
  <title>Redirecting&hellip;</title>
  <link rel="canonical" href="${escapeXml(target)}">
  <script>location=${JSON.stringify(target)}</script>
  <meta http-equiv="refresh" content="0; url=${escapeXml(target)}">
  <meta name="robots" content="noindex">
  <h1>Redirecting&hellip;</h1>
  <a href="${escapeXml(target)}">Click here if you are not redirected.</a>
</html>
`;
    const outPath = entry.permalink.endsWith('/')
      ? `${entry.permalink}index.html`
      : entry.permalink;
    writeOut(outDir, outPath, html);
  }
  writeOut(outDir, 'redirects.json', JSON.stringify(redirectsMap, null, 2));

  // 5. Generate Atom feeds
  const nowIso = new Date().toISOString();
  const feedCollections = ['docs', 'launcher', 'modpack', 'eula', 'multiplayer'];
  const buildFeed = (collectionName) => {
    const file = collectionName ? `feed/${collectionName}.xml` : 'feed.xml';
    const feedUrl = `${originWithBase}/${file}`;
    const docs = collectionName
      ? [...(byCollection[collectionName] || [])]
          .filter((d) => d.date)
          .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
          .slice(0, 10)
      : [];
    const entries = docs
      .map((d) => {
        const url = `${originWithBase}${d.url}`;
        const id = url.replace(/\.html$/, '');
        return `<entry><title type="html">${escapeXml(d.title)}</title><link href="${escapeXml(url)}" rel="alternate" type="text/html" title="${escapeXml(d.title)}"/><published>${d.date}</published><updated>${d.last_modified_at || d.date}</updated><id>${escapeXml(id)}</id>${d.author ? `<author><name>${escapeXml(d.author)}</name></author>` : ''}${d.excerpt ? `<summary type="html">${escapeXml(d.excerpt)}</summary>` : ''}</entry>`;
      })
      .join('');
    const titleSuffix = collectionName
      ? ` | ${collectionName[0].toUpperCase()}${collectionName.slice(1)}`
      : '';
    writeOut(
      outDir,
      file,
      `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><generator uri="https://vitepress.dev/">VitePress</generator><link href="${escapeXml(feedUrl)}" rel="self" type="application/atom+xml"/><link href="${escapeXml(originWithBase)}/" rel="alternate" type="text/html"/><updated>${nowIso}</updated><id>${escapeXml(feedUrl)}</id><title type="html">HMCL 文档${titleSuffix}</title><subtitle>HMCL 启动器 | 跨平台 | 整合包管理 | 自动安装 | 十二年历史 | 三亿次使用</subtitle>${entries}</feed>`
    );
  };
  buildFeed(null);
  for (const col of feedCollections) buildFeed(col);

  // 6. Generate robots.txt (block indexing on PR previews)
  const robotsTxt = env.previewPrNumber
    ? `User-agent: *\nDisallow: /\n`
    : `User-agent: *\nAllow: /\nSitemap: ${originWithBase}/sitemap.xml\n`;
  writeOut(outDir, 'robots.txt', robotsTxt);
}
