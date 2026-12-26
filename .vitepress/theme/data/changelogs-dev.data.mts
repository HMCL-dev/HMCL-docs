import { loadChangelogChannel } from '../../lib/changelogs.mjs';
import type { ChangelogEntry } from './changelogs-stable.data.mts';

declare const data: ChangelogEntry[];
export { data };

export default {
  watch: ['../../../_changelogs/dev/**/*.md'],
  load(): ChangelogEntry[] {
    return loadChangelogChannel('dev');
  },
};
