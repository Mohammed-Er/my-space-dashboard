import { PlaceholderPage } from '../components/shared/PlaceholderPage';

export function TasksPage() {
  return (
    <PlaceholderPage
      title="Tasks"
      subtitle="Stay on top of today's, upcoming, overdue, and completed tasks."
      emptyMessage="No tasks yet."
      emptyHint="Tasks you add can include due dates, optional times, priorities, categories, and projects."
    />
  );
}
