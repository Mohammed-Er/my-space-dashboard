import { PageHeader } from '../ui/PageHeader';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

export function PlaceholderPage({ title, subtitle, emptyMessage, emptyHint }) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <Card>
        <EmptyState message={emptyMessage || 'Nothing here yet.'} hint={emptyHint} />
      </Card>
    </div>
  );
}
