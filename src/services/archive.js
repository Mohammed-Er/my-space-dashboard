import { supabase } from '../lib/supabase';

const ARCHIVE_TABLES = [
  { key: 'habits', table: 'habits', label: 'Habits', titleCol: 'name' },
  { key: 'tasks', table: 'tasks', label: 'Tasks', titleCol: 'title' },
  { key: 'projects', table: 'projects', label: 'Projects', titleCol: 'name' },
  { key: 'goals', table: 'goals', label: 'Goals', titleCol: 'title' },
  { key: 'opportunities', table: 'opportunities', label: 'Opportunities', titleCol: 'name' },
  { key: 'skills', table: 'skills', label: 'Skills', titleCol: 'name' },
  { key: 'notes', table: 'notes', label: 'Notes & Journal', titleCol: 'title' },
  { key: 'categories', table: 'categories', label: 'Categories', titleCol: 'name' },
];

export { ARCHIVE_TABLES };

export async function listArchivedRecords() {
  const results = await Promise.all(
    ARCHIVE_TABLES.map(({ table, titleCol }) =>
      supabase
        .from(table)
        .select(`id, ${titleCol}, archived_at, updated_at${table === 'notes' ? ', entry_type, content' : ''}`)
        .not('archived_at', 'is', null)
        .order('archived_at', { ascending: false }),
    ),
  );

  const error = results.find((r) => r.error)?.error ?? null;
  const items = [];

  ARCHIVE_TABLES.forEach((meta, idx) => {
    const rows = results[idx].data ?? [];
    for (const row of rows) {
      const rawTitle = row[meta.titleCol];
      const fallback =
        meta.table === 'notes'
          ? row.entry_type === 'journal'
            ? 'Journal entry'
            : 'Untitled note'
          : meta.label;
      items.push({
        id: row.id,
        table: meta.table,
        typeKey: meta.key,
        typeLabel: meta.table === 'notes' && row.entry_type === 'journal' ? 'Journal' : meta.label,
        title: rawTitle && String(rawTitle).trim() ? rawTitle : fallback,
        archivedAt: row.archived_at,
      });
    }
  });

  items.sort((a, b) => (b.archivedAt || '').localeCompare(a.archivedAt || ''));
  return { data: items, error };
}

export async function restoreRecord(table, id) {
  const { error } = await supabase
    .from(table)
    .update({ archived_at: null })
    .eq('id', id);
  return { error };
}

export async function permanentlyDeleteRecord(table, id) {
  const { error } = await supabase.from(table).delete().eq('id', id);
  return { error };
}

/**
 * Fetches all records belonging to the authenticated user (RLS-scoped) for
 * client-side JSON/CSV export.
 */
export async function fetchAllUserDataForExport() {
  const tables = [
    'user_settings',
    'categories',
    'habits',
    'habit_logs',
    'projects',
    'tasks',
    'goals',
    'opportunities',
    'skills',
    'notes',
  ];

  const results = await Promise.all(
    tables.map((table) => supabase.from(table).select('*')),
  );

  const error = results.find((r) => r.error)?.error ?? null;
  const payload = {};
  tables.forEach((table, idx) => {
    payload[table] = results[idx].data ?? [];
  });

  return { data: payload, error };
}
