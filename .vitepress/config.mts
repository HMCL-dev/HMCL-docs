import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { defineConfig } from 'vitepress';
import {
  getEnvConfig,
  parseFrontmatter,
  planAssetImages,
  rewritePagePath,
  rewrittenMdToUrl,
  toPosix,
  walkDir,
} from './lib/routes.mjs';
import { applyHmclMarkdownPlugins } from './lib/markdownPlugins.mjs';
import {
  generateStaticArtifacts,
  hmclAssetsVitePlugin,
} from './lib/assetsPlugin.mjs';

const rootDir = process.cwd();
const env = getEnvConfig();
const imagePlan = planAssetImages(rootDir, { disableWebp: env.disableWebp });

function loadNavigationYml() {
  const navPath = path.join(rootDir, '_data', 'navigation.yml');
  if (!fs.existsSync(navPath)) return [];
  const nav = YAML.parse(fs.readFileSync(navPath, 'utf8')) || {};
  return Array.isArray(nav.docs) ? nav.docs : [];
}

function loadCollectionSidebarItems(collection: string, preferredOrder: string[] = []) {
  const dir = path.join(rootDir, `_${collection}`);
  const items = walkDir(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const rel = toPosix(path.relative(rootDir, file));
      const { data: fm } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
      const link = rewrittenMdToUrl(rewritePagePath(rel));
      return {
        text: String(fm.title || path.basename(file, '.md')),
        link,
      };
    });

  const rank = new Map(preferredOrder.map((url, idx) => [url, idx]));
  items.sort((a, b) => {
    const ra = rank.has(a.link) ? rank.get(a.link)! : Number.MAX_SAFE_INTEGER;
    const rb = rank.has(b.link) ? rank.get(b.link)! : Number.MAX_SAFE_INTEGER;
    if (ra !== rb) return ra - rb;
    return a.text.localeCompare(b.text, 'zh-CN');
  });
  return items;
}

function buildSidebar() {
  const navOrder = loadNavigationYml().flatMap((g) =>
    (g.children || []).map((c: { url: string }) => c.url)
  );

  return [
    {
      text: '常见问题与帮助',
      collapsed: false,
      items: loadCollectionSidebarItems('docs', [
        '/faq.html',
        '/help.html',
        '/groups.html',
        '/crash-support-group.html',
        '/contribution.html',
      ]),
    },
    {
      text: '启动器相关',
      collapsed: false,
      items: [
        { text: '全部文章概览', link: '/launcher/' },
        ...loadCollectionSidebarItems('launcher', navOrder),
      ],
    },
    {
      text: '整合包帮助',
      collapsed: false,
      items: [
        { text: '全部文章概览', link: '/modpack/' },
        ...loadCollectionSidebarItems('modpack', [
          '/modpack/error-handbook.html',
          '/modpack/serverpack.html',
          '/modpack/serverpack2.html',
          '/modpack/serverpack3.html',
          '/modpack/bundled-java.html',
        ]),
      ],
    },
    {
      text: '多人联机帮助',
      collapsed: false,
      items: [
        { text: '全部文章概览', link: '/multiplayer/' },
        ...loadCollectionSidebarItems('multiplayer', [
          '/multiplayer/help.html',
          '/multiplayer/problem.html',
          '/multiplayer/feedback.html',
        ]),
      ],
    },
    {
      text: '更新日志',
      collapsed: false,
      items: [
        { text: '稳定版', link: '/changelog/stable.html' },
        { text: '开发版', link: '/changelog/dev.html' },
      ],
    },
    {
      text: 'Java 下载',
      collapsed: true,
      items: [
        { text: '全部平台概览', link: '/downloads/' },
        ...loadCollectionSidebarItems('downloads', ['/downloads/java.html']),
      ],
    },
    {
      text: '其他',
      collapsed: true,
      items: loadNavGroupItems('其他'),
    },
  ];
}

