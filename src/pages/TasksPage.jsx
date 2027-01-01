import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Tag } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { CategoryManagerModal } from '../features/habits/CategoryManagerModal';
import { TaskFormModal } from '../features/tasks/TaskFormModal';
import { TaskRow } from '../features/tasks/TaskRow';
import { partitionTasks } from '../features/tasks/taskUtils';
import { useAuth } from '../hooks/useAuth';
import { getLocalTodayString } from '../lib/dates';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categories';
import { listActiveProjects } from '../services/projects';
import {
  archiveTask,
  createTask,
  deleteTask,
  listTasks,
  setTaskStatus,
  updateTask,
} from '../services/tasks';

const TASK_CATEGORY_SCOPES = [
  { value: 'task', label: 'Tasks only' },
  { value: 'general', label: 'General (shared)' },
];

export function TasksPage() {
  const { user } = useAuth();
  const todayString = getLocalTodayString();

  const [tab, setTab] = useState('today'); // today | upcoming | overdue | all | completed
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingTaskId, setPendingTaskId] = useState(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    const [tasksRes, categoriesRes, projectsRes] = await Promise.all([
      listTasks(),
      listCategories({ scopes: ['task', 'general'] }),
      listActiveProjects(),
    ]);

    if (tasksRes.error) setError(tasksRes.error.message || 'Failed to load tasks.');
    else setTasks(tasksRes.data);

    if (categoriesRes.error) {
      setError(categoriesRes.error.message || 'Failed to load categories.');
    } else {
      setCategories(categoriesRes.data);
    }

    if (projectsRes.error) {
      setError(projectsRes.error.message || 'Failed to load projects.');
    } else {
      setProjects(projectsRes.data);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      await loadData();
      if (active) setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [loadData]);

  const categoriesById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );
  const projectsById = useMemo(
    () => new Map(projects.map((project) => [project.id, project])),
    [projects],
  );

  const buckets = useMemo(() => partitionTasks(tasks, todayString), [tasks, todayString]);

  const visibleTasks = useMemo(() => {
    if (tab === 'today') return buckets.today;
    if (tab === 'upcoming') return buckets.upcoming;
    if (tab === 'overdue') return buckets.overdue;
    if (tab === 'completed') return buckets.completed;
    return buckets.allActive;
  }, [buckets, tab]);

  const handleOpenCreate = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    setError('');
    if (editingTask) {
      const { data, error: updateError } = await updateTask(editingTask.id, payload);
      if (updateError) return { error: updateError };
      setTasks((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      return { data };
    }

    const { data, error: createError } = await createTask({
      userId: user.id,
      ...payload,
    });
    if (createError) return { error: createError };
    setTasks((prev) => [data, ...prev]);
    return { data };
  };

  const handleToggleDone = async (task, nextStatus) => {
    setError('');
    setPendingTaskId(task.id);
    const { data, error: updateError } = await setTaskStatus(task.id, nextStatus);
    setPendingTaskId(null);

    if (updateError) {
      setError(updateError.message || 'Could not update task status.');
      return;
    }
    setTasks((prev) => prev.map((item) => (item.id === data.id ? data : item)));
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
    setTasks((prev) =>
      prev.map((item) => (item.category_id === id ? { ...item, category_id: null } : item)),
    );
    return { error: null };
  };

  const emptyCopy = {
    today: {
      message: 'No tasks due today.',
      hint: 'Tasks scheduled for today appear here.',
    },
    upcoming: {
      message: 'No upcoming tasks.',
      hint: 'Future dated tasks appear here.',
    },
    overdue: {
      message: 'No overdue tasks.',
      hint: 'You are caught up on past due dates.',
    },
    all: {
      message: 'No active tasks yet.',
      hint: 'Add a task with an optional due date, time, priority, category, or project.',
    },
    completed: {
      message: 'No completed tasks yet.',
      hint: 'Check off a task to move it here.',
    },
  }[tab];

  return (
    <div className="tasks-stack">
      <PageHeader
        title="Tasks"
        subtitle="Stay on top of today's, upcoming, overdue, and completed tasks."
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
              <span>New task</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <div className="tasks-toolbar">
        <div className="segmented-tabs" role="tablist" aria-label="Task buckets">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'today'}
            className={`segmented-tab${tab === 'today' ? ' active' : ''}`}
            onClick={() => setTab('today')}
          >
            Today ({buckets.today.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'upcoming'}
            className={`segmented-tab${tab === 'upcoming' ? ' active' : ''}`}
            onClick={() => setTab('upcoming')}
          >
            Upcoming ({buckets.upcoming.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'overdue'}
            className={`segmented-tab${tab === 'overdue' ? ' active' : ''}`}
            onClick={() => setTab('overdue')}
          >
            Overdue ({buckets.overdue.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            className={`segmented-tab${tab === 'all' ? ' active' : ''}`}
            onClick={() => setTab('all')}
          >
            All active ({buckets.allActive.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'completed'}
            className={`segmented-tab${tab === 'completed' ? ' active' : ''}`}
            onClick={() => setTab('completed')}
          >
            Completed ({buckets.completed.length})
          </button>
        </div>
      </div>

      <Card>
        {loading ? (
          <p className="card-body">Loading tasks...</p>
        ) : visibleTasks.length === 0 ? (
          <>
            <EmptyState message={emptyCopy.message} hint={emptyCopy.hint} />
            {tab !== 'completed' && tab !== 'overdue' && (
              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleOpenCreate}
                >
                  <Plus size={16} />
                  <span>Add task</span>
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="task-list">
            {visibleTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                todayString={todayString}
                category={task.category_id ? categoriesById.get(task.category_id) : null}
                project={task.project_id ? projectsById.get(task.project_id) : null}
                pending={pendingTaskId === task.id}
                onToggleDone={handleToggleDone}
                onEdit={handleOpenEdit}
                onArchive={handleArchiveTask}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </Card>

      {taskModalOpen && (
        <TaskFormModal
          key={editingTask ? editingTask.id : 'new'}
          editingTask={editingTask}
          defaultDueDate={tab === 'today' ? todayString : ''}
          categories={categories}
          projects={projects}
          onClose={() => setTaskModalOpen(false)}
          onSubmit={handleSaveTask}
        />
      )}

      {categoryModalOpen && (
        <CategoryManagerModal
          categories={categories}
          title="Task Categories"
          defaultScope="task"
          scopeOptions={TASK_CATEGORY_SCOPES}
          emptyMessage="No task categories yet."
          onClose={() => setCategoryModalOpen(false)}
          onCreate={handleCreateCategory}
          onUpdate={handleUpdateCategory}
          onDelete={handleDeleteCategory}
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
