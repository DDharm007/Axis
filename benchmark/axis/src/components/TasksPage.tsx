import { AlertTriangle, Calendar, ListChecks, Pencil, Search, Trash2 } from 'lucide-react';
import { isOverdueTask } from '../storage';
import type { Priority, Project, SortMode, TaskFilterState, TaskItem, TaskStatus } from '../types';

interface TasksPageProps {
  tasks: TaskItem[];
  totalTaskCount: number;
  projects: Project[];
  filters: TaskFilterState;
  onFiltersChange: (next: TaskFilterState) => void;
  onCreate: () => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (task: TaskItem) => void;
  onToggleComplete: (task: TaskItem) => void;
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: 'Todo',
  in_progress: 'In Progress',
  completed: 'Completed',
};

const PRIO_LABEL: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export function TasksPage({
  tasks,
  totalTaskCount,
  projects,
  filters,
  onFiltersChange,
  onCreate,
  onEdit,
  onDelete,
  onToggleComplete,
}: TasksPageProps) {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const filtered =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.projectId !== 'all' ||
    filters.overdueOnly;

  return (
    <>
      <div className="tf-toolbar" role="region" aria-label="Task filters and sorting">
        <div className="tf-search">
          <Search size={16} className="tf-search-icon" />
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks by title or description..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          />
        </div>

        <select
          aria-label="Filter by status"
          className="tf-select"
          value={filters.status}
          onChange={(e) =>
            onFiltersChange({ ...filters, status: e.target.value as TaskStatus | 'all' })
          }
        >
          <option value="all">All Statuses</option>
          <option value="todo">Todo</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <select
          aria-label="Filter by priority"
          className="tf-select"
          value={filters.priority}
          onChange={(e) =>
            onFiltersChange({ ...filters, priority: e.target.value as Priority | 'all' })
          }
        >
          <option value="all">All Priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Filter by project"
          className="tf-select"
          value={filters.projectId}
          onChange={(e) => onFiltersChange({ ...filters, projectId: e.target.value })}
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
          <input
            type="checkbox"
            checked={filters.overdueOnly}
            onChange={(e) => onFiltersChange({ ...filters, overdueOnly: e.target.checked })}
          />
          Overdue only
        </label>

        <select
          aria-label="Sort tasks by"
          className="tf-select"
          value={filters.sort}
          onChange={(e) => onFiltersChange({ ...filters, sort: e.target.value as SortMode })}
        >
          <option value="due_asc">Due Date (Earliest)</option>
          <option value="due_desc">Due Date (Latest)</option>
          <option value="priority_desc">Priority (High to Low)</option>
          <option value="priority_asc">Priority (Low to High)</option>
        </select>

        {filtered && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              onFiltersChange({
                search: '',
                status: 'all',
                priority: 'all',
                projectId: 'all',
                overdueOnly: false,
                sort: filters.sort,
              })
            }
          >
            Reset
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="tf-empty">
          <ListChecks size={30} />
          <h2 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text)' }}>
            {totalTaskCount === 0 ? 'No tasks yet' : 'No matching tasks'}
          </h2>
          <p style={{ margin: 0 }}>
            {totalTaskCount === 0
              ? 'Create your first task to start tracking progress.'
              : 'No tasks match your current search or filter settings.'}
          </p>
          {totalTaskCount === 0 && (
            <button type="button" className="btn btn-primary" onClick={onCreate}>
              New Task
            </button>
          )}
        </div>
      ) : (
        <div className="tf-task-list">
          {tasks.map((task) => {
            const overdue = isOverdueTask(task);
            const proj = projectMap.get(task.projectId);
            return (
              <article
                key={task.id}
                className={`tf-task-row ${overdue ? 'overdue' : ''}`}
                data-testid={`task-row-${task.id}`}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                  <input
                    type="checkbox"
                    style={{ width: 19, height: 19, marginTop: 3, cursor: 'pointer' }}
                    checked={task.status === 'completed'}
                    aria-label={`Mark ${task.title} as completed`}
                    onChange={() => onToggleComplete(task)}
                  />
                  <div>
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '0.96rem',
                        textDecoration: task.status === 'completed' ? 'line-through' : 'none',
                        color: task.status === 'completed' ? 'var(--soft)' : 'var(--text)',
                      }}
                    >
                      {task.title}
                    </h3>
                    {task.description && (
                      <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--muted)' }}>
                        {task.description}
                      </p>
                    )}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 8,
                        marginTop: 8,
                      }}
                    >
                      <span className={`badge badge-${task.status}`}>
                        {STATUS_LABEL[task.status]}
                      </span>
                      <span className={`badge badge-${task.priority}`}>
                        {PRIO_LABEL[task.priority]}
                      </span>
                      {proj && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: '0.8rem',
                            color: 'var(--muted)',
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 999,
                              backgroundColor: proj.color,
                            }}
                          />
                          {proj.name}
                        </span>
                      )}
                      {task.dueDate && (
                        <span className={`badge ${overdue ? 'badge-overdue' : 'badge-todo'}`}>
                          {overdue ? <AlertTriangle size={12} /> : <Calendar size={12} />}
                          {overdue ? `Overdue (${task.dueDate})` : task.dueDate}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label={`Edit task ${task.title}`}
                    onClick={() => onEdit(task)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-icon danger"
                    aria-label={`Delete task ${task.title}`}
                    onClick={() => onDelete(task)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