function loadNavGroupItems(groupTitle: string) {
  const group = loadNavigationYml().find((g) => g.title === groupTitle);
  if (!group || !Array.isArray(group.children)) return [];
  return group.children.map((child) => ({
    text: child.title,
    link: child.url,
  }));
}

export default defineConfig({
  lang: 'zh-CN',
  title: 'HMCL 文档',
  description: 'HMCL 启动器 | 跨平台 | 整合包管理 | 自动安装 | 十二年历史 | 三亿次使用',
  srcDir: '.',
  outDir: '_site',
  assetsDir: 'vp-assets',
  base: env.siteBase,
  cleanUrls: false,
  lastUpdated: false,

  srcExclude: [
    'README.md',
    'ELEVENTY.md',
    '404.md',
    '_changelogs/**',
    'build/**',
    'theme/**',
    'tools/**',
    'tests/**',
    '_eleventy/**',
    'node_modules/**',
  ],

  rewrites(id) {
    return rewritePagePath(id);
  },

  sitemap: env.previewPrNumber
    ? undefined
    : {
        hostname: `${env.siteUrl}${env.basePrefix}`,
      },

  head: [
    ['link', { rel: 'shortcut icon', href: `${env.basePrefix}/favicon.ico` }],
  ],

  markdown: {
    config(md) {
      applyHmclMarkdownPlugins(md, {
        basePrefix: env.basePrefix,
        webpMap: imagePlan.urls,
        applyBaseToLinks: false,
        vueBindAssets: true,
      });
    },
  },

  vite: {
    plugins: [
      hmclAssetsVitePlugin({
        rootDir,
        basePrefix: env.basePrefix,
      }),
    ],
  },

  async buildEnd(siteConfig) {
    await generateStaticArtifacts(siteConfig.outDir, rootDir);
  },

  themeConfig: {
    logo: '/assets/img/hmcl.png',
    siteTitle: 'HMCL 文档',

    nav: [
      { text: '新手导航', link: '/' },
      { text: '常见问题', link: '/faq.html' },
      {
        text: '使用文档',
        items: [
          { text: '启动器相关', link: '/launcher/' },
          { text: '整合包帮助', link: '/modpack/' },
          { text: '多人联机帮助', link: '/multiplayer/' },
          { text: 'Java 下载', link: '/downloads/' },
        ],
      },
      {
        text: '更新日志',
        items: [
          { text: '稳定版', link: '/changelog/stable.html' },
          { text: '开发版', link: '/changelog/dev.html' },
        ],
      },
      {
        text: '其他',
        items: loadNavGroupItems('其他'),
      },
      { text: '设置', link: '/settings.html' },
    ],

    sidebar: buildSidebar(),

    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: '搜索文档',
            buttonAriaLabel: '搜索文档',
          },
          modal: {
            displayDetails: '显示详情',
            resetButtonTitle: '清除查询条件',
            backButtonTitle: '关闭搜索',
            noResultsText: '无法找到相关结果',
            footer: {
              selectText: '选择',
              navigateText: '切换',
              closeText: '关闭',
            },
          },
        },
      },
    },

    outline: {
      level: [2, 3],
      label: '页面目录',
    },

    docFooter: {
      prev: '上一页',
      next: '下一页',
    },

    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',

    editLink: {
      pattern: 'https://github.com/HMCL-dev/HMCL-docs/edit/main/:path',
      text: '在 GitHub 上编辑此页',
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/HMCL-dev/HMCL' },
    ],

    footer: {
      message: '基于 CC BY-NC 4.0 协议发布',
      copyright:
        '© huanghongxun · <a href="https://beian.miit.gov.cn" target="_blank" rel="noopener noreferrer">粤ICP备18071565号</a>',
    },

    // Custom HMCL runtime config
    hmcl: {
      previewPrNumber: env.previewPrNumber,
      siteUrl: env.siteUrl,
      basePrefix: env.basePrefix,
    },
  } as any,
});
