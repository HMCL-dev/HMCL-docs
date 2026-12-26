import { loadChangelogChannel } from '../../lib/changelogs.mjs';

export interface ChangelogEntry {
  version: string;
  anchorId: string;
  html: string;
}

declare const data: ChangelogEntry[];
export { data };

export default {
  watch: ['../../../_changelogs/stable/**/*.md'],
  load(): ChangelogEntry[] {
    return loadChangelogChannel('stable');
  },
};
