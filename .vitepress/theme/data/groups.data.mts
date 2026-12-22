import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';

export interface UserGroup {
  name: string;
  link: string;
  status: string | null;
}

declare const data: UserGroup[];
export { data };

export default {
  watch: ['../../../_data/groups.csv'],
  load(): UserGroup[] {
    const file = path.join(process.cwd(), '_data', 'groups.csv');
    if (!fs.existsSync(file)) return [];
    const raw = fs.readFileSync(file, 'utf8');
    const rows = parse(raw, {
      columns: true,
      skip_empty_lines: true,
      bom: true,
    }) as Record<string, string>[];

    return rows.map((row) => ({
      name: row.name || '',
      link: row.link || '',
      status: row.status ? row.status : null,
    }));
  },
};
