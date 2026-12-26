import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import {
  compareSemver,
  normalizeBase,
  resolveSourceLink,
  rewritePagePath,
  rewrittenMdToUrl,
} from '../.vitepress/lib/routes.mjs';
import { applyHmclMarkdownPlugins } from '../.vitepress/lib/markdownPlugins.mjs';

test('rewrites preserve legacy HMCL-docs public URLs from underscore directories', () => {
  assert.equal(rewrittenMdToUrl(rewritePagePath('_docs/faq.md')), '/faq.html');
  assert.equal(rewrittenMdToUrl(rewritePagePath('_docs/groups.md')), '/groups.html');
  assert.equal(
    rewrittenMdToUrl(rewritePagePath('_launcher/isolation.md')),
    '/launcher/isolation.html'
  );
  assert.equal(
    rewrittenMdToUrl(rewritePagePath('_modpack/serverpack.md')),
    '/modpack/serverpack.html'
  );
  assert.equal(
    rewrittenMdToUrl(rewritePagePath('_downloads/windows/x86_64.md')),
    '/downloads/windows/x86_64.html'
  );
  assert.equal(rewrittenMdToUrl(rewritePagePath('_pages/launcher.md')), '/launcher/');
  assert.equal(rewrittenMdToUrl(rewritePagePath('_pages/verify.md')), '/verify.html');
  assert.equal(rewrittenMdToUrl(rewritePagePath('_pages/settings.md')), '/settings.html');
  assert.equal(rewrittenMdToUrl(rewritePagePath('index.md')), '/');
});

test('source markdown links resolve to public URLs with query and hash intact', () => {
  assert.equal(resolveSourceLink('/_docs/help.md?q=1#问题'), '/help.html?q=1#问题');
  assert.equal(
    resolveSourceLink('/_launcher/auto-installing.md#安装模组'),
    '/launcher/auto-installing.html#安装模组'
  );
  assert.equal(resolveSourceLink('https://hmcl.huangyuhui.net'), 'https://hmcl.huangyuhui.net');
});

test('normalizeBase formats empty and subpath bases consistently', () => {
  assert.equal(normalizeBase(''), '/');
  assert.equal(normalizeBase('/'), '/');
  assert.equal(normalizeBase('/HMCL-docs/PR518'), '/HMCL-docs/PR518/');
  assert.equal(normalizeBase('HMCL-docs/PR518/'), '/HMCL-docs/PR518/');
});

test('compareSemver orders versions numerically rather than lexically', () => {
  const sorted = ['3.10.0', '3.2.114', '3.9.0'].sort(compareSemver);
  assert.deepEqual(sorted, ['3.2.114', '3.9.0', '3.10.0']);
});

test('markdown plugin auto-links GP/GC outside code and existing links', () => {
  const md = new MarkdownIt({ html: true });
  applyHmclMarkdownPlugins(md, {
    basePrefix: '/HMCL-docs/PR518',
    webpMap: new Map([['/assets/demo.png', '/assets/demo.png.webp']]),
    vueBindAssets: false,
  });

  const rendered = md.render(
    'GP-123 GC-abcdef0 `GP-456` [GP-789](https://example.com) [文档](/_docs/help.md) ![图](/assets/demo.png)'
  );
  assert.match(rendered, /href="https:\/\/github\.com\/HMCL-dev\/HMCL\/pull\/123"/);
  assert.match(rendered, /href="https:\/\/github\.com\/HMCL-dev\/HMCL\/commit\/abcdef0"/);
  assert.match(rendered, /<code>GP-456<\/code>/);
  assert.match(rendered, /href="https:\/\/example\.com">GP-789<\/a>/);
  assert.match(rendered, /href="\/help\.html"/);
  assert.match(
    rendered,
    /<picture><source srcset="\/HMCL-docs\/PR518\/assets\/demo\.png\.webp" type="image\/webp" \/><img src="\/HMCL-docs\/PR518\/assets\/demo\.png"/
  );
});

test('markdown plugin bridges legacy HTML <script> tags into <ClientScript> with base', () => {
  const md = new MarkdownIt({ html: true });
  applyHmclMarkdownPlugins(md, {
    basePrefix: '/HMCL-docs/PR518',
    vueBindAssets: true,
  });

  const srcHtml = md.render('<script src="/assets/js/hmcl-signature-verify.min.js"></script>');
  assert.match(
    srcHtml,
    /<ClientScript :src="&quot;\/HMCL-docs\/PR518\/assets\/js\/hmcl-signature-verify\.min\.js&quot;" \/>/
  );

  const inlineHtml = md.render('<script>console.log("ok");</script>');
  assert.match(inlineHtml, /<ClientScript :code="/);

  const fencedHtml = md.render('```html\n<script>alert(1)</script>\n```');
  assert.doesNotMatch(fencedHtml, /<ClientScript/);
});

test('built _site artifacts satisfy legacy URLs, index.json, redirects, and changelogs', () => {
  const siteDir = path.resolve('_site');
  assert.ok(fs.existsSync(siteDir), '_site must exist (run pnpm build first)');

  const requiredFiles = [
    'index.html',
    '404.html',
    'faq.html',
    'groups.html',
    'help.html',
    'verify.html',
    'settings.html',
    'launcher/index.html',
    'launcher/isolation.html',
    'launcher/global-version-isolation.html',
    'downloads/loongnix.html',
    'downloads/hmcl-snapshot-update.html',
    'changelog/stable.html',
    'changelog/dev.html',
    'index.json',
    'redirects.json',
    'feed.xml',
    'feed/launcher.xml',
    'robots.txt',
    'favicon.ico',
    'assets/img/hmcl.png',
    'assets/js/hmcl-signature-verify.min.js',
  ];

  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(siteDir, rel)), `Missing expected output: ${rel}`);
  }

  const indexData = JSON.parse(fs.readFileSync(path.join(siteDir, 'index.json'), 'utf8'));
  assert.equal(indexData.length, 2);
  assert.equal(indexData[0].title, '启动器');
  assert.equal(indexData[1].title, '整合包');
  assert.ok(indexData[0].items.some((item) => item.url.endsWith('/launcher/isolation.html')));

  const devChangelog = fs.readFileSync(path.join(siteDir, 'changelog/dev.html'), 'utf8');
  assert.match(devChangelog, /id="nowchange"/);
  assert.match(devChangelog, /https:\/\/github\.com\/HMCL-dev\/HMCL\/pull\/7441/);

  const faqHtml = fs.readFileSync(path.join(siteDir, 'faq.html'), 'utf8');
  assert.match(faqHtml, /launcher\/auto-installing\.html/);
  assert.doesNotMatch(faqHtml, /\/_launcher\/auto-installing\.md/);

  const groupsHtml = fs.readFileSync(path.join(siteDir, 'groups.html'), 'utf8');
  assert.match(groupsHtml, /633640264/);
});
