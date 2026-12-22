import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import {
  compareSemver,
  getEnvConfig,
  parseFrontmatter,
  planAssetImages,
  walkDir,
} from './routes.mjs';
import { applyHmclMarkdownPlugins } from './markdownPlugins.mjs';

export function loadChangelogChannel(channel) {
  const rootDir = process.cwd();
  const env = getEnvConfig();
  const imagePlan = planAssetImages(rootDir, { disableWebp: env.disableWebp });
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
  applyHmclMarkdownPlugins(md, {
    basePrefix: env.basePrefix,
    webpMap: imagePlan.urls,
    applyBaseToLinks: true,
    vueBindAssets: false,
  });

  const dir = path.join(rootDir, '_changelogs', channel);
  const files = walkDir(dir).filter((f) => f.endsWith('.md'));

  const parsed = files.map((file) => {
    const version = path.basename(file, '.md');
    const { body } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
    return { version, body };
  });

  parsed.sort((a, b) => compareSemver(b.version, a.version));

  return parsed.map((item, idx) => ({
    version: item.version,
    anchorId: idx === 0 ? 'nowchange' : `HMCL-${item.version}`,
    html: md.render(item.body),
  }));
}
