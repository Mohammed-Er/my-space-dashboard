import { PlaceholderPage } from '../components/shared/PlaceholderPage';

export function NotesPage() {
  return (
    <PlaceholderPage
      title="Notes & Journal"
      subtitle="Quick notes, daily journal entries, and reflections."
      emptyMessage="No notes or journal entries yet."
      emptyHint="Entries can be categorized, searched, archived, and include an optional mood check-in."
    />
  );
}
