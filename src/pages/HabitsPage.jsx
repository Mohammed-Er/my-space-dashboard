import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Tag } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { useAuth } from '../hooks/useAuth';
import {
  getLocalTodayString,
  getRecentDateStrings,
} from '../lib/dates';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categories';
import {
  archiveHabit,
  createHabit,
  deleteHabit,
  listHabitLogs,
  listHabits,
  reorderHabits,
  setHabitCompletion,
  updateHabit,
} from '../services/habits';
import { DateStrip } from '../features/habits/DateStrip';
import { RoutineGroupCard } from '../features/habits/RoutineGroupCard';
import { HabitHistoryPanel } from '../features/habits/HabitHistoryPanel';
import { HabitFormModal } from '../features/habits/HabitFormModal';
import { CategoryManagerModal } from '../features/habits/CategoryManagerModal';
import {
  buildLogsMap,
  getDayCompletionStats,
  groupHabitsByRoutine,
  isDateBeforeHabitCreation,
  isHabitScheduledOnDate,
  swapHabitOrder,
  swapRoutineGroups,
} from '../features/habits/habitUtils';

export function HabitsPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(getLocalTodayString);
  const [viewMode, setViewMode] = useState('scheduled'); // 'scheduled' | 'all' | 'history'

  const [habits, setHabits] = useState([]);
  const [categories, setCategories] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pendingHabitId, setPendingHabitId] = useState(null);
  const [reordering, setReordering] = useState(false);

  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const recentDates = useMemo(() => getRecentDateStrings(selectedDate, 14), [selectedDate]);
  const logsStartDate = recentDates[0];
  const logsEndDate = recentDates[recentDates.length - 1];

  const loadCoreData = useCallback(async () => {
    setError('');
    const [habitsRes, categoriesRes] = await Promise.all([
      listHabits(),
      listCategories({ scopes: ['habit', 'general'] }),
    ]);

    if (habitsRes.error) {
      setError(habitsRes.error.message || 'Failed to load habits.');
    } else {
      setHabits(habitsRes.data);
    }

    if (categoriesRes.error) {
      setError(categoriesRes.error.message || 'Failed to load categories.');
    } else {
      setCategories(categoriesRes.data);
    }
  }, []);

  const loadLogs = useCallback(async () => {
    const { data, error: logsError } = await listHabitLogs({
      startDate: logsStartDate,
      endDate: logsEndDate,
    });
    if (logsError) {
      setError(logsError.message || 'Failed to load habit completion history.');
      return;
    }
    setLogs(data);
  }, [logsStartDate, logsEndDate]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      await Promise.all([loadCoreData(), loadLogs()]);
      if (active) setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [loadCoreData, loadLogs]);

  const categoriesById = useMemo(() => {
    const map = new Map();
    for (const category of categories) {
      map.set(category.id, category);
    }
    return map;
  }, [categories]);

  const logsMap = useMemo(() => buildLogsMap(logs), [logs]);

  const dayStats = useMemo(
    () => getDayCompletionStats(habits, logsMap, selectedDate),
    [habits, logsMap, selectedDate],
  );

  const existingCustomRoutines = useMemo(() => {
    const labels = new Set();
    for (const habit of habits) {
      if (habit.routine_period === 'custom' && habit.routine_name?.trim()) {
        labels.add(habit.routine_name.trim());
      }
    }
    return Array.from(labels);
  }, [habits]);

  const visibleHabits = useMemo(() => {
    if (viewMode === 'scheduled') {
      return habits.filter((habit) => isHabitScheduledOnDate(habit, selectedDate));
    }
    return habits;
  }, [habits, viewMode, selectedDate]);

  const routineGroups = useMemo(
    () => groupHabitsByRoutine(visibleHabits),
    [visibleHabits],
  );

  const handleOpenCreate = () => {
    setEditingHabit(null);
    setHabitModalOpen(true);
  };

  const handleOpenEdit = (habit) => {
    setEditingHabit(habit);
    setHabitModalOpen(true);
  };

  const handleSaveHabit = async (payload) => {
    setError('');
    if (editingHabit) {
      const { data, error: updateError } = await updateHabit(editingHabit.id, payload);
      if (updateError) return { error: updateError };
      setHabits((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      return { data };
    }

    const maxOrder = habits.reduce((max, item) => Math.max(max, item.sort_order ?? 0), -1);
    const { data, error: createError } = await createHabit({
      userId: user.id,
      ...payload,
      sortOrder: maxOrder + 1,
    });
    if (createError) return { error: createError };
    setHabits((prev) => [...prev, data]);
    return { data };
  };

  const handleToggleCompletion = async (habitId, nextCompleted) => {
    const habit = habits.find((item) => item.id === habitId);
    if (nextCompleted && isDateBeforeHabitCreation(habit, selectedDate)) {
      return;
    }

    setError('');
    setPendingHabitId(habitId);

    const { data, error: toggleError } = await setHabitCompletion({
      userId: user.id,
      habitId,
      logDate: selectedDate,
      completed: nextCompleted,
    });

    setPendingHabitId(null);

    if (toggleError) {
      setError(toggleError.message || 'Could not update completion.');
      return;
    }

    setLogs((prev) => {
      const filtered = prev.filter(
        (item) => !(item.habit_id === habitId && item.log_date === selectedDate),
      );
      return [data, ...filtered];
    });
  };

  const handleArchiveHabit = async (habit) => {
    setError('');
    const { error: archiveError } = await archiveHabit(habit.id);
    if (archiveError) {
      setError(archiveError.message || 'Could not archive habit.');
      return;
    }
    setHabits((prev) => prev.filter((item) => item.id !== habit.id));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);
    const { error: deleteError } = await deleteHabit(deleteTarget.id);
    setDeleting(false);

    if (deleteError) {
      setError(deleteError.message || 'Could not delete habit.');
      return;
    }

    setHabits((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setLogs((prev) => prev.filter((item) => item.habit_id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const applyNewOrder = async (orderedIds) => {
    if (!orderedIds) return;
    setError('');
    setReordering(true);

    const previous = habits;
    const orderLookup = new Map(orderedIds.map((id, idx) => [id, idx]));
    setHabits((prev) =>
      prev
        .map((item) =>
          orderLookup.has(item.id) ? { ...item, sort_order: orderLookup.get(item.id) } : item,
        )
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    );

    const { error: reorderError } = await reorderHabits(orderedIds);
    setReordering(false);

    if (reorderError) {
      setHabits(previous);
      setError(reorderError.message || 'Could not save new order.');
    }
  };

  const handleMoveHabit = (sourceHabitId, targetHabitId) => {
    if (!targetHabitId) return;
    const orderedIds = swapHabitOrder(habits, sourceHabitId, targetHabitId);
    applyNewOrder(orderedIds);
  };

  const handleMoveRoutine = (sourceGroupKey, targetGroupKey) => {
    if (!targetGroupKey) return;
    const orderedIds = swapRoutineGroups(habits, sourceGroupKey, targetGroupKey);
    applyNewOrder(orderedIds);
  };

  const handleCreateCategory = async ({ name, scope, color }) => {
    const { data, error: createError } = await createCategory({
      userId: user.id,
      name,
      scope,
      color,
    });
    if (createError) return { error: createError };
    setCategories((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
    return { data };
  };

  const handleUpdateCategory = async (id, updates) => {
    const { data, error: updateError } = await updateCategory(id, updates);
    if (updateError) return { error: updateError };
    setCategories((prev) =>
      prev
        .map((item) => (item.id === id ? data : item))
        .sort((a, b) => a.name.localeCompare(b.name)),
    );
    return { data };
  };

  const handleDeleteCategory = async (id) => {
    const { error: deleteError } = await deleteCategory(id);
    if (deleteError) return { error: deleteError };
    setCategories((prev) => prev.filter((item) => item.id !== id));
    setHabits((prev) =>
      prev.map((item) => (item.category_id === id ? { ...item, category_id: null } : item)),
    );
    return { error: null };
  };

  return (
    <div className="habits-stack">
      <PageHeader
        title="Habits & Routines"
        subtitle="Build morning, evening, and custom routines with daily completion tracking."
        action={
          <div className="header-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setCategoryModalOpen(true)}
            >
              <Tag size={15} />
              <span>Categories</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleOpenCreate}
            >
              <Plus size={16} />
              <span>New habit</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <DateStrip
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        stats={dayStats}
      />

      <div className="habits-toolbar">
        <div className="segmented-tabs" role="tablist" aria-label="Habits view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'scheduled'}
            className={`segmented-tab${viewMode === 'scheduled' ? ' active' : ''}`}
            onClick={() => setViewMode('scheduled')}
          >
            Scheduled ({dayStats.total})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'all'}
            className={`segmented-tab${viewMode === 'all' ? ' active' : ''}`}
            onClick={() => setViewMode('all')}
          >
            All habits ({habits.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'history'}
            className={`segmented-tab${viewMode === 'history' ? ' active' : ''}`}
            onClick={() => setViewMode('history')}
          >
            History
          </button>
        </div>
      </div>

      {loading ? (
        <Card>
          <p className="card-body">Loading habits...</p>
        </Card>
      ) : habits.length === 0 ? (
        <Card>
          <EmptyState
            message="No habits yet."
            hint="Create your first habit with a morning, evening, or custom routine and daily or selected-weekday schedule."
          />
          <div style={{ marginTop: '14px' }}>
            <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
              <Plus size={16} />
              <span>Add your first habit</span>
            </button>
          </div>
        </Card>
      ) : viewMode === 'history' ? (
        <HabitHistoryPanel
          habits={habits}
          logsMap={logsMap}
          recentDates={recentDates}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      ) : routineGroups.length === 0 ? (
        <Card>
          <EmptyState
            message="No habits scheduled for this day."
            hint="Switch to All habits to view or edit habits scheduled on other weekdays."
          />
        </Card>
      ) : (
        routineGroups.map((group, groupIndex) => (
          <RoutineGroupCard
            key={group.key}
            group={group}
            groupIndex={groupIndex}
            groupCount={routineGroups.length}
            prevGroupKey={routineGroups[groupIndex - 1]?.key}
            nextGroupKey={routineGroups[groupIndex + 1]?.key}
            selectedDate={selectedDate}
            recentDates={recentDates}
            logsMap={logsMap}
            categoriesById={categoriesById}
            pendingHabitId={pendingHabitId}
            reordering={reordering}
            onToggleCompletion={handleToggleCompletion}
            onEditHabit={handleOpenEdit}
            onArchiveHabit={handleArchiveHabit}
            onDeleteHabit={setDeleteTarget}
            onMoveHabit={handleMoveHabit}
            onMoveRoutine={handleMoveRoutine}
          />
        ))
      )}

      {habitModalOpen && (
        <HabitFormModal
          key={editingHabit ? editingHabit.id : 'new'}
          editingHabit={editingHabit}
          categories={categories}
          existingCustomRoutines={existingCustomRoutines}
          onClose={() => setHabitModalOpen(false)}
          onSubmit={handleSaveHabit}
        />
      )}

      {categoryModalOpen && (
        <CategoryManagerModal
          categories={categories}
          onClose={() => setCategoryModalOpen(false)}
          onCreate={handleCreateCategory}
          onUpdate={handleUpdateCategory}
          onDelete={handleDeleteCategory}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete habit"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" and its completion history? Use Archive if you want to keep past logs.`
            : ''
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
