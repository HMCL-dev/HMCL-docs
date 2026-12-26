import footnote from 'markdown-it-footnote';
import { resolveSourceLink } from './routes.mjs';

const GITHUB_REF_RE = /\b(GP-(\d+)|GC-([0-9a-f]{7}))\b/g;

function withBasePrefix(url, basePrefix) {
  if (!basePrefix || typeof url !== 'string') return url;
  if (!url.startsWith('/') || url.startsWith('//')) return url;
  if (url === basePrefix || url.startsWith(`${basePrefix}/`)) return url;
  return `${basePrefix}${url}`;
}

function escapeAttr(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function vueStrExpr(value) {
  return escapeAttr(JSON.stringify(String(value)));
}

/**
 * Shared markdown-it plugins for HMCL-docs:
 * 1. Footnotes ([^1])
 * 2. Repository source path links (/_docs/groups.md -> /groups.html)
 * 3. GitHub PR/Commit auto-links (GP-1234, GC-abcdef0)
 * 4. Base-aware /assets/ paths and WebP <picture> wrapping for images
 *    - When `vueBindAssets` is true (VitePress SFC pages), emits `:src="'...'"` so
 *      Rollup does not try to bundle/duplicate root `/assets/` files and subpath
 *      `basePrefix` works cleanly without Rollup resolution errors.
 */
export function applyHmclMarkdownPlugins(
  md,
  {
    basePrefix = '',
    webpMap = new Map(),
    applyBaseToLinks = false,
    vueBindAssets = false,
  } = {}
) {
  md.use(footnote);

  md.core.ruler.after('inline', 'hmcl_links_and_github_refs', (state) => {
    for (const blockToken of state.tokens) {
      if (blockToken.type === 'html_block') {
        blockToken.content = rewriteRawHtml(
          blockToken.content,
          basePrefix,
          vueBindAssets
        );
        continue;
      }
      if (blockToken.type !== 'inline' || !blockToken.children) continue;

      const out = [];
      let linkDepth = 0;

      for (const token of blockToken.children) {
        if (token.type === 'link_open') {
          linkDepth += 1;
          const href = token.attrGet('href');
          if (href) {
            let nextHref = resolveSourceLink(href);
            if (applyBaseToLinks) {
              nextHref = withBasePrefix(nextHref, basePrefix);
            }
            token.attrSet('href', nextHref);
          }
          out.push(token);
          continue;
        }
        if (token.type === 'link_close') {
          linkDepth = Math.max(0, linkDepth - 1);
          out.push(token);
          continue;
        }
        if (token.type === 'html_inline') {
          token.content = rewriteRawHtml(
            token.content,
            basePrefix,
            vueBindAssets
          );
          out.push(token);
          continue;
        }

        if (token.type === 'text' && linkDepth === 0 && GITHUB_REF_RE.test(token.content)) {
          GITHUB_REF_RE.lastIndex = 0;
          let lastIdx = 0;
          let match;
          while ((match = GITHUB_REF_RE.exec(token.content)) !== null) {
            if (match.index > lastIdx) {
              const textToken = new state.Token('text', '', 0);
              textToken.content = token.content.slice(lastIdx, match.index);
              out.push(textToken);
            }
            const [full, , prNum, sha] = match;
            const href = prNum
              ? `https://github.com/HMCL-dev/HMCL/pull/${prNum}`
              : `https://github.com/HMCL-dev/HMCL/commit/${sha}`;

            const open = new state.Token('link_open', 'a', 1);
            open.attrSet('href', href);
            open.attrSet('target', '_blank');
            open.attrSet('rel', 'noopener noreferrer');

            const label = new state.Token('text', '', 0);
            label.content = full;

            const close = new state.Token('link_close', 'a', -1);
            out.push(open, label, close);
            lastIdx = match.index + full.length;
          }
          if (lastIdx < token.content.length) {
            const tail = new state.Token('text', '', 0);
            tail.content = token.content.slice(lastIdx);
            out.push(tail);
          }
          continue;
        }

        out.push(token);
      }

      blockToken.children = out;
    }
  });

  const defaultImageRender =
    md.renderer.rules.image ||
    ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const src = token.attrGet('src') || '';
    if (src.startsWith('/assets/')) {
      const m = src.match(/^([^?#]*)(.*)$/);
      const pathname = m ? m[1] : src;
      const suffix = m ? m[2] : '';
      let decoded = pathname;
      try {
        decoded = decodeURI(pathname);
      } catch {
        // ignore invalid URI encoding
      }
      const webpUrl = webpMap.get(decoded);
      const finalSrc = withBasePrefix(src, basePrefix);
      const alt = token.content || '';
      const title = token.attrGet('title');
      const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';

      const imgHtml = vueBindAssets
        ? `<img :src="${vueStrExpr(finalSrc)}" alt="${escapeAttr(alt)}"${titleAttr} loading="lazy" />`
        : `<img src="${escapeAttr(finalSrc)}" alt="${escapeAttr(alt)}"${titleAttr} loading="lazy" />`;

      if (webpUrl) {
        const finalWebp = withBasePrefix(webpUrl.replaceAll(' ', '%20') + suffix, basePrefix);
        const sourceTag = vueBindAssets
          ? `<source :srcset="${vueStrExpr(finalWebp)}" type="image/webp" />`
          : `<source srcset="${escapeAttr(finalWebp)}" type="image/webp" />`;
        return `<picture>${sourceTag}${imgHtml}</picture>`;
      }
      return imgHtml;
    }
    return defaultImageRender(tokens, idx, options, env, self);
  };
}

function rewriteRawHtml(html, basePrefix, vueBindAssets) {
  let out = html;
  // Convert legacy <script> tags in Markdown into SSR- & SPA-safe <ClientScript> components
  // (keeps Vue's own <script setup> / <script lang="..."> untouched)
  if (vueBindAssets) {
    out = out.replace(
      /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
      (full, rawAttrs, body) => {
        if (/\b(?:setup|lang)\b/i.test(rawAttrs)) return full;
        const srcMatch = rawAttrs.match(/\bsrc=(["'])([^"']+)\1/i);
        if (srcMatch) {
          const resolvedSrc = withBasePrefix(srcMatch[2], basePrefix);
          return `<ClientScript :src="${vueStrExpr(resolvedSrc)}" />`;
        }
        const trimmed = body.trim();
        if (!trimmed) return '';
        return `<ClientScript :code="${vueStrExpr(trimmed)}" />`;
      }
    );
  }
  // Rewrite /_docs/*.md links in raw HTML anchors
  out = out.replace(
    /(<a\b[^>]*?\bhref=)(["'])(\/_[^"']+\.md[^"']*)\2/gi,
    (_, prefix, quote, href) => `${prefix}${quote}${resolveSourceLink(href)}${quote}`
  );
  // Rewrite /assets/... in raw HTML <img> tags (e.g. auto-installing.md loader icons)
  out = out.replace(
    /(<img\b[^>]*?)\bsrc=(["'])(\/assets\/[^"']+)\2/gi,
    (_, prefix, quote, src) => {
      const resolved = withBasePrefix(src, basePrefix);
      if (vueBindAssets) {
        return `${prefix}:src="${vueStrExpr(resolved)}"`;
      }
      return `${prefix}src=${quote}${resolved}${quote}`;
    }
  );
  return out;
}
