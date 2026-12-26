import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import {
  COLLECTIONS,
  parseFrontmatter,
  rewritePagePath,
  rewrittenMdToUrl,
  toPosix,
  walkDir,
} from '../../lib/routes.mjs';

export interface CollectionDoc {
  title: string;
  excerpt: string;
  url: string;
  date: string;
}

export interface NavItem {
  title: string;
  url: string;
  description?: string;
}

export interface NavGroup {
  title: string;
  children: NavItem[];
}

export interface CollectionsData {
  collections: Record<string, CollectionDoc[]>;
  navigation: NavGroup[];
}

declare const data: CollectionsData;
export { data };

export default {
  watch: [
    '../../../_data/navigation.yml',
    '../../../_docs/**/*.md',
    '../../../_launcher/**/*.md',
    '../../../_modpack/**/*.md',
    '../../../_multiplayer/**/*.md',
    '../../../_downloads/**/*.md',
    '../../../_eula/**/*.md',
    '../../../_changelog/**/*.md',
  ],
  load(): CollectionsData {
    const rootDir = process.cwd();
    const collections: Record<string, CollectionDoc[]> = {};

    for (const name of COLLECTIONS) {
      const dir = path.join(rootDir, `_${name}`);
      const items = walkDir(dir)
        .filter((f) => f.endsWith('.md'))
        .map((file) => {
          const rel = toPosix(path.relative(rootDir, file));
          const { data: fm } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
          const url = rewrittenMdToUrl(rewritePagePath(rel));
          return {
            title: fm.title || path.basename(file, '.md'),
            excerpt: fm.excerpt || '',
            url,
            date: fm.date ? String(fm.date) : '',
          };
        });
      collections[name] = items;
    }

    const navPath = path.join(rootDir, '_data', 'navigation.yml');
    const navYaml = fs.existsSync(navPath)
      ? YAML.parse(fs.readFileSync(navPath, 'utf8')) || {}
      : {};
    const navigation: NavGroup[] = Array.isArray(navYaml.docs) ? navYaml.docs : [];

    return { collections, navigation };
  },
};
