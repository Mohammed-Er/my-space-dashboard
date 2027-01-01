import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { TaskFormModal } from '../features/tasks/TaskFormModal';
import {
  getGoalsForDate,
  getGoalsForRange,
  groupDeadlinesByDate,
  groupTasksByDate,
} from '../features/tasks/taskUtils';
import { PlannerDayView } from '../features/planner/PlannerDayView';
import { PlannerWeekView } from '../features/planner/PlannerWeekView';
import { PlannerMonthView } from '../features/planner/PlannerMonthView';
import { useAuth } from '../hooks/useAuth';
import {
  addDays,
  formatDateStringLong,
  formatMonthYear,
  formatWeekRange,
  getLocalTodayString,
  getMonthGrid,
  getWeekDates,
  parseDateString,
  toDateString,
} from '../lib/dates';
import { listCategories } from '../services/categories';
import { setGoalCompleted } from '../services/goals';
import {
  archiveTask,
  createTask,
  deleteTask,
  listPlannerContext,
  listTasks,
  setTaskStatus,
  updateTask,
} from '../services/tasks';

export function PlannerPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const todayString = getLocalTodayString();
  const initialDateParam = searchParams.get('date');

  const [viewMode, setViewMode] = useState(initialDateParam ? 'day' : 'week'); // day | week | month
  const [selectedDate, setSelectedDate] = useState(initialDateParam || todayString);

  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [context, setContext] = useState({ goals: [], opportunities: [], projects: [] });
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = useRef(false);
  const [error, setError] = useState('');
  const [pendingTaskId, setPendingTaskId] = useState(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [modalDefaultDate, setModalDefaultDate] = useState(todayString);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const parsedSelected = parseDateString(selectedDate);
  const viewYear = parsedSelected.getFullYear();
  const viewMonth = parsedSelected.getMonth();
  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  const fetchRange = useMemo(() => {
    if (viewMode === 'day') {
      return { startDate: selectedDate, endDate: selectedDate };
    }
    if (viewMode === 'week') {
      return { startDate: weekDates[0], endDate: weekDates[6] };
    }
    const grid = getMonthGrid(viewYear, viewMonth);
    return {
      startDate: grid[0].dateString,
      endDate: grid[grid.length - 1].dateString,
    };
  }, [viewMode, selectedDate, weekDates, viewYear, viewMonth]);

  const loadPlanner = useCallback(async () => {
    setError('');
    const [tasksRes, categoriesRes, contextRes] = await Promise.all([
      listTasks({ startDate: fetchRange.startDate, endDate: fetchRange.endDate }),
      listCategories({ scopes: ['task', 'general'] }),
      listPlannerContext({ startDate: fetchRange.startDate, endDate: fetchRange.endDate }),
    ]);

    if (tasksRes.error) setError(tasksRes.error.message || 'Failed to load tasks.');
    else setTasks(tasksRes.data);

    if (categoriesRes.error) {
      setError(categoriesRes.error.message || 'Failed to load categories.');
    } else {
      setCategories(categoriesRes.data);
    }

    if (contextRes.error) {
      setError(contextRes.error.message || 'Failed to load planner context.');
    } else {
      setContext({
        goals: contextRes.goals,
        opportunities: contextRes.opportunities,
        projects: contextRes.projects,
      });
    }
  }, [fetchRange.startDate, fetchRange.endDate]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!hasLoadedRef.current) setLoading(true);
      await loadPlanner();
      if (active) {
        hasLoadedRef.current = true;
        setLoading(false);
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [loadPlanner]);

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );
  const projectsById = useMemo(
    () => new Map(context.projects.map((project) => [project.id, project])),
    [context.projects],
  );

  const tasksByDate = useMemo(() => groupTasksByDate(tasks), [tasks]);
  const deadlinesByDate = useMemo(
    () => groupDeadlinesByDate(context.opportunities, 'deadline'),
    [context.opportunities],
  );
  const projectDeadlinesByDate = useMemo(
    () => groupDeadlinesByDate(context.projects, 'deadline'),
    [context.projects],
  );

  const rangeLabel = useMemo(() => {
    if (viewMode === 'day') return formatDateStringLong(selectedDate);
    if (viewMode === 'week') return formatWeekRange(weekDates);
    return formatMonthYear(viewYear, viewMonth);
  }, [viewMode, selectedDate, weekDates, viewYear, viewMonth]);

  const shiftPeriod = (direction) => {
    if (viewMode === 'day') {
      setSelectedDate((prev) => addDays(prev, direction));
      return;
    }
    if (viewMode === 'week') {
      setSelectedDate((prev) => addDays(prev, direction * 7));
      return;
    }
    const nextMonthDate = new Date(viewYear, viewMonth + direction, 1);
    setSelectedDate(toDateString(nextMonthDate));
  };

  const handleOpenCreate = (dateString = selectedDate) => {
    setEditingTask(null);
    setModalDefaultDate(dateString);
    setTaskModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setModalDefaultDate(task.due_date || selectedDate);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    setError('');
    if (editingTask) {
      const { data, error: updateError } = await updateTask(editingTask.id, payload);
      if (updateError) return { error: updateError };
      await loadPlanner();
      return { data };
    }

    const { data, error: createError } = await createTask({
      userId: user.id,
      ...payload,
    });
    if (createError) return { error: createError };
    await loadPlanner();
    return { data };
  };

  const handleToggleTask = async (task, nextStatus) => {
    setError('');
    setPendingTaskId(task.id);
    const { data, error: updateError } = await setTaskStatus(task.id, nextStatus);
    setPendingTaskId(null);

    if (updateError) {
      setError(updateError.message || 'Could not update task.');
      return;
    }
    setTasks((prev) => prev.map((item) => (item.id === data.id ? data : item)));
  };

  const handleToggleGoal = async (goal, nextCompleted) => {
    setError('');
    const { data, error: updateError } = await setGoalCompleted(goal.id, nextCompleted);
    if (updateError) {
      setError(updateError.message || 'Could not update goal.');
      return;
    }
    setContext((prev) => ({
      ...prev,
      goals: prev.goals.map((item) => (item.id === data.id ? data : item)),
    }));
  };

  const handleArchiveTask = async (task) => {
    setError('');
    const { error: archiveError } = await archiveTask(task.id);
    if (archiveError) {
      setError(archiveError.message || 'Could not archive task.');
      return;
    }
    setTasks((prev) => prev.filter((item) => item.id !== task.id));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const { error: deleteError } = await deleteTask(deleteTarget.id);
    setDeleting(false);

    if (deleteError) {
      setError(deleteError.message || 'Could not delete task.');
      return;
    }
    setTasks((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handleSelectDay = (dateString) => {
    setSelectedDate(dateString);
    setViewMode('day');
  };

  const isViewingToday =
    viewMode === 'day'
      ? selectedDate === todayString
      : viewMode === 'week'
        ? weekDates.includes(todayString)
        : viewYear === parseDateString(todayString).getFullYear() &&
          viewMonth === parseDateString(todayString).getMonth();

  return (
    <div className="tasks-stack">
      <PageHeader
        title="Planner"
        subtitle="Plan your days, weeks, and months in your local timezone."
        action={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleOpenCreate(selectedDate)}
          >
            <Plus size={16} />
            <span>New task</span>
          </button>
        }
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <div className="planner-bar">
        <div className="planner-nav-group">
          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => shiftPeriod(-1)}
            aria-label={`Previous ${viewMode}`}
          >
            <ChevronLeft size={15} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="calendar-nav-btn"
            onClick={() => shiftPeriod(1)}
            aria-label={`Next ${viewMode}`}
          >
            <ChevronRight size={15} strokeWidth={2} />
          </button>
          {!isViewingToday && (
            <button
              type="button"
              className="calendar-today-btn"
              onClick={() => setSelectedDate(todayString)}
            >
              Today
            </button>
          )}
          <span className="planner-range-label tabular-nums">{rangeLabel}</span>
        </div>

        <div className="segmented-tabs" role="tablist" aria-label="Planner view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'day'}
            className={`segmented-tab${viewMode === 'day' ? ' active' : ''}`}
            onClick={() => setViewMode('day')}
          >
            Day
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'week'}
            className={`segmented-tab${viewMode === 'week' ? ' active' : ''}`}
            onClick={() => setViewMode('week')}
          >
            Week
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'month'}
            className={`segmented-tab${viewMode === 'month' ? ' active' : ''}`}
            onClick={() => setViewMode('month')}
          >
            Month
          </button>
        </div>
      </div>

      {loading ? (
        <Card>
          <p className="card-body">Loading planner...</p>
        </Card>
      ) : viewMode === 'day' ? (
        <PlannerDayView
          selectedDate={selectedDate}
          todayString={todayString}
          tasks={tasksByDate.get(selectedDate) ?? []}
          goals={getGoalsForDate(context.goals, selectedDate)}
          deadlines={deadlinesByDate.get(selectedDate) ?? []}
          projectDeadlines={projectDeadlinesByDate.get(selectedDate) ?? []}
          categoriesById={categoriesById}
          projectsById={projectsById}
          pendingTaskId={pendingTaskId}
          onToggleTask={handleToggleTask}
          onToggleGoal={handleToggleGoal}
          onEditTask={handleOpenEdit}
          onArchiveTask={handleArchiveTask}
          onDeleteTask={setDeleteTarget}
          onAddTask={handleOpenCreate}
        />
      ) : viewMode === 'week' ? (
        <PlannerWeekView
          weekDates={weekDates}
          todayString={todayString}
          selectedDate={selectedDate}
          tasksByDate={tasksByDate}
          deadlinesByDate={deadlinesByDate}
          projectDeadlinesByDate={projectDeadlinesByDate}
          weekGoals={getGoalsForRange(context.goals, weekDates[0], weekDates[6])}
          onSelectDay={handleSelectDay}
          onAddTask={handleOpenCreate}
          onEditTask={handleOpenEdit}
        />
      ) : (
        <PlannerMonthView
          year={viewYear}
          monthIndex={viewMonth}
          tasksByDate={tasksByDate}
          deadlinesByDate={deadlinesByDate}
          projectDeadlinesByDate={projectDeadlinesByDate}
          monthGoals={getGoalsForRange(
            context.goals,
            fetchRange.startDate,
            fetchRange.endDate,
          )}
          onSelectDay={handleSelectDay}
          onEditTask={handleOpenEdit}
        />
      )}

      {taskModalOpen && (
        <TaskFormModal
          key={editingTask ? editingTask.id : `new-${modalDefaultDate}`}
          editingTask={editingTask}
          defaultDueDate={modalDefaultDate}
          categories={categories}
          projects={context.projects}
          onClose={() => setTaskModalOpen(false)}
          onSubmit={handleSaveTask}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete task"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.title}"? Use Archive if you prefer to keep a record.`
            : ''
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
