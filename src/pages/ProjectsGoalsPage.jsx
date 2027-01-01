import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';
import { ProjectCard } from '../features/projects/ProjectCard';
import { ProjectFormModal } from '../features/projects/ProjectFormModal';
import { GoalFormModal } from '../features/projects/GoalFormModal';
import { GoalRow } from '../features/projects/GoalRow';
import { partitionGoalsByPeriod } from '../features/projects/projectUtils';
import { useAuth } from '../hooks/useAuth';
import {
  archiveProject,
  createProject,
  deleteProject,
  listProjects,
  notifyProjectsChanged,
  updateProject,
} from '../services/projects';
import {
  archiveGoal,
  createGoal,
  deleteGoal,
  listGoals,
  setGoalCompleted,
  updateGoal,
} from '../services/goals';
import { createTask, deleteTask, listTasks, setTaskStatus, updateTask } from '../services/tasks';

export function ProjectsGoalsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedProjectParam = searchParams.get('project');

  const [tab, setTab] = useState('projects'); // projects | goals
  const [statusFilter, setStatusFilter] = useState('all'); // all | active | paused | completed

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [expandedProjectIds, setExpandedProjectIds] = useState(() =>
    selectedProjectParam ? new Set([selectedProjectParam]) : new Set(),
  );
  const [pendingTaskId, setPendingTaskId] = useState(null);
  const [pendingGoalId, setPendingGoalId] = useState(null);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [goalDefaultPeriod, setGoalDefaultPeriod] = useState('weekly');

  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'project'|'goal'|'task', item }
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setError('');
    const [projectsRes, tasksRes, goalsRes] = await Promise.all([
      listProjects(),
      listTasks(),
      listGoals(),
    ]);

    if (projectsRes.error) setError(projectsRes.error.message || 'Failed to load projects.');
    else setProjects(projectsRes.data);

    if (tasksRes.error) setError(tasksRes.error.message || 'Failed to load tasks.');
    else setTasks(tasksRes.data);

    if (goalsRes.error) setError(goalsRes.error.message || 'Failed to load goals.');
    else setGoals(goalsRes.data);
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

  const activeTab = selectedProjectParam ? 'projects' : tab;

  const visibleProjects = useMemo(() => {
    if (statusFilter === 'all') return projects;
    return projects.filter((project) => project.status === statusFilter);
  }, [projects, statusFilter]);

  const tasksByProject = useMemo(() => {
    const map = new Map();
    for (const task of tasks) {
      if (!task.project_id) continue;
      if (!map.has(task.project_id)) map.set(task.project_id, []);
      map.get(task.project_id).push(task);
    }
    return map;
  }, [tasks]);

  const unlinkedTasks = useMemo(
    () => tasks.filter((task) => !task.project_id && task.status !== 'done'),
    [tasks],
  );

  const groupedGoals = useMemo(() => partitionGoalsByPeriod(goals), [goals]);

  const toggleExpandProject = (projectId) => {
    if (selectedProjectParam === projectId) {
      setSearchParams({});
      setExpandedProjectIds((prev) => {
        const next = new Set(prev);
        next.delete(projectId);
        return next;
      });
      return;
    }
    setExpandedProjectIds((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  // Project handlers
  const handleSaveProject = async (payload) => {
    setError('');
    if (editingProject) {
      const { data, error: updateError } = await updateProject(editingProject.id, payload);
      if (updateError) return { error: updateError };
      setProjects((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      notifyProjectsChanged();
      return { data };
    }

    const { data, error: createError } = await createProject({
      userId: user.id,
      ...payload,
    });
    if (createError) return { error: createError };
    setProjects((prev) => [data, ...prev]);
    setExpandedProjectIds((prev) => new Set(prev).add(data.id));
    notifyProjectsChanged();
    return { data };
  };

  const handleArchiveProject = async (project) => {
    setError('');
    const { error: archiveError } = await archiveProject(project.id);
    if (archiveError) {
      setError(archiveError.message || 'Could not archive project.');
      return;
    }
    setProjects((prev) => prev.filter((item) => item.id !== project.id));
    if (selectedProjectParam === project.id) setSearchParams({});
    notifyProjectsChanged();
  };

  // Task/Milestone inside project handlers
  const handleToggleTaskStatus = async (task, nextStatus) => {
    setError('');
    setPendingTaskId(task.id);
    const { data, error: updateError } = await setTaskStatus(task.id, nextStatus);
    setPendingTaskId(null);

    if (updateError) {
      setError(updateError.message || 'Could not update item status.');
      return;
    }
    setTasks((prev) => prev.map((item) => (item.id === data.id ? data : item)));
  };

  const handleQuickAddItem = async ({ projectId, title, dueDate = null, isMilestone }) => {
    setError('');
    const { data, error: createError } = await createTask({
      userId: user.id,
      projectId,
      title,
      dueDate,
      isMilestone,
    });
    if (createError) {
      setError(createError.message || 'Could not add item.');
      return { error: createError };
    }
    setTasks((prev) => [data, ...prev]);
    return { data };
  };

  const handleLinkTask = async (taskId, projectId) => {
    setError('');
    setPendingTaskId(taskId);
    const { data, error: updateError } = await updateTask(taskId, { projectId });
    setPendingTaskId(null);
    if (updateError) {
      setError(updateError.message || 'Could not link task.');
      return { error: updateError };
    }
    setTasks((prev) => prev.map((item) => (item.id === data.id ? data : item)));
    return { data };
  };

  const handleUnlinkTask = async (taskId) => {
    setError('');
    setPendingTaskId(taskId);
    const { data, error: updateError } = await updateTask(taskId, {
      projectId: null,
      isMilestone: false,
    });
    setPendingTaskId(null);
    if (updateError) {
      setError(updateError.message || 'Could not unlink task.');
      return;
    }
    setTasks((prev) => prev.map((item) => (item.id === data.id ? data : item)));
  };

  // Goal handlers
  const handleOpenCreateGoal = (period = 'weekly') => {
    setEditingGoal(null);
    setGoalDefaultPeriod(period);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (payload) => {
    setError('');
    if (editingGoal) {
      const { data, error: updateError } = await updateGoal(editingGoal.id, payload);
      if (updateError) return { error: updateError };
      setGoals((prev) => prev.map((item) => (item.id === data.id ? data : item)));
      return { data };
    }

    const { data, error: createError } = await createGoal({
      userId: user.id,
      ...payload,
    });
    if (createError) return { error: createError };
    setGoals((prev) => [data, ...prev]);
    return { data };
  };

  const handleToggleGoalComplete = async (goal, nextCompleted) => {
    setError('');
    setPendingGoalId(goal.id);
    const { data, error: updateError } = await setGoalCompleted(goal.id, nextCompleted);
    setPendingGoalId(null);
    if (updateError) {
      setError(updateError.message || 'Could not update goal.');
      return;
    }
    setGoals((prev) => prev.map((item) => (item.id === data.id ? data : item)));
  };

  const handleArchiveGoal = async (goal) => {
    setError('');
    const { error: archiveError } = await archiveGoal(goal.id);
    if (archiveError) {
      setError(archiveError.message || 'Could not archive goal.');
      return;
    }
    setGoals((prev) => prev.filter((item) => item.id !== goal.id));
  };

  // Shared delete confirmation
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setDeleting(true);

    if (deleteTarget.type === 'project') {
      const { error: delError } = await deleteProject(deleteTarget.item.id);
      setDeleting(false);
      if (delError) {
        setError(delError.message || 'Could not delete project.');
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.item.id));
      // Mirror database trigger locally so linked tasks stay visible as unlinked ordinary tasks
      setTasks((prev) =>
        prev.map((task) =>
          task.project_id === deleteTarget.item.id
            ? { ...task, project_id: null, is_milestone: false }
            : task,
        ),
      );
      if (selectedProjectParam === deleteTarget.item.id) setSearchParams({});
      notifyProjectsChanged();
      setDeleteTarget(null);
      return;
    }

    if (deleteTarget.type === 'goal') {
      const { error: delError } = await deleteGoal(deleteTarget.item.id);
      setDeleting(false);
      if (delError) {
        setError(delError.message || 'Could not delete goal.');
        return;
      }
      setGoals((prev) => prev.filter((g) => g.id !== deleteTarget.item.id));
      setDeleteTarget(null);
      return;
    }

    if (deleteTarget.type === 'task') {
      const { error: delError } = await deleteTask(deleteTarget.item.id);
      setDeleting(false);
      if (delError) {
        setError(delError.message || 'Could not delete milestone.');
        return;
      }
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.item.id));
      setDeleteTarget(null);
    }
  };

  const confirmDialogConfig = deleteTarget
    ? deleteTarget.type === 'project'
      ? {
          title: 'Delete project',
          message: `Delete "${deleteTarget.item.name}"? Ordinary tasks and milestones will be preserved as unlinked tasks.`,
        }
      : deleteTarget.type === 'goal'
        ? {
            title: 'Delete goal',
            message: `Permanently delete "${deleteTarget.item.title}"? Use Archive to keep a record.`,
          }
        : {
            title: 'Delete milestone',
            message: `Permanently delete "${deleteTarget.item.title}"?`,
          }
    : { title: '', message: '' };

  return (
    <div className="projects-stack">
      <PageHeader
        title="Projects & Goals"
        subtitle="Manage projects, milestones, and daily, weekly, or monthly goals."
        action={
          <div className="header-actions">
            <button
              type="button"
              className="btn"
              onClick={() => handleOpenCreateGoal('weekly')}
            >
              <Plus size={15} />
              <span>New goal</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingProject(null);
                setProjectModalOpen(true);
              }}
            >
              <Plus size={16} />
              <span>New project</span>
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
        <div className="segmented-tabs" role="tablist" aria-label="Projects and goals">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'projects'}
            className={`segmented-tab${activeTab === 'projects' ? ' active' : ''}`}
            onClick={() => setTab('projects')}
          >
            Projects ({projects.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'goals'}
            className={`segmented-tab${activeTab === 'goals' ? ' active' : ''}`}
            onClick={() => {
              if (selectedProjectParam) setSearchParams({});
              setTab('goals');
            }}
          >
            Goals ({goals.length})
          </button>
        </div>

        {activeTab === 'projects' && (
          <div className="segmented-tabs" role="group" aria-label="Filter projects by status">
            {['all', 'active', 'paused', 'completed'].map((value) => (
              <button
                key={value}
                type="button"
                className={`segmented-tab${statusFilter === value ? ' active' : ''}`}
                onClick={() => setStatusFilter(value)}
              >
                {value.charAt(0).toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <Card>
          <p className="card-body">Loading projects and goals...</p>
        </Card>
      ) : activeTab === 'projects' ? (
        visibleProjects.length === 0 ? (
          <Card>
            <EmptyState
              message={
                projects.length === 0
                  ? 'No projects yet.'
                  : `No ${statusFilter} projects.`
              }
              hint="Project progress automatically reflects completed linked tasks and milestones."
            />
            {projects.length === 0 && (
              <div style={{ marginTop: '14px' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setEditingProject(null);
                    setProjectModalOpen(true);
                  }}
                >
                  <Plus size={16} />
                  <span>Create your first project</span>
                </button>
              </div>
            )}
          </Card>
        ) : (
          <div className="projects-list">
            {visibleProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                projectTasks={tasksByProject.get(project.id) ?? []}
                unlinkedTasks={unlinkedTasks}
                isExpanded={
                  expandedProjectIds.has(project.id) ||
                  selectedProjectParam === project.id
                }
                pendingTaskId={pendingTaskId}
                onToggleExpand={toggleExpandProject}
                onEditProject={(item) => {
                  setEditingProject(item);
                  setProjectModalOpen(true);
                }}
                onArchiveProject={handleArchiveProject}
                onDeleteProject={(item) => setDeleteTarget({ type: 'project', item })}
                onToggleTaskStatus={handleToggleTaskStatus}
                onQuickAddItem={handleQuickAddItem}
                onLinkTask={handleLinkTask}
                onUnlinkTask={handleUnlinkTask}
                onDeleteTask={(item) => setDeleteTarget({ type: 'task', item })}
              />
            ))}
          </div>
        )
      ) : (
        <div className="goals-grid">
          {[
            { key: 'daily', label: 'Daily Goals', items: groupedGoals.daily },
            { key: 'weekly', label: 'Weekly Goals', items: groupedGoals.weekly },
            { key: 'monthly', label: 'Monthly Goals', items: groupedGoals.monthly },
          ].map((section) => (
            <section key={section.key} className="card goal-group-card">
              <div className="routine-header">
                <h2 className="card-title">{section.label}</h2>
                <button
                  type="button"
                  className="row-icon-btn"
                  onClick={() => handleOpenCreateGoal(section.key)}
                  aria-label={`Add ${section.key} goal`}
                  title={`Add ${section.key} goal`}
                >
                  <Plus size={15} />
                </button>
              </div>

              {section.items.length === 0 ? (
                <EmptyState message={`No ${section.key} goals yet.`} />
              ) : (
                <div className="goal-list">
                  {section.items.map((goal) => (
                    <GoalRow
                      key={goal.id}
                      goal={goal}
                      pending={pendingGoalId === goal.id}
                      onToggleComplete={handleToggleGoalComplete}
                      onEdit={(item) => {
                        setEditingGoal(item);
                        setGoalModalOpen(true);
                      }}
                      onArchive={handleArchiveGoal}
                      onDelete={(item) => setDeleteTarget({ type: 'goal', item })}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {projectModalOpen && (
        <ProjectFormModal
          key={editingProject ? editingProject.id : 'new-project'}
          editingProject={editingProject}
          onClose={() => setProjectModalOpen(false)}
          onSubmit={handleSaveProject}
        />
      )}

      {goalModalOpen && (
        <GoalFormModal
          key={editingGoal ? editingGoal.id : `new-goal-${goalDefaultPeriod}`}
          editingGoal={editingGoal}
          defaultPeriod={goalDefaultPeriod}
          onClose={() => setGoalModalOpen(false)}
          onSubmit={handleSaveGoal}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title={confirmDialogConfig.title}
        message={confirmDialogConfig.message}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
