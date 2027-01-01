import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { MonthlyCalendarCard } from '../features/dashboard/MonthlyCalendarCard';
import { formatReadableDate } from '../lib/dates';

export function TodayPage() {
  const todayLabel = formatReadableDate(new Date());

  return (
    <div>
      <PageHeader title="Today" subtitle={todayLabel} />

      <div className="dashboard-grid">
        {/* Top Row: Monthly calendar, Routine summary, Upcoming tasks */}
        <MonthlyCalendarCard />

        <Card title="Habits & Wellbeing" className="span-4 preview-slot-tall">
          <EmptyState
            message="No habits scheduled yet."
            hint="Add morning, evening, or custom routines in Habits & Routines."
          />
        </Card>

        <Card title="Today's & Upcoming Tasks" className="span-4 preview-slot-tall">
          <EmptyState
            message="No upcoming tasks."
            hint="Tasks you add with due dates will appear here."
          />
        </Card>

        {/* Middle Row: Month goals, Upcoming deadlines, Week goals */}
        <Card title="Month Goals" className="span-3 preview-slot">
          <EmptyState message="No monthly goals yet." />
        </Card>

        <Card title="Upcoming Deadlines" className="span-6 preview-slot">
          <EmptyState
            message="No upcoming deadlines."
            hint="Timed tasks, project milestones, and application deadlines will show here."
          />
        </Card>

        <Card title="Week Goals" className="span-3 preview-slot">
          <EmptyState message="No weekly goals yet." />
        </Card>

        {/* Bottom Row: Active projects, Pomodoro accent card, Daily reflection */}
        <Card title="Active Projects" className="span-3 preview-slot">
          <EmptyState message="No active projects." />
        </Card>

        <Card title="Pomodoro Timer" variant="accent" className="span-6 preview-slot">
          <div className="pomodoro-digits tabular-nums">25:00</div>
          <p className="card-body">
            Focus timer with customizable focus and break durations.
          </p>
        </Card>

        <Card title="Daily Reflection" className="span-3 preview-slot">
          <EmptyState message="No reflection for today yet." />
        </Card>
      </div>
    </div>
  );
}
