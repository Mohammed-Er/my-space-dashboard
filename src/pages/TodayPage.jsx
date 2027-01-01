import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Clock, Flag, Trophy } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { MonthlyCalendarCard } from '../features/dashboard/MonthlyCalendarCard';
import { PomodoroCard } from '../features/dashboard/PomodoroCard';
import { buildLogsMap, getDayCompletionStats, isHabitCompletedOnDate, isHabitScheduledOnDate } from '../features/habits/habitUtils';
import { formatMoodLabel } from '../features/notes/noteUtils';
import { computeProjectProgress } from '../features/projects/projectUtils';
import { useAuth } from '../hooks/useAuth';
import { formatReadableDate, formatShortDate, formatTimeLabel, getLocalTodayString } from '../lib/dates';
import { listGoals, setGoalCompleted } from '../services/goals';
import { listHabitLogs, listHabits, setHabitCompletion } from '../services/habits';
import { listNotes } from '../services/notes';
import { listOpportunities } from '../services/opportunities';
import { listProjects } from '../services/projects';
import { getUserSettings } from '../services/settings';
import { listTasks, setTaskStatus } from '../services/tasks';

export function TodayPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const todayString = getLocalTodayString();
  const todayLabel = formatReadableDate(new Date());

  const [settings, setSettings] = useState(null);
  const [habits, setHabits] = useState([]);
  const [habitLogs, setHabitLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    const [sRes, hRes, lRes, tRes, gRes, pRes, oRes, nRes] = await Promise.all([
      getUserSettings(user.id),
      listHabits(),
      listHabitLogs({ startDate: todayString, endDate: todayString }),
      listTasks(),
      listGoals(),
      listProjects(),
      listOpportunities(),
      listNotes({ entryType: 'journal' }),
    ]);

    const firstErr =
      sRes.error || hRes.error || lRes.error || tRes.error || gRes.error || pRes.error || oRes.error || nRes.error;
    if (firstErr) setError(firstErr.message || 'Some dashboard data could not load.');

    setSettings(sRes.data ?? null);
    setHabits(hRes.data);
    setHabitLogs(lRes.data);
    setTasks(tRes.data);
    setGoals(gRes.data);
    setProjects(pRes.data);
    setOpportunities(oRes.data);
    setNotes(nRes.data);
  }, [user.id, todayString]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      await loadDashboard();
      if (active) setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  const logsMap = useMemo(() => buildLogsMap(habitLogs), [habitLogs]);
  const habitStats = useMemo(
    () => getDayCompletionStats(habits, logsMap, todayString),
    [habits, logsMap, todayString],
  );
  const todaysHabits = useMemo(
    () => habits.filter((h) => isHabitScheduledOnDate(h, todayString)),
    [habits, todayString],
  );

  const todaysTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'done' && (t.due_date === todayString || (t.due_date && t.due_date < todayString)))
        .slice(0, 6),
    [tasks, todayString],
  );

  const weekGoals = useMemo(
    () =>
      goals
        .filter((g) => g.period === 'weekly' && g.start_date <= todayString && g.end_date >= todayString)
        .slice(0, 5),
    [goals, todayString],
  );

  const monthGoals = useMemo(
    () =>
      goals
        .filter((g) => g.period === 'monthly' && g.start_date <= todayString && g.end_date >= todayString)
        .slice(0, 5),
    [goals, todayString],
  );

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active').slice(0, 4),
    [projects],
  );

  const upcomingDeadlines = useMemo(() => {
    const items = [];
    for (const o of opportunities) {
      if (o.deadline && o.deadline >= todayString && !['submitted', 'accepted', 'rejected', 'closed'].includes(o.status)) {
        items.push({ id: `opp-${o.id}`, kind: 'opp', title: o.name, date: o.deadline, sub: o.organization || o.opportunity_type, to: '/opportunities' });
      }
    }
    for (const p of projects) {
      if (p.deadline && p.deadline >= todayString && p.status === 'active') {
        items.push({ id: `proj-${p.id}`, kind: 'project', title: p.name, date: p.deadline, sub: 'Project deadline', to: `/projects?project=${p.id}` });
      }
    }
    for (const t of tasks) {
      if (t.status !== 'done' && t.due_date && t.due_date >= todayString && t.due_time) {
        items.push({ id: `task-${t.id}`, kind: 'task', title: t.title, date: t.due_date, sub: formatTimeLabel(t.due_time), to: '/tasks' });
      }
    }
    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  }, [opportunities, projects, tasks, todayString]);

  const markedDates = useMemo(() => {
    const set = new Set();
    tasks.forEach((t) => {
      if (t.due_date && t.status !== 'done') set.add(t.due_date);
    });
    opportunities.forEach((o) => {
      if (o.deadline) set.add(o.deadline);
    });
    projects.forEach((p) => {
      if (p.deadline) set.add(p.deadline);
    });
    return set;
  }, [tasks, opportunities, projects]);

  const todayJournal = useMemo(
    () => notes.find((n) => n.entry_date === todayString) ?? null,
    [notes, todayString],
  );

  const handleToggleHabit = async (habitId, nextCompleted) => {
    const { data, error: err } = await setHabitCompletion({
      userId: user.id,
      habitId,
      logDate: todayString,
      completed: nextCompleted,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setHabitLogs((prev) => [data, ...prev.filter((l) => !(l.habit_id === habitId && l.log_date === todayString))]);
  };

  const handleToggleTask = async (task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    const { data, error: err } = await setTaskStatus(task.id, nextStatus);
    if (err) {
      setError(err.message);
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === data.id ? data : t)));
  };

  const handleToggleGoal = async (goal) => {
    const { data, error: err } = await setGoalCompleted(goal.id, !goal.is_completed);
    if (err) {
      setError(err.message);
      return;
    }
    setGoals((prev) => prev.map((g) => (g.id === data.id ? data : g)));
  };

  const greetingName = settings?.display_name && settings.display_name !== 'My Space' ? settings.display_name : null;

  return (
    <div>
      <PageHeader
        title={greetingName ? `Welcome back, ${greetingName}` : 'Today'}
        subtitle={todayLabel}
      />

      {error && (
        <div className="error-box" role="alert" style={{ marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <div className="dashboard-grid">
        <MonthlyCalendarCard
          markedDates={markedDates}
          onSelectDate={(dateString) => navigate(`/planner?date=${dateString}`)}
        />

        <Card title="Today's Habits" className="span-4 preview-slot-tall">
          {loading ? (
            <p className="card-body">Loading...</p>
          ) : todaysHabits.length === 0 ? (
            <EmptyState
              message="No habits scheduled today."
              hint="Add routines in Habits & Routines."
            />
          ) : (
            <div className="dash-widget-body">
              <div className="dash-progress-row tabular-nums">
                <span>
                  {habitStats.completed} / {habitStats.total} done
                </span>
                <span className="dash-accent-num">{habitStats.percent}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${habitStats.percent}%` }} />
              </div>
              <div className="dash-check-list">
                {todaysHabits.slice(0, 5).map((h) => {
                  const done = isHabitCompletedOnDate(logsMap, h.id, todayString);
                  return (
                    <button
                      key={h.id}
                      type="button"
                      className="dash-check-row"
                      onClick={() => handleToggleHabit(h.id, !done)}
                    >
                      <span className={`habit-check-btn dash-chk${done ? ' checked' : ''}`}>
                        {done && <Check size={11} strokeWidth={2.8} />}
                      </span>
                      <span className={`dash-check-label${done ? ' done' : ''}`}>{h.name}</span>
                    </button>
                  );
                })}
              </div>
              <Link to="/habits" className="dash-more-link">
                Open Habits →
              </Link>
            </div>
          )}
        </Card>

        <Card title="Today's & Overdue Tasks" className="span-4 preview-slot-tall">
          {loading ? (
            <p className="card-body">Loading...</p>
          ) : todaysTasks.length === 0 ? (
            <EmptyState
              message="No tasks due today."
              hint="You are all caught up."
            />
          ) : (
            <div className="dash-widget-body">
              <div className="dash-check-list">
                {todaysTasks.map((t) => (
                  <div key={t.id} className="dash-task-item">
                    <button
                      type="button"
                      className={`habit-check-btn dash-chk${t.status === 'done' ? ' checked' : ''}`}
                      onClick={() => handleToggleTask(t)}
                      aria-label={`Complete "${t.title}"`}
                    >
                      {t.status === 'done' && <Check size={11} strokeWidth={2.8} />}
                    </button>
                    <Link to="/tasks" className="dash-check-label">
                      {t.title}
                    </Link>
                  </div>
                ))}
              </div>
              <Link to="/tasks" className="dash-more-link">
                Open Tasks →
              </Link>
            </div>
          )}
        </Card>

        <Card title="Month Goals" className="span-3 preview-slot">
          {monthGoals.length === 0 ? (
            <EmptyState message="No monthly goals." />
          ) : (
            <div className="dash-check-list">
              {monthGoals.map((g) => (
                <button key={g.id} type="button" className="dash-check-row" onClick={() => handleToggleGoal(g)}>
                  <span className={`habit-check-btn dash-chk${g.is_completed ? ' checked' : ''}`}>
                    {g.is_completed && <Check size={11} strokeWidth={2.8} />}
                  </span>
                  <span className={`dash-check-label${g.is_completed ? ' done' : ''}`}>{g.title}</span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card title="Upcoming Deadlines" className="span-6 preview-slot">
          {upcomingDeadlines.length === 0 ? (
            <EmptyState
              message="No upcoming deadlines."
              hint="Timed tasks, project deadlines, and opportunities appear here."
            />
          ) : (
            <div className="dash-deadlines-grid">
              {upcomingDeadlines.map((item) => (
                <Link key={item.id} to={item.to} className="dash-deadline-card">
                  <div className="dash-deadline-title">{item.title}</div>
                  <div className="dash-deadline-meta tabular-nums">
                    {item.kind === 'opp' ? <Trophy size={11} /> : item.kind === 'project' ? <Flag size={11} /> : <Clock size={11} />}
                    <span>
                      {formatShortDate(item.date)} · {item.sub}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card title="Week Goals" className="span-3 preview-slot">
          {weekGoals.length === 0 ? (
            <EmptyState message="No weekly goals." />
          ) : (
            <div className="dash-check-list">
              {weekGoals.map((g) => (
                <button key={g.id} type="button" className="dash-check-row" onClick={() => handleToggleGoal(g)}>
                  <span className={`habit-check-btn dash-chk${g.is_completed ? ' checked' : ''}`}>
                    {g.is_completed && <Check size={11} strokeWidth={2.8} />}
                  </span>
                  <span className={`dash-check-label${g.is_completed ? ' done' : ''}`}>{g.title}</span>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card title="Active Projects" className="span-3 preview-slot">
          {activeProjects.length === 0 ? (
            <EmptyState message="No active projects." />
          ) : (
            <div className="dash-project-list">
              {activeProjects.map((p) => {
                const prog = computeProjectProgress(tasks, p.id);
                return (
                  <Link key={p.id} to={`/projects?project=${p.id}`} className="dash-project-item">
                    <div className="dash-project-top">
                      <span className="category-dot" style={{ backgroundColor: p.color || '#f36b16' }} />
                      <span className="dash-project-name">{p.name}</span>
                      <span className="dash-project-pct tabular-nums">{prog.percent}%</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        <PomodoroCard
          key={`${settings?.pomodoro_focus_minutes ?? 25}-${settings?.pomodoro_break_minutes ?? 5}`}
          defaultFocus={settings?.pomodoro_focus_minutes ?? 25}
          defaultBreak={settings?.pomodoro_break_minutes ?? 5}
        />

        <Card title="Daily Reflection" className="span-3 preview-slot">
          {todayJournal ? (
            <Link to="/notes" className="dash-reflection-link">
              {todayJournal.mood && (
                <span className="opp-type-badge mood-badge" style={{ marginBottom: '6px', display: 'inline-block' }}>
                  Mood: {formatMoodLabel(todayJournal.mood)}
                </span>
              )}
              <p className="dash-reflection-text">
                {todayJournal.content || todayJournal.title || 'Open journal entry'}
              </p>
            </Link>
          ) : (
            <div className="dash-widget-body">
              <EmptyState message="No reflection today yet." />
              <Link to={`/notes?new=journal&date=${todayString}`} className="dash-more-link">
                Write reflection →
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
