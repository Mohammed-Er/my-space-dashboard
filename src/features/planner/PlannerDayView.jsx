import { Check, Flag, Plus, Trophy } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDateStringLong } from '../../lib/dates';
import { TaskRow } from '../tasks/TaskRow';

export function PlannerDayView({
  selectedDate,
  todayString,
  tasks,
  goals,
  deadlines,
  projectDeadlines,
  categoriesById,
  projectsById,
  pendingTaskId,
  onToggleTask,
  onToggleGoal,
  onEditTask,
  onArchiveTask,
  onDeleteTask,
  onAddTask,
}) {
  return (
    <div className="planner-day-grid">
      <Card
        title={`Tasks · ${formatDateStringLong(selectedDate)}`}
        className="planner-main-card"
      >
        <div className="planner-section-action">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onAddTask(selectedDate)}
          >
            <Plus size={15} />
            <span>Add task for this day</span>
          </button>
        </div>

        {tasks.length === 0 ? (
          <EmptyState
            message="No tasks due on this date."
            hint="Use the button above to schedule a task or milestone here."
          />
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                todayString={todayString}
                category={task.category_id ? categoriesById.get(task.category_id) : null}
                project={task.project_id ? projectsById.get(task.project_id) : null}
                pending={pendingTaskId === task.id}
                onToggleDone={onToggleTask}
                onEdit={onEditTask}
                onArchive={onArchiveTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        )}
      </Card>

      <div className="planner-side-stack">
        <Card title="Active Goals">
          {goals.length === 0 ? (
            <EmptyState message="No goals cover this date." />
          ) : (
            <ul className="planner-context-list">
              {goals.map((goal) => (
                <li key={goal.id} className="planner-context-item">
                  <button
                    type="button"
                    className="planner-goal-toggle"
                    onClick={() => onToggleGoal && onToggleGoal(goal, !goal.is_completed)}
                    aria-pressed={Boolean(goal.is_completed)}
                    aria-label={
                      goal.is_completed
                        ? `Mark goal "${goal.title}" incomplete`
                        : `Mark goal "${goal.title}" complete`
                    }
                  >
                    <span
                      className={`habit-check-btn${goal.is_completed ? ' checked' : ''}`}
                      style={{ width: '20px', height: '20px' }}
                    >
                      {goal.is_completed && <Check size={12} strokeWidth={2.6} />}
                    </span>
                    <div>
                      <div className={`context-title${goal.is_completed ? ' done' : ''}`}>
                        {goal.title}
                      </div>
                      <div className="context-meta">{goal.period} goal</div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Deadlines">
          {deadlines.length === 0 && projectDeadlines.length === 0 ? (
            <EmptyState message="No project or application deadlines today." />
          ) : (
            <ul className="planner-context-list">
              {deadlines.map((opp) => (
                <li key={opp.id} className="planner-context-item">
                  <Trophy size={14} className="context-icon accent" />
                  <div>
                    <div className="context-title">{opp.name}</div>
                    <div className="context-meta">
                      {opp.opportunity_type}
                      {opp.organization ? ` · ${opp.organization}` : ''}
                    </div>
                  </div>
                </li>
              ))}
              {projectDeadlines.map((project) => (
                <li key={project.id} className="planner-context-item">
                  <Flag size={14} className="context-icon" />
                  <div>
                    <div className="context-title">{project.name}</div>
                    <div className="context-meta">Project deadline</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
